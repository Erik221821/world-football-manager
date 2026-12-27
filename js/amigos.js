/* ENTRE AMIGOS (regras, sem tela): placar histórico de cada dupla guardado neste aparelho, equilíbrio opcional, campeonato da noite
   (todos contra todos e final, ou melhor de três) e as provas rápidas por turnos: faltas, embaixadinha e corrida.
   Nada sai do aparelho. As telas ficam em amigos-tela.js, as provas desenhadas em amigos-provas.js e a partida pela sala em rede-x1.js. */
(function (raiz) {
'use strict';
const W = raiz.WFM, M = W.Motor, CH = 'wfm_amigos', lim = (v, a, b) => v < a ? a : v > b ? b : v;
const num = v => Number.isFinite(+v) ? +v : 0, limpa = n => String(n === undefined || n === null ? '' : n).replace(/[<>"&`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const id = n => { const s = limpa(n).toLowerCase(); return (s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s); }; // "João" e "joao" são a mesma pessoa
const PROVAS = {
  partida: { ico: '⚽', nome: 'Partida', cor: 'verde', txt: 'Um contra um no controle' },
  penaltis: { ico: '🥅', nome: 'Pênaltis', cor: 'roxo', txt: 'Um bate, o outro defende' },
  faltas: { ico: '🎯', nome: 'Faltas', cor: 'vermelho', txt: 'Cinco cobranças; no ângulo vale mais', un: 'pontos', turno: 1 },
  embaixadinha: { ico: '🤹', nome: 'Embaixadinha', cor: 'laranja', txt: 'Quem deixa a bola mais tempo no ar', un: 'pontos', turno: 1 },
  corrida: { ico: '🏃', nome: 'Corrida', cor: 'azul', txt: '80 metros contra o fantasma do melhor', un: 's', turno: 1, menor: 1 }
};
const valor = (tipo, v) => tipo === 'corrida' ? (v / 1000).toFixed(2).replace('.', ',') + ' s' : String(v), melhor = (tipo, a, b) => a === b ? 0 : (PROVAS[tipo] || {}).menor ? (a < b ? 1 : -1) : (a > b ? 1 : -1);

// ---------- guardado neste aparelho ----------
let mem = null;
const vazio = () => ({ v: 1, par: {}, vistos: [], rec: {}, nomes: [], noite: null, op: {} }), obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
function ler() { let o = null; try { o = JSON.parse(raiz.localStorage.getItem(CH)); } catch (e) { o = null; } if (!obj(o) && mem) o = JSON.parse(mem); const z = vazio(); if (!obj(o)) return z; for (const k in z) if (o[k] === undefined || Array.isArray(o[k]) !== Array.isArray(z[k]) || obj(z[k]) && !obj(o[k])) o[k] = z[k]; return o; }
function gravar(o) { mem = JSON.stringify(o); try { raiz.localStorage.setItem(CH, mem); } catch (e) { /* sem espaço: vale até fechar */ } }
const muda = f => { const o = ler(), r = f(o); gravar(o); return r; };
const lembrar = (o, n) => { n = limpa(n); if (n) o.nomes = [n].concat(o.nomes.filter(x => id(x) !== id(n))).slice(0, 12); };

// ---------- placar entre dois amigos ----------
const parDe = (a, b) => [id(a), id(b)].sort().join('|');
/* x = { id, tipo, a, b, ga, gb, pen: [a, b], venceu: 'a' | 'b' | null, ta, tb }. Conta uma vez por id. Na prova, ga e gb são as marcas. */
function vencedor(x) {
  if (x.venceu !== undefined) return x.venceu; const t = PROVAS[x.tipo] && PROVAS[x.tipo].turno ? melhor(x.tipo, num(x.ga), num(x.gb)) : Math.sign(num(x.ga) - num(x.gb)) || (x.pen ? Math.sign(num(x.pen[0]) - num(x.pen[1])) : 0); return t > 0 ? 'a' : t < 0 ? 'b' : null;
}
function registrar(x) {
  const a = limpa(x.a), b = limpa(x.b); if (!a || !b || id(a) === id(b)) return false; const v = vencedor(x), prova = x.tipo !== 'partida';
  const novo = muda(o => {
    if (x.id && o.vistos.includes(x.id)) return false; if (x.id) o.vistos = [x.id].concat(o.vistos).slice(0, 300); lembrar(o, b); lembrar(o, a);
    const k = parDe(a, b), p = obj(o.par[k]) ? o.par[k] : o.par[k] = { n: {}, v: {}, g: {}, e: 0, j: 0, sq: null, u: [] }, A = id(a), B = id(b); p.n = { [A]: a, [B]: b }; p.j++; for (const q of [A, B]) { p.v[q] = p.v[q] || 0; p.g[q] = p.g[q] || 0; }
    if (!prova) { p.g[A] += num(x.ga); p.g[B] += num(x.gb); } const q = v === 'a' ? A : v === 'b' ? B : null; if (q) { p.v[q]++; p.sq = p.sq && p.sq.q === q ? { q, n: p.sq.n + 1 } : { q, n: 1 }; } else { p.e++; p.sq = null; }
    p.u = [{ t: x.t || Date.now(), k: x.tipo, a: A, ga: num(x.ga), gb: num(x.gb), pen: x.pen || null, q }].concat(p.u || []).slice(0, 12); return true;
  });
  const CA = W.CopaAmigos; if (novo && CA) CA.anotar('am|' + (x.id || Date.now() + a + b), a, b, num(x.ga), num(x.gb), { pen: x.pen || x.tipo === 'penaltis' ? 1 : 0, venceu: v === 'a' ? a : v === 'b' ? b : null, prova }); return novo;
}
function confronto(a, b) { // sempre do ponto de vista de a
  const p = ler().par[parDe(a, b)], A = id(a), B = id(b), z = { a: limpa(a), b: limpa(b), j: 0, va: 0, vb: 0, e: 0, ga: 0, gb: 0, seq: null, ultimos: [] }; if (!obj(p)) return z;
  return Object.assign(z, { j: num(p.j), va: num((p.v || {})[A]), vb: num((p.v || {})[B]), e: num(p.e), ga: num((p.g || {})[A]), gb: num((p.g || {})[B]), seq: p.sq && p.sq.n ? { quem: p.sq.q === A ? 'a' : 'b', n: p.sq.n } : null,
    ultimos: (Array.isArray(p.u) ? p.u : []).map(u => { const vira = u.a !== A; return { t: u.t, tipo: u.k, ga: vira ? u.gb : u.ga, gb: vira ? u.ga : u.gb, pen: u.pen ? (vira ? [u.pen[1], u.pen[0]] : u.pen) : null, v: u.q === null ? null : u.q === A ? 'a' : 'b' }; }) });
}
const rivais = () => Object.values(ler().par).filter(p => obj(p) && obj(p.n)).map(p => { const n = Object.values(p.n); return confronto(n[0], n[1]); }).filter(c => c.j).sort((x, y) => (y.ultimos[0] || { t: 0 }).t - (x.ultimos[0] || { t: 0 }).t);
function provoca(c) { // a frase que chama a revanche
  if (!c.j) return `Primeiro duelo entre ${c.a} e ${c.b}. Quem larga na frente?`; const lid = c.va > c.vb ? c.a : c.vb > c.va ? c.b : null, seq = c.seq && c.seq.n >= 2 ? c.seq : null, quem = seq && (seq.quem === 'a' ? c.a : c.b), outro = seq && (seq.quem === 'a' ? c.b : c.a);
  if (seq) return seq.n >= 4 ? `${quem} venceu ${seq.n} seguidas. Alguém para esse trem?` : `${quem} venceu ${seq.n} seguidas. ${outro} vai deixar?`; if (!lid) return `Tudo igual: ${c.va} a ${c.vb}. O próximo desempata.`;
  const d = Math.abs(c.va - c.vb), at = lid === c.a ? c.b : c.a; return d === 1 ? `${lid} está um na frente. ${at} empata no próximo.` : `${lid} abriu ${d} de vantagem. Hora da reação de ${at}.`;
}
function recorde(tipo, nome, v) { return muda(o => { const r = o.rec[tipo]; if (r && melhor(tipo, v, r.v) <= 0) return false; o.rec[tipo] = { nome: limpa(nome), v, t: Date.now() }; return true; }); }

// ---------- equilíbrio opcional ----------
const EQ = { livre: ['Sem ajuste', 'Cada time com a força que tem'], igual: ['Times iguais', 'O time mais fraco sobe até a força do outro'], ajuda: ['Ajuda quem perde', 'Times iguais e reforço para quem vem perdendo'] };
const media = l => { const v = (l.titulares || []).map(i => l.time.jogadores.find(j => j.id === i)).filter(Boolean); return v.reduce((s, j) => s + M.geral(j), 0) / Math.max(1, v.length); };
const bonus = (tipo, v, n) => !n ? v : tipo === 'corrida' ? Math.round(v * (1 - .02 * Math.min(4, n))) : Math.round(v * (1 + .1 * Math.min(4, n))); // vantagem combinada nas provas: 10% por derrota seguida (na corrida, 2% do tempo)
const reforca = (l, n) => { if (n > .4) for (const j of l.time.jogadores) for (const k in j.attr) j.attr[k] = lim(Math.round(j.attr[k] + n), 1, 99); }; // mexe só na cópia desta partida
const ajuste = (c, lado) => c.seq && c.seq.n >= 1 && c.seq.quem !== lado ? Math.min(9, c.seq.n * 3) : 0; // três pontos por derrota seguida, até nove
function equilibrar(cfg, modo, c) {
  const r = { CASA: 0, FORA: 0 }; if (modo !== 'igual' && modo !== 'ajuda') return r; for (let i = 0; i < 4; i++) { const a = media(cfg.casa), b = media(cfg.fora), d = a - b; if (Math.abs(d) < .6) break; reforca(d > 0 ? cfg.fora : cfg.casa, Math.abs(d)); r[d > 0 ? 'FORA' : 'CASA'] += Math.abs(d); }
  if (modo === 'ajuda' && c) for (const [L, k, l] of [['CASA', 'casa', 'a'], ['FORA', 'fora', 'b']]) { const n = ajuste(c, l); reforca(cfg[k], n); r[L] += n; } r.CASA = Math.round(r.CASA); r.FORA = Math.round(r.FORA); return r;
}
function cfgPartida(o) { // o = { ta, tb, seed, eq, conf }: partida avulsa entre dois amigos, sem carreira
  const CA = W.CopaAmigos, c = CA.cfg({ seed: o.seed >>> 0, fases: [[{ a: { time: o.ta }, b: { time: o.tb } }]] }, 0, 0); c.casa.ia = c.fora.ia = false; c.reforco = equilibrar(c, o.eq, o.conf); return c;
}

// ---------- campeonato da noite ----------
const MIST = ['penaltis', 'faltas', 'embaixadinha', 'corrida'];
function novaNoite(o) { // o = { gente: [{ nome, time }], tipo: 'partida' | 'penaltis' | 'mistura' | prova, eq, seed }
  const g = o.gente.map(x => ({ nome: limpa(x.nome), time: x.time })), n = g.length; if (n < 2 || n > 6 || g.some(x => !x.nome) || new Set(g.map(x => id(x.nome))).size !== n) return null;
  const seed = o.seed >>> 0, r = M.criarRng(seed), jogos = []; for (let i = n - 1; i > 0; i--) { const k = r.int(i + 1); [g[i], g[k]] = [g[k], g[i]]; }
  let ant = -1; const tipo = () => { if (o.tipo !== 'mistura') return PROVAS[o.tipo] ? o.tipo : 'partida'; let k = r.int(MIST.length); if (k === ant) k = (k + 1) % MIST.length; ant = k; return MIST[k]; };
  if (n === 2) for (let i = 0; i < 3; i++) jogos.push({ a: i % 2, b: 1 - i % 2, tipo: tipo(), fase: 'melhor', res: null });
  else { const v = g.map((_, i) => i); if (n % 2) v.push(-1); for (let q = 0; q < v.length - 1; q++) { for (let i = 0; i < v.length / 2; i++) { const a = v[i], b = v[v.length - 1 - i]; if (a >= 0 && b >= 0) jogos.push({ a: q % 2 ? b : a, b: q % 2 ? a : b, tipo: tipo(), fase: 'grupo', res: null }); } v.splice(1, 0, v.pop()); } }
  return { id: 'n' + seed.toString(36) + '-' + (o.t || Date.now()).toString(36), seed, tipo: o.tipo, eq: EQ[o.eq] ? o.eq : 'livre', gente: g, jogos, fim: false, campeao: null };
}
const semVolta = N => N.gente.length === 2;
function tabela(N) { // vitória 3; decidida nos pênaltis vale 2 para quem vence e 1 para quem perde; prova empatada, 1 para cada
  const T = N.gente.map((x, i) => ({ i, nome: x.nome, time: x.time, pts: 0, j: 0, v: 0, d: 0, sg: 0, gp: 0 })); for (const x of N.jogos) { const s = x.res; if (!s || x.fase === 'final') continue; const A = T[x.a], B = T[x.b], prova = x.tipo !== 'partida'; A.j++; B.j++;
    if (!prova) { A.gp += s.ga; B.gp += s.gb; A.sg += s.ga - s.gb; B.sg += s.gb - s.ga; } else { const q = s.v === 'a' ? 1 : s.v === 'b' ? -1 : 0; A.sg += q; B.sg -= q; } if (!s.v) { A.pts++; B.pts++; continue; } const V = s.v === 'a' ? A : B, D = V === A ? B : A; V.v++; D.d++; if (s.pen && !prova) { V.pts += 2; D.pts++; } else V.pts += 3; }
  const direto = (p, q) => { const x = N.jogos.find(y => y.fase !== 'final' && y.res && y.res.v && (y.a === p.i && y.b === q.i || y.a === q.i && y.b === p.i)); return x ? ((x.res.v === 'a' ? x.a : x.b) === p.i ? -1 : 1) : 0; };
  return T.sort((p, q) => q.pts - p.pts || q.v - p.v || q.sg - p.sg || q.gp - p.gp || direto(p, q) || M.hash(N.seed, p.i) - M.hash(N.seed, q.i));
}
const proximo = N => N.fim ? -1 : N.jogos.findIndex(x => !x.res);
function lancar(N, i, r) { // r = { ga, gb, pen }; devolve o texto do erro ou null
  const x = N.jogos[i]; if (!x || x.res || N.fim) return 'Esse jogo já foi.'; const v = vencedor({ tipo: x.tipo, ga: r.ga, gb: r.gb, pen: r.pen }); if (!v && (x.fase !== 'grupo' || x.tipo === 'partida' || x.tipo === 'penaltis')) return 'Esse jogo precisa de um vencedor.';
  x.res = { ga: num(r.ga), gb: num(r.gb), pen: r.pen || null, v }; const vit = q => N.jogos.filter(y => y.res && y.res.v && y[y.res.v] === q).length;
  if (semVolta(N)) { for (const q of [0, 1]) if (vit(q) >= 2) { N.fim = true; N.campeao = q; N.jogos = N.jogos.filter(y => y.res); } return null; }
  if (x.fase === 'final') { N.fim = true; N.campeao = x[v]; return null; } if (N.jogos.every(y => y.res)) { const T = tabela(N), t = N.tipo === 'mistura' ? 'penaltis' : x.tipo; N.jogos.push({ a: T[0].i, b: T[1].i, tipo: t, fase: 'final', res: null }); } return null;
}
const validaNoite = N => obj(N) && Array.isArray(N.gente) && N.gente.length > 1 && N.gente.every(x => obj(x) && x.nome) && Array.isArray(N.jogos) && N.jogos.length && N.jogos.every(x => obj(x) && N.gente[x.a] && N.gente[x.b] && PROVAS[x.tipo]) ? N : null;

// ---------- falta: a bola, a barreira e o goleiro ----------
const GOL = { l: 3.66, h: 2.44 };
function faltas(seed) { // as mesmas cinco cobranças para todo mundo
  const r = M.criarRng(M.hash(seed >>> 0, 'faltas')), v = []; for (let i = 0; i < 5; i++) { const d = 18.5 + i * 1.7 + r() * 1.6, y = (r() * 2 - 1) * (i < 2 ? 4 : 7.5), s = y > 0 ? 1 : -1; v.push({ d, y, n: 3 + (i > 1) + (i > 3), lado: s, gk: -s * (.35 + r() * .4), vg: 3.7 + i * .22, ideal: lim(.44 + (d - 18) * .03, .42, .8) }); } return v;
}
const FOLGA = .055;
function chutar(q, e) { // e = { x: -1..1, y: 0..1, f: 0..1, c: -1..1 }; tudo depende só da mira, da força e do efeito
  const x = lim(num(e.x), -1.25, 1.25), y = lim(num(e.y), 0, 1.2), f = lim(num(e.f), 0, 1), c = lim(num(e.c), -1, 1), b = f - q.ideal, er = Math.sign(b) * Math.max(0, Math.abs(b) - FOLGA), v = 17 + 14 * f, T = q.d / v, arco = 9.8 * T * T / 7;
  const gx = x * GOL.l * (1 + Math.abs(er) * .9), gy = Math.max(.08, y * GOL.h + er * 6), em = s => ({ x: q.y + (gx - q.y) * s + c * 1.7 * 4 * s * (1 - s), z: Math.max(.11, gy * s + arco * 4 * s * (1 - s)) });
  const sb = 9.15 / q.d, centro = q.y + (q.lado * 1.9 - q.y) * sb, meia = q.n * .27, p = em(sb), alt = 1.95; let res = 'GOL', at = 1;
  if (Math.abs(p.x - centro) < meia && p.z < alt) { res = 'BARREIRA'; at = sb; } else if (Math.abs(gx) > GOL.l + .1 || gy > GOL.h + .1) res = 'FORA'; else if (Math.abs(gx) > GOL.l - .1 || gy > GOL.h - .1) res = 'TRAVE';
  else { const dist = Math.hypot(gx - q.gk, Math.max(0, gy - 1.1) * 1.15), alcance = .62 + Math.max(0, T - .3 - Math.abs(c) * .03) * q.vg; if (dist < alcance) res = 'DEFENDIDO'; }
  const ang = res === 'GOL' && Math.abs(gx) > GOL.l * .66 && gy > GOL.h * .62; return { res, pts: res !== 'GOL' ? 0 : ang ? 3 : 2, ang, T, em, at, gx, gy, barreira: { x: centro, meia, alt, s: sb } };
}

// ---------- embaixadinha: tocar na hora em que a bola chega ----------
const ALT = { pe: .35, joelho: .95, cabeca: 1.75 };
function embaixada(seed) { return { r: M.criarRng(M.hash(seed >>> 0, 'embaixada')), n: 0, pts: 0, combo: 0, t: 0, dur: 1.15, de: .35, onde: 'pe', prox: 'pe', fim: false, ult: null }; }
const janela = S => Math.max(.045, .17 - S.n * .0024);
const altura = S => { const s = S.t / S.dur, a = ALT[S.prox], h = S.de + (a - S.de) * s; return Math.max(0, h + 1.15 * S.dur * S.dur * 4 * s * (1 - s)); };
function passoEmb(S, dt) { if (S.fim) return; S.t += dt; if (S.t > S.dur + janela(S)) { S.fim = true; S.ult = 'caiu'; } }
function tocar(S) { // devolve 'perfeito' | 'boa' | 'cedo' | null (toque ignorado)
  if (S.fim) return null; const d = S.t - S.dur, j = janela(S); if (d < -j * 2.6) return null; if (d < -j) { S.fim = true; return S.ult = 'cedo'; } const p = Math.abs(d) < j * .36; S.n++; S.combo = p ? S.combo + 1 : 0; S.pts += p ? 2 : 1; S.onde = S.prox; S.de = ALT[S.prox]; S.t = 0;
  S.dur = Math.max(.44, .98 - S.n * .0125) * (.92 + S.r() * .16); S.prox = S.n < 5 ? 'pe' : ['pe', 'joelho', 'cabeca'][S.r.int(S.n < 12 ? 2 : 3)]; return S.ult = p ? 'perfeito' : 'boa';
}

// ---------- corrida de 80 metros com barreiras ----------
const PISTA = 80;
function corrida(seed) { const r = M.criarRng(M.hash(seed >>> 0, 'corrida')); return { x: 0, v: 0, t: 0, pe: null, pulo: 0, tropeco: 0, bar: [22, 41, 60].map(b => Math.round((b + r() * 6) * 10) / 10), pass: 0, fim: false, tempo: 0, fita: [0], tombos: 0, passo: 0 }; }
function pisar(S, lado) { if (S.fim || S.pulo > 0 || S.tropeco > 0) return false; if (S.pe === lado) { S.v *= .93; return false; } S.pe = lado; S.passo++; S.v = Math.min(10.8, S.v + 1.25 * (1 - S.v / 11.2)); return true; }
function pular(S) { if (S.fim || S.pulo > 0 || S.tropeco > 0) return false; S.pulo = .52; return true; }
function passoCor(S, dt) {
  if (S.fim) return; S.t += dt; if (S.pulo > 0) S.pulo -= dt; else S.v = Math.max(0, S.v - S.v * .62 * dt); if (S.tropeco > 0) S.tropeco -= dt; S.x += S.v * dt; const b = S.bar[S.pass]; if (b !== undefined && S.x >= b) { S.pass++; if (!(S.pulo > .02)) { S.v *= .35; S.tropeco = .38; S.tombos++; } }
  while (S.fita.length <= S.t * 10) S.fita.push(Math.round(Math.min(PISTA, S.x) * 10) / 10); if (S.x >= PISTA) { S.fim = true; S.tempo = Math.round((S.t - (S.x - PISTA) / Math.max(.5, S.v)) * 1000); } else if (S.t > 45) { S.fim = true; S.tempo = 45000 + Math.round((PISTA - S.x) * 100); }
}
const fantasma = (fita, t) => { const i = Math.floor(t * 10), a = fita[Math.min(i, fita.length - 1)], b = fita[Math.min(i + 1, fita.length - 1)]; return i >= fita.length - 1 ? PISTA : a + (b - a) * (t * 10 - i); };

W.Amigos = { PROVAS, EQ, PISTA, GOL, FOLGA, ALT, valor, melhor, id, limpa, ler, muda, registrar, vencedor, confronto, rivais, provoca, recorde, bonus, equilibrar, ajuste, media, cfgPartida, novaNoite, tabela, proximo, lancar, validaNoite, faltas, chutar, embaixada, janela, altura, passoEmb, tocar, corrida, pisar, pular, passoCor, fantasma,
  nomes: () => ler().nomes.filter(n => typeof n === 'string'), op: () => ler().op, guardaOp: x => muda(o => { Object.assign(o.op, x); (x.nomes || []).slice().reverse().forEach(n => lembrar(o, n)); }), noite: () => validaNoite(ler().noite), guardaNoite: N => muda(o => { o.noite = N; }), zerar: () => muda(o => { o.par = {}; o.rec = {}; o.vistos = []; }) };
if (typeof module !== 'undefined' && module.exports) module.exports = W.Amigos;
})(typeof window !== 'undefined' ? window : globalThis);
