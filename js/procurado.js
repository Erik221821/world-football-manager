/* PROCURADO: as regras da polícia do mundo aberto (sem tela, roda no node).
   Calor e estrelas: cada crime visto soma "calor", o calor vira de 0 a 5 estrelas e esfria quando ninguém te vê.
   Também aqui: quem enxerga você, quantas viaturas vêm, fiança e consequências, suborno, radares, semáforo com câmera
   e a direção das viaturas pelas ruas (guia) e dos policiais a pé (passoPe). Desenho e painéis: js/mundo-policia.js. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, MA = WF.MundoAberto, F = WF.Fisica, X = WF.Transito, lim = (v, a, b) => Math.min(b, Math.max(a, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- crimes, calor e estrelas ----------
// p = calor; g = gravidade combinada; nome = como aparece na ficha
const CRIMES = {
  roubo_veiculo: { p: 1.2, g: 1, nome: 'Furto de veículo' }, atropelou: { p: 1.3, g: 1, nome: 'Atropelamento' }, agressao: { p: 1, g: 1, nome: 'Briga de rua' }, tiro: { p: 1.6, g: 1, nome: 'Disparo na rua' },
  nocaute: { p: 2, g: 2, nome: 'Deixou alguém tonto' }, ferir_policia: { p: 3.2, g: 2, nome: 'Agressão a policial' }, arrombamento: { p: 1.6, g: 1, nome: 'Arrombamento' }, roubo_loja: { p: 3, g: 2, nome: 'Assalto a loja' },
  assalto: { p: 2, g: 1, nome: 'Assalto' }, fuga: { p: 1.4, g: 1, nome: 'Fuga da polícia' }, explosao: { p: 5, g: 3, nome: 'Explosão' }, suborno: { p: 2, g: 1, nome: 'Tentativa de suborno' }, velocidade: { p: 0, g: 0, nome: 'Excesso de velocidade' }, sem_cnh: { p: 0, g: 0, nome: 'Dirigir sem habilitação' }
};
const CORTES = [0, 1, 3, 6, 10, 15], MAX = 18, estrelas = c => { let n = 0; while (n < 5 && c >= CORTES[n + 1]) n++; return n; };
/* repete = segundos desde o último crime igual: uma rajada não vira cinco estrelas sozinha */
function pontos(tipo, grav, repete) { const c = CRIMES[tipo] || { p: 1, g: 1 }; if (!c.p) return 0; const k = c.g ? lim((grav || 0) / c.g, 1, 3) : 1; return c.p * k * (repete !== undefined && repete < 6 ? .22 : 1); }
const RAIO = [0, 75, 100, 130, 160, 190], TEMPO = [1, 13, 24, 38, 54, 72]; // tamanho do círculo de busca e segundos para esfriar tudo
/* quanto o "esfriar" anda (0 a 1 = livre). o = { fora: saiu do círculo, casa: dentro de um lugar, disfarce: roupa ou carro diferente } */
const esfria = (n, dt, o) => dt / TEMPO[n] * (o.fora ? 1 : .32) * (o.casa ? 2.4 : 1) * (o.disfarce ? 1.9 : 1);
const alcanceTestemunha = noite => noite ? 17 : 28;
/* quem = 'viatura', 'pe' ou 'heli'; d = distância; ang = quanto você está fora da direção do olhar (0 a PI) */
function ve(quem, d, ang, o) {
  const k = (o.noite && !o.farol ? .66 : 1) * (o.disfarce ? .42 : 1) * (o.agachado ? .7 : 1); if (quem === 'heli') return o.noite && !o.farol ? d < 17 : d < 95 * k;
  if (d < 9 * (o.disfarce ? .6 : 1)) return true; return quem === 'viatura' ? d < 78 * k && ang < 1.15 : d < 48 * k && ang < 1.25;
}
function linhaLivre(CD, x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), k = Math.ceil(d / 3); for (let i = 1; i < k; i++) if (MA.bate(CD, x0 + (x1 - x0) * i / k, z0 + (z1 - z0) * i / k, .05)) return false; return true; }
// quantos vêm atrás de você em cada estrela
const FORCA = [{ vt: 0, pe: 0 }, { vt: 1, pe: 1 }, { vt: 2, pe: 2 }, { vt: 3, pe: 4, bloq: 1 }, { vt: 3, pe: 5, bloq: 1, heli: 1 }, { vt: 3, pe: 6, bloq: 1, heli: 1, blind: 1 }], forca = n => FORCA[lim(n | 0, 0, 5)];

// ---------- o que custa ----------
const fianca = (n, base, o) => Math.max(.2, [0, .012, .035, .08, .15, .26][lim(n, 0, 5)] * base * (o && o.rendeu ? .6 : 1) * (o && o.reincide ? 1 + Math.min(.5, o.reincide * .1) : 1));
/* cai pouco e tem piso: ser preso nunca acaba com a carreira */
function pena(n, o) { const k = (o && o.rendeu ? .6 : 1) * n; return { conf: -Math.min(5, .9 * k), img: -Math.min(9, 1.7 * k), torcida: -Math.min(4, .7 * k), horas: 2 + n * 2, noticia: n > 1 || !!(o && o.fama > 40) }; }
function suborno(n, fama, r) { const ch = lim(.52 - n * .09 + (fama || 0) / 700, .12, .6); return { chance: ch, deu: r() < ch }; }
const precoSuborno = (n, base) => Math.max(.1, .02 * (n + .5) * base);

// ---------- radares de velocidade e semáforos com câmera ----------
function radares(CD, seed) { // { x, z, dx, dz (sentido da rua), lim, id }: poste na calçada, no meio do quarteirão ou na via expressa
  const r = WF.Motor.criarRng(WF.Motor.hash(seed || 7, CD.pid, 'radar')), l = [], A = CD.RUA / 2; for (let k = 0; k < 400 && l.length < 16; k++) { const v = r() < .5, i = r.int(CD.N + 1), j = r.int(CD.N), s = r() < .5 ? 1 : -1, c = MA.rc(i), m = MA.rc(j) + CD.CELL * (.42 + r() * .16), x = v ? c - s * (A + 1) : m, z = v ? m : c + s * (A + 1); if (l.some(o => Math.hypot(o.x - x, o.z - z) < 105) || MA.bate(CD, x, z, .5) || (CD.lugares || []).some(q => Math.hypot(q.bx - x, q.bz - z) < 9)) continue; l.push({ x, z, cx: v ? c : m, cz: v ? m : c, dx: v ? 0 : s, dz: v ? s : 0, lim: F.limiteEm(CD, x, z), id: l.length }); }
  const R = CD.rodovia; if (R) for (let k = 0; k < 4; k++) { const p = MA.noRodo(R, R.len * (.14 + k * .24)), h = p[2] + (k % 2 ? Math.PI : 0), nx = -Math.sin(h), nz = Math.cos(h), x = p[0] + nx * 9.6, z = p[1] + nz * 9.6; if (!MA.bate(CD, x, z, .4)) l.push({ x, z, cx: p[0], cz: p[1], dx: Math.cos(h), dz: Math.sin(h), lim: 140, id: l.length }); } return l; }
/* passou na linha do radar entre um quadro e o outro, no sentido que ele olha? */
function cruzou(rd, x0, z0, x1, z1) { const a = (x0 - rd.cx) * rd.dx + (z0 - rd.cz) * rd.dz, b = (x1 - rd.cx) * rd.dx + (z1 - rd.cz) * rd.dz; return a < 0 && b >= 0 && b - a < 12 && Math.abs(-(x1 - rd.cx) * rd.dz + (z1 - rd.cz) * rd.dx) < 9.5; }
function multaRadar(kmh, limite, base) { const m = F.multa(kmh, limite, base), ex = kmh - limite; return { valor: m.valor, nivel: m.nivel, pontos: ex < 20 ? 3 : ex < 45 ? 5 : 7 }; }
const TOLERA = 7, temCamera = (i, j) => (i + j) % 2 === 0 && (i * 3 + j * 5) % 8 === 0; // só nos cruzamentos que têm semáforo
const vez = (TR, i, j) => { const c = TR && TR.cruz && TR.cruz.get(i * 32 + j); return c && c.de >= 0 ? c.de : (i + j) % 4 ? 2 : 0; }; // lado com o verde, igual às luzes de js/mundo-fachadas3d.js
const lado = (vx, vz) => Math.abs(vx) > Math.abs(vz) ? vx > 0 ? 0 : 1 : vz > 0 ? 2 : 3;
/* em que cruzamento você acabou de entrar (passou da faixa)? { i, j, de } ou null */
function entrouNo(CD, x0, z0, x1, z1) { const L = CD.CELL, i = Math.round((x1 - MA.rc(0)) / L), j = Math.round((z1 - MA.rc(0)) / L); if (i < 0 || j < 0 || i > CD.N || j > CD.N) return null; const q = CD.RUA / 2 - .5, cx = MA.rc(i), cz = MA.rc(j), d = (x, z) => Math.abs(x - cx) < q && Math.abs(z - cz) < q; return d(x1, z1) && !d(x0, z0) && Math.hypot(x1 - x0, z1 - z0) < 12 ? { i, j, de: lado(x1 - x0, z1 - z0) } : null; }
const LT = 'ABCDEFGHJKLMNPRSTUVXZ', placa = seed => { const r = WF.Motor.criarRng(WF.Motor.hash(seed || 7, 'placa')); return [0, 1, 2].map(() => LT[r.int(LT.length)]).join('') + r.int(10) + LT[r.int(10)] + r.int(10) + r.int(10); };

// ---------- a viatura dirige: acha a rua, desvia de quem está parado, freia, dá ré quando prende ----------
/* n = viatura { x, z, h, vel }; alvo = { x, z, vel }; lista = os outros veículos; op = { gap: distância para parar, forte: encosta }. Devolve { d, presa } (presa = segundos sem sair do lugar) */
function guia(CD, n, alvo, vmax, dt, lista, op) {
  op = op || {}; const g = n.gp || (n.gp = { lat: 0, t: 0, preso: 0, re: 0, lado: 1, ax: n.x, az: n.z, at: 0, presa: 0 }), [HL, HW] = X.dim(n), gap = op.gap || 7, dA = Math.hypot(alvo.x - n.x, alvo.z - n.z);
  const meio = v => MA.rc(lim(Math.round((v - MA.rc(0)) / CD.CELL), 0, CD.N)), rx = meio(n.x), rz = meio(n.z), p = F.rota(CD, n, alvo), perto = [];
  for (const o of lista) if (o !== n && Math.abs(o.x - n.x) < 42 && Math.abs(o.z - n.z) < 42) perto.push(o);
  // na rua, escolhe por onde passar: meio, esquerda ou direita, o que estiver mais livre
  const ex = Math.abs(p.x - n.x) > Math.abs(p.z - n.z), naRua = ex ? Math.abs(n.z - rz) < 8.5 : Math.abs(n.x - rx) < 8.5, falta = ex ? Math.abs(p.x - n.x) : Math.abs(p.z - n.z), s = ex ? Math.sign(p.x - n.x) || 1 : Math.sign(p.z - n.z) || 1, reto = p.reto && !(ex ? Math.abs(alvo.z - rz) < 7.5 : Math.abs(alvo.x - rx) < 7.5);
  if (naRua && !reto && Math.max(Math.abs(n.x), Math.abs(n.z)) < CD.FIM) { const c0 = ex ? rz : rx, al = Math.max(17, n.vel * 1.15);
    if ((g.t -= dt) <= 0) { g.t = .22; let m = -1e9, melhor = 0; for (const of of [0, 2.3, -2.3, 4.3, -4.3, 6.3, -6.3]) { let v = al; for (const o of perto) { const co = Math.abs(ex ? Math.cos(o.h) : Math.sin(o.h)), si = Math.abs(ex ? Math.sin(o.h) : Math.cos(o.h)), [L, B] = X.dim(o), ad = ((ex ? o.x - n.x : o.z - n.z)) * s, la = Math.abs((ex ? o.z : o.x) - c0 - of); if (ad > -1 && la < HW + .35 + B * co + L * si) { const vai = (ex ? Math.cos(o.h) : Math.sin(o.h)) * s * (o.vel || 0); v = Math.min(v, Math.max(0, ad - HL - L * co - B * si) + Math.max(0, vai) * 1.1); } } for (let q = 6; q <= Math.min(al, falta + 4); q += 5) if (MA.bate(CD, ex ? n.x + s * q : c0 + of, ex ? c0 + of : n.z + s * q, HW)) { v = Math.min(v, q - 5); break; } const nota = v - Math.abs(of) * .9 - Math.abs(of - g.lat) * .7; if (nota > m) { m = nota; melhor = of; } } g.lat = melhor; }
    const fr = Math.min(Math.max(8 + n.vel * .35, 9), falta + (p.reto ? 0 : 5)); if (falta > 5) { if (ex) { p.x = n.x + s * fr; p.z = c0 + g.lat; } else { p.z = n.z + s * fr; p.x = c0 + g.lat; } } }
  const dx = p.x - n.x, dz = p.z - n.z, dh = volta(Math.atan2(dz, dx) - n.h), c = Math.cos(n.h), q = Math.sin(n.h); let v = p.reto ? vmax : Math.min(vmax, 9 + falta * .75); if (Math.abs(dh) > .5) v = Math.min(v, 8.5); if (dA < 70) v = Math.min(v, (alvo.vel || 0) + (op.forte ? 6 : 0) * (alvo.vel > 6 ? 1 : 0) + Math.sqrt(20 * Math.max(0, dA - gap)));
  const forca = g.presa >= 4; /* presa no meio dos carros: abre caminho empurrando devagar */ let vao = 1e9, atras = 1e9; for (const o of perto) { const ox = o.x - n.x, oz = o.z - n.z, ad = ox * c + oz * q, la = Math.abs(-ox * q + oz * c), [L, B] = X.dim(o), a = Math.abs(Math.cos(o.h - n.h)), b = Math.abs(Math.sin(o.h - n.h)); if (la > HW + .12 + B * a + L * b) continue; const f = Math.abs(ad) - HL - L * a - B * b - .5; if (ad > 0) { if (!forca || o.solta) vao = Math.min(vao, f); } else atras = Math.min(atras, f); }
  const quer = Math.min(forca ? 5 : v, vao <= 0 ? 0 : Math.sqrt(20 * vao)), andaria = dA > gap + 1.5;
  if (g.re > 0 && !forca) { g.re -= dt; const k = atras > .4 && !MA.bate(CD, n.x - c * (HL + .4), n.z - q * (HL + .4), HW * .8) ? 5 : 0; n.vel += lim(-k - n.vel, -16 * dt, 26 * dt); n.h -= lim(dh, -1, 1) * dt * .9 * (n.vel < -1 ? 1 : 0); if (!k) g.re = 0; }
  else { n.vel += lim(quer - n.vel, -28 * dt, 15 * dt); if (Math.abs(n.vel) < .02) n.vel = 0; n.h += lim(dh, -1, 1) * Math.min(1, dt * 6) * Math.min(1, Math.max(0, n.vel) / 3); if (andaria && n.vel < .9) { if ((g.preso += dt) > 1.5) { g.preso = 0; g.re = 1.1; g.lat = -g.lat; } } else g.preso = Math.max(0, g.preso - dt); }
  const an = n.vel > 0 ? Math.min(n.vel * dt, Math.max(0, vao)) : n.vel * dt; n.x += Math.cos(n.h) * an; n.z += Math.sin(n.h) * an;
  for (const o of perto) if (o.solta || !forca) { const b = X.toca(n, o); if (b && b.prof > .1) { n.x += b.nx * (b.prof - .1) * .5; n.z += b.nz * (b.prof - .1) * .5; } } // nunca fica dentro de outro carro
  if (forca) for (const o of perto) if (!o.solta) { const b = X.toca(n, o); if (b) { const v0 = n.vel, x0 = n.x, z0 = n.z; X.chocar(n, o, b); n.vel = Math.max(n.vel, v0 * .96); n.x += (x0 - n.x) * .6; n.z += (z0 - n.z) * .6; n.dx = n.dz = n.rod = 0; } }
  for (const f of [1, -1]) { const l = (HL - HW) * f, m = MA.bate(CD, n.x + Math.cos(n.h) * l, n.z + Math.sin(n.h) * l, HW); if (m) { n.x += m.x; n.z += m.z; const k = Math.hypot(m.x, m.z) || 1, fr = Math.abs(Math.cos(n.h) * m.x + Math.sin(n.h) * m.z) / k; n.vel *= 1 - .5 * fr; } }
  n.lx = n.x; n.lz = n.z; n.lh = n.h; if ((g.at += dt) > 2) { const a = Math.hypot(n.x - g.ax, n.z - g.az); g.presa = andaria && a < 2.5 ? g.presa + g.at : forca && a < 9 && andaria ? g.presa : 0; g.at = 0; g.ax = n.x; g.az = n.z; }
  return { d: dA, presa: g.presa, vao };
}
/* o policial a pé corre até o alvo contornando parede. Devolve a distância */
function passoPe(CD, q, alvo, v, dt) {
  const dx = alvo.x - q.x, dz = alvo.z - q.z, d = Math.hypot(dx, dz); q.gira = Math.max(0, (q.gira || 0) - dt); const h = Math.atan2(dz, dx) + (q.gira > 0 ? (q.ladoG || 1) * 1.25 : 0), quer = d > (alvo.gap || 1.2) ? v : 0; q.vel += lim(quer - q.vel, -22 * dt, 14 * dt); if (d > .3) q.dir += volta(h - q.dir) * Math.min(1, dt * 9);
  const x0 = q.x, z0 = q.z; q.x += Math.cos(q.dir) * q.vel * dt; q.z += Math.sin(q.dir) * q.vel * dt; const m = MA.bate(CD, q.x, q.z, .6); if (m) { q.x += m.x; q.z += m.z; if (q.gira <= 0 && Math.hypot(q.x - x0, q.z - z0) < q.vel * dt * .55 && q.vel > 1) { q.gira = .9; q.ladoG = -(q.ladoG || 1); } } return d;
}
WF.Procurado = { CRIMES, CORTES, MAX, estrelas, pontos, RAIO, TEMPO, esfria, alcanceTestemunha, ve, linhaLivre, forca, fianca, pena, suborno, precoSuborno, radares, cruzou, multaRadar, TOLERA, temCamera, vez, lado, entrouNo, placa, guia, passoPe };
if (typeof module !== 'undefined' && module.exports) module.exports = WF.Procurado;
})(typeof window !== 'undefined' ? window : globalThis);
