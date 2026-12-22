/* FUTSAL: motor do jogo de quadra, sem tela. Quadra de 40 x 20 m, 5 contra 5, gol de 3 x 2 m.
   Regras: dois tempos de 20 minutos, lateral cobrado com o pé, tiro de meta com a mão do goleiro, sem impedimento,
   faltas acumuladas (da 6ª falta no tempo em diante, tiro livre direto da marca de 10 m, sem barreira), pênalti da marca de 6 m,
   expulso deixa o time com um a menos por 2 minutos ou até sofrer gol, um pedido de tempo por tempo e pênaltis no mata-mata.
   Coordenadas: centro da quadra em (0, 0); CASA ataca para x = +20. */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor, GK = raiz.WFM.Goleiro, cl = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), OUTRO = { CASA: 'FORA', FORA: 'CASA' };
const ESC = 1.34, CX = 20, CY = 10, GY = 1.5, GZ = 2, AREA = 6, G = 9.8, ATR = .9;
const PAPEL = { GOL: 'Goleiro', FIX: 'Fixo', ALA: 'Ala', PIV: 'Pivô' }, BASE = { GOL: [-18.6, 0], FIX: [-11, 0], ALA1: [-5, -6.5], ALA2: [-5, 6.5], PIV: [5, 0] };
const papelDe = p => p === 'GOL' ? 'GOL' : p === 'ZAG' ? 'FIX' : p === 'ATA' ? 'PIV' : 'ALA';
const NIVEL = { facil: { v: .9, erro: 1.35, ia: .7 }, normal: { v: 1, erro: 1.1, ia: 1 }, dificil: { v: 1.05, erro: .9, ia: 1.25 }, craque: { v: 1.09, erro: .75, ia: 1.45 }, lenda: { v: 1.12, erro: .6, ia: 1.65 } };

class Futsal {
  constructor(cfg, o) {
    o = o || {}; this.cfg = cfg; this.rng = M.criarRng(cfg.seed || 1); this.hum = o.humanos || {}; this.niv = NIVEL[o.dificuldade] || NIVEL.normal; this.trava = o.trava || null; this.ritmo = 20 / ((o.minutos || 3) * 60);
    this.bola = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; this.placar = { CASA: 0, FORA: 0 }; this.eventos = []; this.periodo = 1; this.min = 0; this.relogio = 0; this.fase = 'parada'; this.com = null; this.chute = null; this.passe = null; this.ctl = {}; this.ant = { CASA: {}, FORA: {} }; this.carga = { CASA: 0, FORA: 0 }; this.tempoPedido = { CASA: 0, FORA: 0 }; this.stats = {};
    this.T = {}; for (const L of ['CASA', 'FORA']) { const l = cfg[L.toLowerCase()], js = l.jogadores.slice(), gol = js.filter(j => j.fp === 'GOL').sort((a, b) => b.ger - a.ger)[0] || js[0], linha = js.filter(j => j !== gol).sort((a, b) => b.ger - a.ger);
      const fix = linha.find(j => j.fp === 'FIX') || linha[0], piv = linha.find(j => j.fp === 'PIV' && j !== fix) || linha.find(j => j !== fix), alas = linha.filter(j => j !== fix && j !== piv).slice(0, 2), quinteto = [[gol, 'GOL'], [fix, 'FIX'], [alas[0], 'ALA1'], [alas[1], 'ALA2'], [piv, 'PIV']];
      if (this.trava && this.trava.L === L && !quinteto.some(([j]) => j.id === this.trava.id)) { const eu = js.find(j => j.id === this.trava.id); if (eu) { const k = quinteto.findIndex(([, s]) => s.startsWith(eu.fp === 'PIV' ? 'PIV' : eu.fp === 'FIX' ? 'FIX' : 'ALA')); quinteto[k < 1 ? 4 : k][0] = eu; } }
      this.T[L] = { L, nome: l.nome, sigla: l.sigla, cor: l.cor, cor2: l.cor2, campo: quinteto.map(([j, s]) => this.criar(j, L, s)), banco: js.filter(j => !quinteto.some(([q]) => q === j)), faltas: 0, exp: [], cartoes: {} }; }
    this.P = [...this.T.CASA.campo, ...this.T.FORA.campo]; for (const a of this.P) this.stats[a.id] = { gols: 0, ass: 0, passes: 0, certos: 0, chutes: 0, desarmes: 0, faltas: 0, perdas: 0 };
    this.saida('CASA');
  }
  criar(j, L, s) { return { id: j.id, j, lado: L, s, x: 0, y: 0, vx: 0, vy: 0, vel: 0, dir: L === 'CASA' ? 0 : Math.PI, acao: null, ta: 0, sem: 0, cond: 100, alt: 0, slot: [s === 'GOL' ? 'GOL' : 'MEI'] }; }
  sx(L) { return L === 'CASA' ? 1 : -1; } golX(L) { return CX * this.sx(L); } // gol que L ataca
  ev(tipo, L, a, x) { const e = { tipo, time: L, autor: a ? a.id : null, min: Math.floor((this.periodo - 1) * 20 + this.min), id: this.eventos.length, ...x }; this.eventos.push(e); if (this.aoEvento) this.aoEvento(e); return e; }
  base(a, ataque) { const s = this.sx(a.lado), b = BASE[a.s], B = this.bola; if (a.s === 'GOL') return [s * b[0], cl(B.y * .25, -1.2, 1.2)]; const sh = cl(B.x * s, -12, 12) * .55, avanco = ataque ? 5 : -3; return [s * cl(b[0] + sh + avanco, -17, 15), cl(b[1] + (a.s === 'PIV' || a.s === 'FIX' ? B.y * .45 : B.y * .2), -9, 9)]; }
  emCampo(L) { return this.T[L].campo.filter(a => !a.fora); }
  saida(L) { this.parar('SAIDA', L, 0, 0, true); }
  parar(tipo, L, x, y, salto) {
    this.fase = 'parada'; this.com = null; this.chute = null; this.passe = null; Object.assign(this.bola, { x, y, z: 0, vx: 0, vy: 0, vz: 0 });
    const tom = tipo === 'META' ? this.T[L].campo.find(a => a.s === 'GOL') : this.emCampo(L).filter(a => a.s !== 'GOL').sort((a, b) => dist(a, this.bola) - dist(b, this.bola))[0];
    this.pd = { tipo, time: L, quem: tom, t: 0 }; for (const a of this.P) { a.acao = null; a.salto = null; a.sem = 0; if (salto) { const p = this.base(a, a.lado === L); a.x = p[0]; a.y = p[1]; a.vx = a.vy = 0; } }
    if (tipo === 'SAIDA') for (const a of this.P) { const s = this.sx(a.lado); a.x = s * Math.min(-1.2, Math.abs(a.x) * -1); if (a.lado !== L && Math.hypot(a.x, a.y) < 3.2) a.x = -s * 3.4; }
    if (tipo === 'TIRO10' || tipo === 'PENALTI') for (const a of this.P) if (a !== tom && a.s !== 'GOL') { const s = this.sx(L); a.x = cl(x - s * 5.5 + (a.lado === L ? -2 : 0), -19, 19); a.y = a.y * .5; } else if (a.s === 'GOL' && a.lado !== L) { a.x = this.golX(L) - this.sx(L) * .6; a.y = 0; }
    if (tom) { tom.x = x - this.sx(L) * .7; tom.y = y; tom.dir = Math.atan2(-y * .3, this.sx(L)); } this.evento = { tipo };
  }
  piloto(L) { return this.hum[L] ? L : null; }
  meu(a) { return a && this.hum[a.lado] && this.ctl[a.lado] === a; }
  escolher(L, c) { // quem a pessoa controla: o travado ou o mais perto da bola
    if (this.trava && this.trava.L === L) { this.ctl[L] = this.P.find(a => a.id === this.trava.id && !a.fora) || null; return; } const atual = this.ctl[L];
    if (this.com && this.com.lado === L) { this.ctl[L] = this.com; return; } if (this.passe && this.passe.para.lado === L && (!atual || c.troca)) { this.ctl[L] = this.passe.para; return; }
    if (!atual || atual.fora || c.troca && c.novo && c.novo.troca || atual.s === 'GOL') { const v = this.emCampo(L).filter(a => a.s !== 'GOL' && a !== (c.novo && c.novo.troca ? atual : null)).sort((a, b) => dist(a, this.bola) - dist(b, this.bola)); this.ctl[L] = v[0] || atual; }
  }
  ir(a, dx, dy, v, dt) { const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } const tx = dx * v, ty = dy * v, k = Math.min(1, dt * 7.5); a.vx += (tx - a.vx) * k; a.vy += (ty - a.vy) * k; a.x = cl(a.x + a.vx * dt, -CX - 1.5, CX + 1.5); a.y = cl(a.y + a.vy * dt, -CY - 1.2, CY + 1.2); a.vel = Math.hypot(a.vx, a.vy); if (a.vel > .3) a.dir = Math.atan2(a.vy, a.vx); a.cond = Math.max(30, a.cond - dt * a.vel * .012); }
  ate(a, x, y, dt, rapido) { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d < .25) { this.ir(a, 0, 0, 0, dt); return; } this.ir(a, dx / d, dy / d, Math.min(d * 2.2, this.vmax(a, rapido)), dt); }
  vmax(a, corre) { const v = (4 + a.j.attr.vel * .036) * (corre ? 1 : .72) * (a.cond > 40 ? 1 : .85); return this.hum[a.lado] ? v : v * this.niv.v; }
  solta(a, vx, vy, vz) { Object.assign(this.bola, { vx, vy, vz: vz || 0 }); this.bola.z = Math.max(this.bola.z, .03); this.com = null; this.toque = a.lado; this.ultimo = a; a.sem = .35; a.acao = 'chuta'; a.ta = 0; a.forca = cl((Math.hypot(vx, vy) - 6) / 16, .25, 1); a.dir = Math.atan2(vy, vx); if (this.fase === 'parada') this.fase = 'jogo'; if (this.aoSom) this.aoSom('chute'); }
  passar(a, b, alto, dir) {
    const B = this.bola, st = this.stats[a.id]; st.passes++; if (!b) { const d = dir === undefined ? a.dir : dir, v = alto ? 11 : 13; this.solta(a, Math.cos(d) * v, Math.sin(d) * v, alto ? 4.5 : 0); return; }
    const d = dist(a, b), v = alto ? cl(d * 1.05 + 4, 8, 15) : cl(d * 1.25 + 5, 8, 19), t = d / v, er = (1.15 - a.j.attr.pas * .009) * (this.hum[a.lado] ? .6 : this.niv.erro), lx = b.x + b.vx * t * .8 + (this.rng() - .5) * er * 1.4, ly = b.y + b.vy * t * .8 + (this.rng() - .5) * er * 1.4, an = Math.atan2(ly - B.y, lx - B.x), vv = Math.hypot(lx - B.x, ly - B.y) / t;
    this.solta(a, Math.cos(an) * vv, Math.sin(an) * vv, alto ? G * t / 2 : 0); this.passe = { de: a, para: b, t: 0 };
  }
  chutar(a, f, mira, alto) { // f de 0 a 1; mira de -1 a 1 (canto); alto de 0 a 1 (altura)
    const B = this.bola, L = a.lado, gx = this.golX(L), d = Math.max(1.5, Math.hypot(gx - B.x, B.y)), er = (1.2 - a.j.attr.fin * .0085) * (.55 + d / 14) * (this.hum[L] ? 1 : this.niv.erro), yg = cl(mira, -1.2, 1.2) * GY * .8 + (this.rng() + this.rng() - 1) * er * 1.3, zg = Math.max(.05, (alto === undefined ? .3 + f * .6 : alto * 1.7) + (f > .9 ? (f - .9) * 6 : 0) + (this.rng() - .4) * er * .5);
    const v = 12 + f * 14, T = Math.hypot(gx - B.x, yg - B.y) / v, an = Math.atan2(yg - B.y, gx - B.x); this.stats[a.id].chutes++; this.solta(a, Math.cos(an) * v, Math.sin(an) * v, (zg - B.z) / T + G * T / 2); this.passe = null;
    const c = this.chute = { autor: a, L, t: 0, T, yg, zg, alvo: Math.abs(yg) < GY && zg < GZ }, gk = this.T[OUTRO[L]].campo.find(x => x.s === 'GOL' && !x.fora);
    if (gk && c.alvo) { const tg = Math.max(.08, Math.abs(gk.x - B.x) / Math.max(1, Math.abs(this.bola.vx))), yk = B.y + this.bola.vy * tg, alc = Math.abs(yk - gk.y), ref = gk.j.attr.ref || 60, lin = this.linhaLivre(B.x, B.y, gx, yg, L), p = cl(.7 - alc * .26 - (v - 12) * .012 + (ref - 60) * .004 + tg * .32 - (d < 5 ? .1 : 0) + (lin < .6 ? .06 : 0) + (this.hum[L] ? .17 : 0), .1, .93) * (this.hum[gk.lado] ? 1 : this.niv.ia > 1 ? 1.06 : .97);
      c.tg = tg; c.yk = yk; c.defende = this.rng() < p; const lado = Math.sign(yk - gk.y) || 1; gk.salto = GK.plano(34 + gk.y * ESC, 34 + yk * ESC, Math.min(2.6, zg * ESC), c.defende, c.defende ? undefined : lado); /* em unidades da tela (ESC) */ gk.salto.v = 1 / cl(tg * .7, .12, .3); }
    this.ev('FINALIZACAO', L, a, {});
  }
  falta(a, c) { // a fez falta em c
    const L = a.lado, T = this.T[L], x = c.x, y = c.y; T.faltas++; this.stats[a.id].faltas++; c.acao = 'caido'; c.ta = 0; c.queda = 1;
    const naArea = Math.hypot(x - this.golX(c.lado), y) < AREA; let cart = null; const r = this.rng(); if (r < .07 + a.j.attr.agr * .0012) { const k = (T.cartoes[a.id] || 0) + 1; T.cartoes[a.id] = k; cart = k >= 2 ? 'VERMELHO' : 'AMARELO'; if (cart === 'VERMELHO') this.expulsar(a); }
    this.ev('FALTA', L, a, { alvo: c.id, n: T.faltas, cartao: cart }); if (cart) this.ev('CARTAO', L, a, { cor: cart });
    if (naArea) return this.parar('PENALTI', c.lado, this.golX(c.lado) - this.sx(c.lado) * 6, 0, false);
    if (T.faltas >= 6) return this.parar('TIRO10', c.lado, this.golX(c.lado) - this.sx(c.lado) * 10, 0, false); // da 6ª falta em diante: tiro livre direto sem barreira
    this.parar('FALTA', c.lado, cl(x, -CX + .5, CX - .5), cl(y, -CY + .3, CY - .3), false);
  }
  expulsar(a) { a.fora = true; a.x = 0; a.y = this.sx(a.lado) * -CY - 3; a.alt = -10; const T = this.T[a.lado]; T.exp.push({ a, ate: this.relogio + 2 / this.ritmo }); /* 2 minutos de jogo */ }
  voltaExpulso(L) { const T = this.T[L], e = T.exp.shift(); if (!e) return; const b = T.banco.shift(); if (!b) return; const n = this.criar(b, L, e.a.s); const p = this.base(n, false); n.x = p[0]; n.y = this.sx(L) * -CY; T.campo[T.campo.indexOf(e.a)] = n; this.P[this.P.indexOf(e.a)] = n; this.stats[n.id] = this.stats[n.id] || { gols: 0, ass: 0, passes: 0, certos: 0, chutes: 0, desarmes: 0, faltas: 0, perdas: 0 }; this.ev('VOLTA', L, n, {}); }
  marcar(L) {
    const c = this.chute, a = c && c.L === L ? c.autor : this.ultimo && this.ultimo.lado === L ? this.ultimo : this.emCampo(L).filter(x => x.s !== 'GOL').sort((p, q) => dist(p, this.bola) - dist(q, this.bola))[0], ass = this.ultPasse && this.ultPasse.para === a && this.ultPasse.de.lado === L && this.relogio - this.ultPasse.t < 6 ? this.ultPasse.de : null;
    this.placar[L]++; if (a && a.lado === L) { this.stats[a.id].gols++; if (ass) this.stats[ass.id].ass++; } this.chute = null; this.passe = null; this.com = null; this.ev('GOL', L, a, { assistencia: ass ? ass.id : null, placar: [this.placar.CASA, this.placar.FORA], contra: a && a.lado !== L });
    if (this.T[OUTRO[L]].exp.length) this.voltaExpulso(OUTRO[L]); // time com um a menos que sofre gol volta a ter cinco
    this.fase = 'gol'; this.tGol = 2.6; this.golDe = L; if (a) { a.acao = 'comemora'; a.ta = 0; } if (this.aoSom) this.aoSom('gol');
  }
  bolaFora() {
    const B = this.bola, ult = this.toque || 'CASA';
    if (Math.abs(B.x) > CX) { const atacou = B.x > 0 ? 'CASA' : 'FORA'; if (Math.abs(B.y) < GY && B.z < GZ) return this.marcar(atacou); if (this.chute) this.ev('FINALIZACAO_FORA', this.chute.L, this.chute.autor, {}); const def = OUTRO[atacou];
      if (ult === atacou) return this.parar('META', def, this.golX(atacou) - this.sx(atacou) * 2.5, cl(B.y * .3, -2, 2), false); return this.parar('ESCANTEIO', atacou, this.golX(atacou) - this.sx(atacou) * .3, B.y > 0 ? CY - .3 : -CY + .3, false); }
    if (Math.abs(B.y) > CY) return this.parar('LATERAL', OUTRO[ult], cl(B.x, -CX + .5, CX - .5), B.y > 0 ? CY - .1 : -CY + .1, false);
  }
  atualizar(dt, ctr) {
    ctr = ctr || {}; this.relogio += dt; for (const a of this.P) { a.ta += dt; if (a.acao && a.ta > (a.acao === 'comemora' ? 3 : a.acao === 'caido' ? 1.4 : a.acao === 'mergulha' ? 1.2 : .5)) { a.acao = a.acao === 'mergulha' ? 'levanta' : null; a.ta = 0; } if (a.sem > 0) a.sem -= dt; }
    for (const L of ['CASA', 'FORA']) { const T = this.T[L]; if (T.exp.length && this.relogio > T.exp[0].ate) this.voltaExpulso(L); if (this.hum[L]) this.escolher(L, ctr[L] || {}); }
    if (this.fase === 'fim' || this.fase === 'intervalo') return;
    if (this.fase === 'gol') { this.tGol -= dt; this.fisica(dt, true); for (const a of this.P) if (!a.fora) { const p = this.base(a, false); this.ate(a, p[0], p[1], dt * .6, false); } if (this.tGol <= 0) this.saida(OUTRO[this.golDe]); return; }
    const antes = Math.floor(this.min); this.min += dt * this.ritmo; if (this.min >= 20 && this.fase !== 'parada') { if (this.periodo === 1) { this.fase = 'intervalo'; this.ev('INTERVALO', null, null, {}); return; } this.fase = 'fim'; this.ev('FIM', null, null, { placar: [this.placar.CASA, this.placar.FORA] }); return; } void antes;
    if (this.fase === 'parada') return this.cobranca(dt, ctr);
    this.fisica(dt); if (this.fase !== 'jogo') return;
    for (const a of this.P) if (!a.fora) { if (a.acao === 'caido') { this.ir(a, 0, 0, 0, dt); continue; } if (a.s === 'GOL' && !this.meu(a)) this.goleiro(a, dt); else if (this.meu(a)) this.pessoa(a, ctr[a.lado] || {}, dt); else this.ia(a, dt); }
    if (this.maos && this.com !== this.maos) this.maos = null; if (this.maos) this.afastar(this.maos, 4.5, dt);
    this.disputa(dt);
  }
  afastar(g, r, dt) { for (const b of this.emCampo(OUTRO[g.lado])) { if (b.s === 'GOL') continue; const dx = b.x - g.x, dy = b.y - g.y, d = Math.hypot(dx, dy) || .1; if (d < r) { const k = Math.min(r - d, dt * 12 + (d < r - 1 ? r - 1 - d : 0)); b.x = cl(b.x + dx / d * k, -CX, CX); b.y = cl(b.y + dy / d * k, -CY, CY); } } }
  segundoTempo() { if (this.fase !== 'intervalo') return; this.periodo = 2; this.min = 0; this.T.CASA.faltas = this.T.FORA.faltas = 0; this.tempoPedido = { CASA: 0, FORA: 0 }; for (const a of this.P) a.cond = Math.min(100, a.cond + 15); this.saida('FORA'); }
  pedirTempo(L) { if (this.tempoPedido[L] >= 1) return false; this.tempoPedido[L]++; for (const a of this.T[L].campo) a.cond = Math.min(100, a.cond + 8); this.ev('TEMPO', L, null, {}); return true; }
  fisica(dt, so) {
    const B = this.bola; if (this.com && !so) { const a = this.com, k = .55; B.x += (a.x + Math.cos(a.dir) * k - B.x) * Math.min(1, dt * 14); B.y += (a.y + Math.sin(a.dir) * k - B.y) * Math.min(1, dt * 14); B.z = 0; B.vx = a.vx; B.vy = a.vy; return; }
    const x0 = B.x, y0 = B.y; B.x += B.vx * dt; B.y += B.vy * dt; if (B.z > 0 || B.vz > 0) { B.vz -= G * dt; B.z += B.vz * dt; if (B.z <= 0) { B.z = 0; if (B.vz < -1.5) { B.vz *= -.35; B.vx *= .8; B.vy *= .8; } else B.vz = 0; } } else { const k = Math.exp(-ATR * dt); B.vx *= k; B.vy *= k; } // bola de futsal: pesada, quica pouco
    if (so) return; const c = this.chute; if (c) { c.t += dt; const gk = this.T[OUTRO[c.L]].campo.find(x => x.s === 'GOL' && !x.fora); if (gk && c.tg !== undefined && c.t >= c.tg && !c.feito) { c.feito = 1; if (c.defende) return this.defesa(gk, c); } if (c.t > 2.5) this.chute = null; }
    if (Math.abs(B.x) > CX || Math.abs(B.y) > CY) return this.bolaFora();
    if (this.passe) { this.passe.t += dt; if (this.passe.t > 2.6 || Math.hypot(B.vx, B.vy) < 1.2) this.passe = null; }
    const sx = B.x - x0, sy = B.y - y0, sl = sx * sx + sy * sy || 1e-6; if (B.z < 1.1) for (const a of this.P) { if (a.fora || a.sem > 0 || a.acao === 'caido' || a.acao === 'mergulha' || a.s === 'GOL' && this.chute && this.chute.L !== a.lado && !this.chute.defende) continue; const k = cl(((a.x - x0) * sx + (a.y - y0) * sy) / sl, 0, 1), d = Math.hypot(a.x - x0 - sx * k, a.y - y0 - sy * k); if (d < (a.s === 'GOL' && this.naArea(a) ? .9 : this.chute && this.chute.L !== a.lado ? .42 : .6)) { if (this.chute && this.chute.L !== a.lado && a.s !== 'GOL' && this.rng() < .45) { a.sem = .3; continue; } this.pegar(a); break; } }
  }
  naArea(a) { return Math.hypot(a.x + this.golX(a.lado), a.y) < AREA + .5; }
  defesa(gk, c) { const B = this.bola, segura = this.rng() < .45 + (gk.j.attr.ref || 60) * .004 - Math.hypot(B.vx, B.vy) * .012; this.ev('DEFESA', gk.lado, gk, { alvo: c.autor.id }); this.chute = null; gk.acao = 'defende'; gk.ta = 0;
    if (segura) { const gx = -this.golX(gk.lado), s0 = this.sx(gk.lado), x = (gk.x - gx) * s0 < 1 ? gx + s0 * 1 : gk.x; B.x = x; B.y = cl(gk.y, -GY, GY); B.z = 1; B.vx = B.vy = B.vz = 0; return this.parar('META', gk.lado, x, B.y, false); } const s = -this.sx(c.L); B.vx = s * (3 + this.rng() * 4); B.vy = (this.rng() - .5) * 10; B.vz = 2; this.toque = gk.lado; }
  pegar(a) { this.maos = a.s === 'GOL' && this.naArea(a) && !(this.passe && this.passe.de.lado === a.lado) ? a : null; a.seg = 0; if (this.passe && this.passe.para === a) { this.stats[this.passe.de.id].certos++; this.ultPasse = { de: this.passe.de, para: a, t: this.relogio }; } else if (this.passe && this.passe.de.lado !== a.lado) this.stats[this.passe.de.id].perdas++; this.passe = null; if (this.chute && this.chute.L !== a.lado) { this.ev('BLOQUEIO', a.lado, a, {}); this.chute = null; } this.com = a; this.toque = a.lado; this.ultimo = a; a.dec = .15 + this.rng() * .35; }
  disputa(dt) { // botes: o marcador perto de quem conduz pode roubar ou fazer falta
    const c = this.com; if (!c || c === this.maos || c.s === 'GOL' && this.naArea(c)) return; for (const a of this.emCampo(OUTRO[c.lado])) { if (a.s === 'GOL' || a.sem > 0 || dist(a, c) > 1.05) continue; a.sem = .5; const hum = this.meu(a) ? 1.15 : this.niv.ia, p = cl(.22 + (a.j.attr.des - c.j.attr.dri) * .006, .06, .5) * (this.meu(c) ? .85 : 1) * hum, r = this.rng();
      if (r < p) { this.stats[a.id].desarmes++; this.stats[c.id].perdas++; this.ev('DESARME', a.lado, a, { alvo: c.id }); this.com = null; this.bola.vx = Math.cos(a.dir) * 4; this.bola.vy = Math.sin(a.dir) * 4; c.sem = .6; this.toque = a.lado; return; }
      if (r > 1 - (.035 + a.j.attr.agr * .0007) * (a.bote ? 1.6 : 1)) return this.falta(a, c); }
  }
  goleiro(a, dt) { // fica entre a bola e o centro do gol, nunca atrás da linha; só mergulha na hora certa
    const L = a.lado, s = this.sx(L), gx = -this.golX(L), B = this.bola, c = this.chute;
    if (a.acao === 'mergulha' || a.acao === 'levanta' || a.acao === 'defende' && a.ta < .5) { this.ir(a, 0, 0, 0, dt); return this.naLinha(a); }
    if (this.com === a) { a.dir = s > 0 ? 0 : Math.PI; this.ir(a, 0, 0, 0, dt); this.naLinha(a); a.seg = (a.seg || 0) + dt; if (a.seg > (this.maos === a ? 1.1 : .5)) this.repor(a); return; }
    if (c && c.L !== L && !c.feito) {
      if (c.tg !== undefined) { const hora = c.defende ? c.tg * .45 : c.tg * .8; if (a.salto && a.acao !== 'mergulha' && c.t > hora) { a.acao = 'mergulha'; a.ta = 0; } this.ate(a, a.x, cl(c.defende ? c.yk : a.y + (c.yk - a.y) * .35, -GY + .15, GY - .15), dt, true); }
      else this.ir(a, 0, 0, 0, dt); return this.naLinha(a);
    }
    const solta = !this.com && Math.hypot(B.x - gx, B.y) < AREA && B.z < 1 && !(this.passe && this.passe.de.lado === L); if (solta) { this.ate(a, B.x, B.y, dt, true); return this.naLinha(a); }
    const d = Math.hypot(B.x - gx, B.y) || 1, perto = this.com && this.com.lado !== L && d < 9, k = cl(d * .11, .5, perto ? 1.6 : 2.4);
    this.ate(a, gx + (B.x - gx) / d * k * Math.abs(s) , cl(B.y / d * k, -GY + .2, GY - .2), dt, perto); this.naLinha(a); a.dir = Math.atan2(B.y - a.y, B.x - a.x);
  }
  naLinha(a) { const gx = -this.golX(a.lado), s = this.sx(a.lado); if ((a.x - gx) * s < .35) a.x = gx + s * .35; } // o goleiro nunca entra no gol
  repor(a) { // o goleiro entrega a bola para quem está livre de verdade, longe dos rivais
    const L = a.lado, s = this.sx(L), riv = this.emCampo(OUTRO[L]); let m = null;
    for (const b of this.emCampo(L)) { if (b === a || b.s === 'GOL') continue; const d = dist(a, b), lane = this.linhaLivre(a.x, a.y, b.x, b.y, L), longe = Math.min(9, ...riv.filter(o => o.s !== 'GOL').map(o => dist(o, b))); if (d < 3 || lane < 1.6 || longe < 2.6) continue; const v = longe * .6 + lane * .3 + b.x * s * .05 - d * .04; if (!m || v > m.v) m = { b, v, d }; }
    if (!m && a.seg < 3) return; a.seg = 0; this.maos = null; const alvo = m ? m.b : this.emCampo(L).filter(b => b !== a && b.s !== 'GOL').sort((p, q) => this.folga(q) - this.folga(p))[0];
    this.passar(a, alvo, m ? m.d > 13 : true); this.bola.z = Math.max(this.bola.z, .6);
  }
  folga(b) { let m = 9; for (const o of this.emCampo(OUTRO[b.lado])) if (o.s !== 'GOL') m = Math.min(m, dist(o, b)); return m; }
  linhaLivre(x0, y0, x1, y1, L) { // menor distância de um rival até a linha do passe ou do chute
    let m = 9; const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1e-6; for (const o of this.emCampo(OUTRO[L])) { const k = cl(((o.x - x0) * dx + (o.y - y0) * dy) / l2, 0, 1); if (k < .04) continue; m = Math.min(m, Math.hypot(o.x - x0 - dx * k, o.y - y0 - dy * k)); } return m;
  }
  livre(b) { let m = 9; for (const o of this.emCampo(OUTRO[b.lado])) m = Math.min(m, dist(o, b)); return m + (this.golX(b.lado) * this.sx(b.lado) - Math.abs(this.golX(b.lado) - b.x)) * .05; }
  plano(L) { // onde cada um deve estar agora: fixo na cobertura, apoio perto da bola, ala aberto do outro lado, pivô lá na frente
    const P = this.planos || (this.planos = {}); if (P[L] && this.relogio - P[L].t < .25) return P[L].pos;
    const s = this.sx(L), B = this.bola, c = this.com, tem = c ? c.lado === L : this.toque === L, eu = this.ctl[L], livres = this.emCampo(L).filter(a => a.s !== 'GOL' && a !== c && a !== eu), pos = new Map(), bu = B.x * s, by = B.y, lado = by >= 0 ? 1 : -1, xy = (u, y) => [cl(u, -CX + 1.5, CX - 1.2) * s, cl(y, -CY + .8, CY - .8)];
    if (tem) {
      const R = this.rup || (this.rup = {}); if (!R[L] || this.relogio > R[L].ate + 2.2) { const v = livres.filter(a => a.s !== 'FIX'); R[L] = v.length && bu > -8 ? { a: this.rng.item(v), ate: this.relogio + 1.6, y: (this.rng() < .5 ? -1 : 1) * (1.5 + this.rng() * 2) } : { a: null, ate: this.relogio + 1 }; }
      const slots = [['fundo', xy(Math.min(bu - 7.5, 6), cl(-by * .35, -4, 4))], ['apoio', xy(bu - 2.8, by - lado * 4.6)], ['pivo', xy(cl(bu + 8, 5, 15.5), cl(by * .3, -3, 3))], ['aberto', xy(cl(bu + 2.5, -10, 14), -lado * 7)]].slice(0, livres.length);
      const pref = { FIX: 'fundo', PIV: 'pivo', ALA1: lado < 0 ? 'apoio' : 'aberto', ALA2: lado > 0 ? 'apoio' : 'aberto' }, resto = livres.slice();
      for (const [nome, p] of slots) { let m = null, mv = 1e9; for (const a of resto) { const v = Math.hypot(p[0] - a.x, p[1] - a.y) + (pref[a.s] === nome ? 0 : 5); if (v < mv) { mv = v; m = a; } } if (!m) break; resto.splice(resto.indexOf(m), 1); pos.set(m, p); }
      const r = this.rup[L]; if (r.a && pos.has(r.a) && this.relogio < r.ate) pos.set(r.a, xy(CX - 4, r.y)); // infiltração: um corre nas costas da defesa
    } else {
      const meuGol = -CX * s, atac = this.emCampo(OUTRO[L]).filter(o => o.s !== 'GOL' && o !== c).sort((p, q) => Math.abs(p.x - meuGol) - Math.abs(q.x - meuGol)), def = livres.filter(a => a !== this.pressor(L)), usados = new Set();
      for (const o of atac) { let m = null, mv = 1e9; for (const a of def) { if (usados.has(a)) continue; const v = dist(a, o); if (v < mv) { mv = v; m = a; } } if (!m) break; usados.add(m); const gx = meuGol - o.x, gy = -o.y, d = Math.hypot(gx, gy) || 1, bx = B.x - o.x, byy = B.y - o.y, db = Math.hypot(bx, byy) || 1; pos.set(m, [cl(o.x + gx / d * 1.5 + bx / db * .7, -CX + 1.5, CX - 1.5), cl(o.y + gy / d * 1.5 + byy / db * .7, -CY + .5, CY - .5)]); }
      for (const a of def) if (!usados.has(a)) pos.set(a, xy(cl(bu - 5, -15, 8), by * .4)); // sobra: cobertura no meio
    }
    P[L] = { t: this.relogio, pos }; return pos;
  }
  pressor(L) { // quem aperta a bola: um só, o mais perto, para não virar um bando atrás dela
    const c = this.com; if (!c || c.lado === L) return null; const k = this.prs || (this.prs = {}), v = this.emCampo(L).filter(a => a.s !== 'GOL' && !this.meu(a)); if (!v.length) return null; const eu = this.ctl[L];
    if (eu && this.hum[L] && dist(eu, c) < 2.5) return null; let m = v.reduce((p, q) => dist(q, c) < dist(p, c) ? q : p); if (k[L] && v.includes(k[L]) && dist(k[L], c) < dist(m, c) + 1.5) m = k[L]; return k[L] = m;
  }
  cacador(L) { // bola solta: vai o que chega primeiro
    const B = this.bola, px = B.x + B.vx * .4, py = B.y + B.vy * .4, k = this.cac || (this.cac = {}), v = this.emCampo(L).filter(a => a.s !== 'GOL' && !this.meu(a)); if (!v.length) return null; const d = a => Math.hypot(a.x - px, a.y - py) / this.vmax(a, true);
    let m = v.reduce((p, q) => d(q) < d(p) ? q : p); if (k[L] && v.includes(k[L]) && d(k[L]) < d(m) + .35) m = k[L]; return k[L] = m;
  }
  ia(a, dt) {
    const L = a.lado, B = this.bola, s = this.sx(L);
    if (this.com === a) return this.conduzir(a, dt);
    if (this.passe && this.passe.para === a) { const v2 = B.vx * B.vx + B.vy * B.vy || 1, k = Math.max(0, ((a.x - B.x) * B.vx + (a.y - B.y) * B.vy) / v2); return this.ate(a, B.x + B.vx * Math.min(k, 1.2), B.y + B.vy * Math.min(k, 1.2), dt, true); }
    if (!this.com && !(this.passe && this.passe.de.lado === L) && this.cacador(L) === a) return this.ate(a, B.x + B.vx * .3, B.y + B.vy * .3, dt, true);
    if (this.com && this.com.lado !== L && this.pressor(L) === a) { const c = this.com, gx = -CX * s - c.x, gy = -c.y, d = Math.hypot(gx, gy) || 1, dc = dist(a, c); a.bote = dc < 1.4; return this.ate(a, c.x + gx / d * (dc > 2.5 ? 1.1 : .55), c.y + gy / d * (dc > 2.5 ? 1.1 : .55), dt, dc > 1.2); }
    const p = this.plano(L).get(a) || this.base(a, this.com ? this.com.lado === L : this.toque === L), dd = Math.hypot(p[0] - a.x, p[1] - a.y); if (dd < .45) { this.ir(a, 0, 0, 0, dt); a.dir = Math.atan2(B.y - a.y, B.x - a.x); return; } this.ate(a, p[0], p[1], dt, dd > 3.5);
  }
  conduzir(a, dt) { // o computador com a bola: chuta quando tem chance, passa para quem está livre, conduz para o gol
    const L = a.lado, s = this.sx(L), gx = this.golX(L), riv = this.emCampo(OUTRO[L]), gk = riv.find(o => o.s === 'GOL'), marc = Math.min(9, ...riv.filter(o => o.s !== 'GOL').map(o => dist(o, a))), dg = Math.hypot(gx - a.x, a.y); a.dec -= dt;
    if (a.dec <= 0) { a.dec = .2 + this.rng() * .3;
      const limpo = this.linhaLivre(a.x, a.y, gx, cl(a.y * .3, -1, 1), L), ang = Math.abs(a.y) / Math.max(1, Math.abs(gx - a.x)), xg = cl(1 - dg / 15, 0, 1) * cl(1 - ang * .8, .15, 1) * (limpo > 1.1 ? 1 : limpo > .6 ? .45 : .15);
      if (dg < 14 && this.rng() < xg * .8 * this.niv.ia + (dg < 6 && limpo > .8 ? .3 : 0)) { const m = gk ? (gk.y > .1 ? -1 : gk.y < -.1 ? 1 : this.rng() < .5 ? -1 : 1) : 1; return this.chutar(a, .6 + this.rng() * .35, m * (.55 + this.rng() * .4)); }
      const r = this.rup && this.rup[L]; let best = null;
      for (const b of this.emCampo(L)) { if (b === a) continue; const d = dist(a, b); if (d < 2.6 || d > 22) continue; const lane = this.linhaLivre(a.x, a.y, b.x, b.y, L); if (lane < (b.s === 'GOL' ? 2.4 : 1.05)) continue; const v = (b.x - a.x) * s * .17 + Math.min(4, this.folga(b)) * .45 + (r && r.a === b && this.relogio < r.ate ? 1.7 : 0) - d * .03 - (b.s === 'GOL' ? 2.6 : 0) + (this.rng() - .5) * .6 * this.niv.erro; if (!best || v > best.v) best = { b, v, d }; }
      if (best && (marc < 1.9 && best.v > -2 || best.v > 1.5 && this.rng() < .55 || best.v > .5 && this.rng() < .18)) return this.passar(a, best.b, best.d > 15 && this.rng() < .3);
    }
    const fuga = riv.reduce((v, o) => { const d = dist(o, a); return o.s !== 'GOL' && d < 3 ? [v[0] + (a.x - o.x) / d / d, v[1] + (a.y - o.y) / d / d] : v; }, [0, 0]), alvoX = gx - s * 5, dx = alvoX - a.x, dy = cl(a.y * .5, -4, 4) - a.y, n = Math.hypot(dx, dy) || 1;
    this.ir(a, dx / n + fuga[0] * 1.6, dy / n + fuga[1] * 1.6, this.vmax(a, marc > 2.5 && dg > 7) * (dg < 7 ? .75 : 1), dt);
  }
  pessoa(a, c, dt) {
    c = Object.assign({}, c, { x: +c.x || 0, y: +c.y || 0 });
    const L = a.lado, s = this.sx(L), m = Math.hypot(c.x, c.y), tem = this.com === a, pk = L, an = this.ant[pk], dir = m > .2 ? Math.atan2(c.y, c.x) : a.dir;
    this.ir(a, c.x, c.y, this.vmax(a, c.correr) * (tem ? .93 : 1), dt);
    if (tem) {
      if (c.chute) this.carga[pk] = Math.min(1, this.carga[pk] + dt * 1.6); else if (this.carga[pk] > 0) { const f = this.carga[pk]; this.carga[pk] = 0; this.chutar(a, f, Math.abs(c.y) > .3 ? Math.sign(c.y) * .9 : (this.rng() < .5 ? -.8 : .8)); }
      else if (c.passe && !an.passe) this.passar(a, this.alvo(a, dir), false, dir);
      else if (c.lanca && !an.lanca) this.passar(a, this.alvo(a, dir, true), true, dir);
      else if (c.enfia && !an.enfia) { const b = this.alvo(a, dir); if (b) { const lx = b.x + s * 3.5; this.solta(a, (lx - a.x) / 1.1, (b.y - a.y) / 1.1, 0); this.passe = { de: a, para: b, t: 0 }; this.stats[a.id].passes++; } }
    } else if (this.com && this.com.lado !== L) { if (c.passe || c.chute) { a.bote = true; if (dist(a, this.com) < 1.6 && c.correr) this.ir(a, this.com.x - a.x, this.com.y - a.y, this.vmax(a, true), dt); } else a.bote = false; }
    else if (!this.com && !this.passe && (c.passe || c.chute) && dist(a, this.bola) < 1.2 && this.bola.z < 1.2) this.pegar(a);
    an.passe = c.passe; an.lanca = c.lanca; an.enfia = c.enfia; an.chute = c.chute;
  }
  alvo(a, dir, longe) { let m = null, mv = -1e9; for (const b of this.emCampo(a.lado)) { if (b === a) continue; const d = dist(a, b); if (d < 2 || d > (longe ? 30 : 22)) continue; const an = Math.abs(Math.atan2(Math.sin(Math.atan2(b.y - a.y, b.x - a.x) - dir), Math.cos(Math.atan2(b.y - a.y, b.x - a.x) - dir))); if (an > 1) continue; const v = -an * 6 - d * .08 + this.livre(b) * .3; if (v > mv) { mv = v; m = b; } } return m; }
  cobranca(dt, ctr) { // reinícios: lateral com o pé, escanteio, tiro de meta com a mão, faltas e pênaltis
    const D = this.pd, q = D.quem, B = this.bola, L = D.time, s = this.sx(L); D.t += dt; if (!q || q.fora) return this.parar(D.tipo, L, B.x, B.y);
    for (const a of this.P) if (!a.fora && a !== q) { if (D.tipo === 'PENALTI' || D.tipo === 'TIRO10') { if (a.s === 'GOL' && a.lado !== L) { this.ate(a, this.golX(L) - s * .5, 0, dt); continue; } } const p = this.base(a, a.lado === L); if (D.tipo === 'SAIDA' && a.lado !== L && Math.hypot(p[0], p[1]) < 3) p[0] = -s * 3.2; if (D.tipo === 'META' && a.lado !== L) { const dx = p[0] - B.x, dy = p[1] - B.y, d = Math.hypot(dx, dy) || 1; if (d < 6) { p[0] = B.x + dx / d * 6; p[1] = B.y + dy / d * 6; } } this.ate(a, p[0], p[1], dt, false); } if (D.tipo === 'META') this.afastar(q, 5, dt);
    if (D.tipo === 'META') { this.ir(q, 0, 0, 0, dt); this.naLinha(q); B.x = q.x + s * .3; B.y = q.y; B.z = 1; } else this.ate(q, B.x - s * .55 * (D.tipo === 'LATERAL' ? 0 : 1), B.y - (D.tipo === 'LATERAL' ? Math.sign(B.y) * .5 : 0), dt, true);
    q.dir = D.tipo === 'LATERAL' ? (B.y > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.atan2(-B.y * .4, s); if (D.t < .9) return;
    const c = ctr[L] || {}, eu = this.hum[L] && (!this.trava || this.trava.id === q.id || this.trava.L !== L) && D.t < 6, an = this.ant[L];
    if (eu) { const m = Math.hypot(c.x, c.y), dir = m > .25 ? Math.atan2(c.y, c.x) : q.dir; this.ctl[L] = q;
      if (D.tipo === 'PENALTI' || D.tipo === 'TIRO10' || D.tipo === 'FALTA' && Math.abs(this.golX(L) - B.x) < 13) { if (c.chute) this.carga[L] = Math.min(1, this.carga[L] + dt * 1.4); else if (this.carga[L] > 0) { const f = this.carga[L]; this.carga[L] = 0; this.chutar(q, f, Math.abs(c.y) > .3 ? Math.sign(c.y) * .9 : (this.rng() < .5 ? -.85 : .85)); this.fase = 'jogo'; } else if (c.passe && !an.passe && D.tipo === 'FALTA') { this.passar(q, this.alvo(q, dir), false, dir); this.fase = 'jogo'; } an.passe = c.passe; return; }
      if (c.passe && !an.passe || c.lanca && !an.lanca || c.chute && !an.chute) { this.passar(q, this.alvo(q, dir, true) || this.emCampo(L).filter(b => b !== q && b.s !== 'GOL')[0], !!(c.lanca || c.chute), dir); if (D.tipo === 'META') this.bola.z = 1; this.fase = 'jogo'; } an.passe = c.passe; an.lanca = c.lanca; an.chute = c.chute; return; }
    if (this.hum[L] && D.t < 4) return; // 4 segundos para cobrar
    if (D.tipo === 'PENALTI' || D.tipo === 'TIRO10') { this.chutar(q, .65 + this.rng() * .3, this.rng() < .5 ? -.85 : .85); this.fase = 'jogo'; return; }
    if (D.tipo === 'FALTA' && Math.abs(this.golX(L) - B.x) < 11 && this.rng() < .5) { this.chutar(q, .8, this.rng() < .5 ? -.8 : .8); this.fase = 'jogo'; return; }
    if (D.tipo === 'META') { q.seg = D.t; const z = this.fase; this.fase = 'jogo'; this.repor(q); if (this.com === null && this.bola.vx === 0 && this.bola.vy === 0) this.fase = z; return; }
    const v = this.emCampo(L).filter(b => b !== q && b.s !== 'GOL').sort((p, r) => this.livre(r) - this.livre(p)); this.passar(q, v[0], D.tipo === 'ESCANTEIO' && this.rng() < .4); this.fase = 'jogo';
  }
  nota(id) { const s = this.stats[id]; if (!s) return 6; return Math.round(cl(6 + s.gols * .8 + s.ass * .5 + s.certos * .04 + s.desarmes * .15 - s.perdas * .06 - s.faltas * .05 + (s.chutes ? .1 : 0), 3, 10) * 10) / 10; }
  vencedor() { return this.placar.CASA > this.placar.FORA ? 'CASA' : this.placar.FORA > this.placar.CASA ? 'FORA' : null; }
  penaltis() { const r = { CASA: 0, FORA: 0 }; for (let i = 0; i < 5 || r.CASA === r.FORA && i < 20; i++) for (const L of ['CASA', 'FORA']) if (this.rng() < .74) r[L]++; return r; }
  resultado() { const v = this.vencedor(), pen = !v && this.cfg.desempate ? this.penaltis() : null; return { placar: { ...this.placar }, pen, vencedor: v || (pen ? (pen.CASA > pen.FORA ? 'CASA' : 'FORA') : null), eventos: this.eventos, notas: Object.fromEntries(this.P.map(a => [a.id, this.nota(a.id)])), stats: this.stats }; }
  static simular(cfg, o) { const J = new Futsal(cfg, { ...(o || {}), humanos: {}, minutos: (o && o.minutos) || 2 }); let n = 0; while (J.fase !== 'fim' && n++ < 20000) { if (J.fase === 'intervalo') J.segundoTempo(); J.atualizar(.05, {}); } return J.resultado(); }
}
Futsal.REGRAS = ['Dois tempos de 20 minutos, cronometrados.', 'Cinco em quadra: goleiro, fixo, dois alas e pivô.', 'Sem impedimento.', 'Lateral cobrado com o pé, com a bola parada na linha.', 'Tiro de meta com a mão do goleiro.', 'Faltas acumuladas: da 6ª falta do time no tempo em diante, tiro livre direto da marca de 10 m, sem barreira.', 'Pênalti da marca de 6 m.', 'Expulso: o time fica com um a menos por 2 minutos ou até sofrer gol.', 'Um pedido de tempo por tempo.', 'No mata-mata, empate vai para os pênaltis.', 'Substituições à vontade.'];
Futsal.PAPEL = PAPEL; Futsal.papelDe = papelDe; Futsal.QUADRA = { CX, CY, GY, GZ, AREA, ESC };
raiz.WFM.Futsal = Futsal;
})(typeof window !== 'undefined' ? window : globalThis);
