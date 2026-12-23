/* GOLEIRO ANIMADO: o goleiro do pênalti como uma coreografia contínua, calculada só pelo tempo (serve para o jogo ao vivo e para o replay).
   Espera na linha (balanço, passinhos, pulinho para provocar), lê o cobrador, carrega o peso, impulsiona com a perna do lado,
   voa esticado em arco com os braços à frente, encontra a bola com as luvas, cai amortecendo, rola e levanta; depois comemora ou lamenta.

   Para reaproveitar (por exemplo no pênalti do arcade), sem depender da tela de pênaltis:
     const p = GoleiroAnim.plano({ gx, gy, tChute, tBola, alvo: { y, z }, lado: -1|0|1, defende, tarde, segura, tSai, reacao, semente });
     GoleiroAnim.ligar(boneco, p, leitor, bola);   // boneco = jogador do leitor 3D (vira a ação 'gkPen'), bola = { x, y, z } do campo
     a cada quadro: GoleiroAnim.passo(boneco, t);  // t = tempo do lance em segundos (o mesmo relógio de tChute)
   plano() sem "lado" deixa o goleiro só esperando/lendo. Medidas em metros do campo (gol em x = 105 ou 0). */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {};
const HIP = 1.26, ALC = 1.45, QUADRIL = .9; // altura do quadril em pé, do quadril às luvas com o braço esticado, quadril do boneco (unidade local)
const lim = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
const suave = (a, b, v) => { const k = lim((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const io = u => { u = lim(u, 0, 1); return u * u * (3 - 2 * u); }, sai = u => { u = lim(u, 0, 1); return 1 - (1 - u) * (1 - u); };
// braços: [abre, levanta à frente, dobra o cotovelo, gira] (abre e gira contam para fora do corpo)
const BR = { espera: [.72, .42, .8, -.3], provoca: [1.55, .25, .3, -.3], cima: [.1, 2.9, .1, 0], frente: [.35, 1.55, .25, -.2], chao: [.45, 1.75, .45, -.3], abraca: [.18, 1.15, 1.75, -.3], cabeca: [.45, 2.4, 1.8, -.7], punho: [.22, 2.8, .45, 0], baixo: [.2, .15, .3, -.3], apoio: [.55, .75, .15, -.3] };
// pernas: [coxa à frente, joelho, abre, pé]
const PE = { base: [.3, -.62, .2], pronto: [.5, -.98, .24], fundo: [.62, -1.2, .28], reta: [.06, -.12, .12], estica: [.02, -.08, .3], dobra: [.6, -1.15, .05], ajoelha: [1.35, -2.15, .1], apoio: [.95, -1.15, .18], solta: [.3, -.45, .08], agacha: [1.15, -1.95, .34] };
const v4 = (a, b, k) => a.map((x, i) => mix(x, b[i] === undefined ? x : b[i], k));

function plano(o) {
  const p = Object.assign({ gx: 104.6, gy: 34, semente: 0, reacao: 'neutro' }, o), A = p.alvo || { y: p.gy, z: 1 };
  p.tC = (p.tChute === undefined ? Infinity : p.tChute) + (p.tBola || 0); p.s = p.lado === undefined ? 0 : p.lado; p.f = p.gx > 52.5 ? -1 : 1; p.h = ((p.semente >>> 0) % 997) / 997;
  if (p.lado === undefined) { p.modo = 'espera'; return p; }
  if (!p.lado) { p.modo = 'centro'; p.Y = A.y; p.Z = lim(A.z, .15, 2.4); p.tSai = Math.min(p.tSai === undefined ? p.tChute : p.tSai, p.tC - .3); p.t1 = p.tSai; p.t2 = p.tC; return p; }
  p.modo = 'mergulho'; const s = p.lado; let Y, Z;
  if (p.defende) { Y = A.y; Z = A.z; }
  else if (p.tarde) { const d = Math.abs(A.y - p.gy); Y = p.gy + s * Math.max(1.2, d - .75); Z = A.z > 1.2 ? A.z - .55 : A.z + .4; } // canto certo, mas a bola foi mais longe que as luvas
  else { Y = p.gy + s * (2.4 + p.h * .7); Z = .45 + p.h * 1.05; } // caiu para o outro lado
  Z = lim(Z, .22, 2.35);
  const th = mix(1.47, .62, suave(.35, 2.25, Z)), H = Math.max(.46, Z - ALC * Math.cos(th)), Ly = Math.max(.25, Math.abs(Y - p.gy) - ALC * Math.sin(th) * .92);
  const tL = .1, voo = .17 + Ly / 4.3; let t0 = p.tSai === undefined ? p.tChute - .06 : p.tSai;
  if (p.defende || p.tarde) { t0 = Math.min(t0, p.tC - voo - tL); if (p.tC - t0 - tL > .74) t0 = p.tC - .74 - tL; }
  Object.assign(p, { Y, Z, th, H, Ly, tSai: t0, t1: t0 + tL, t2: p.defende || p.tarde ? p.tC : t0 + tL + voo });
  const vz = H > 1.15 ? .5 : -.2; p.vz = vz; p.tq = (vz + Math.sqrt(vz * vz + 2 * 9.8 * Math.max(0, H - .3))) / 9.8; // tempo do contato até o chão
  return p;
}
function misturar(a, b, k) { // junta dois quadros (tudo é número, então a passagem é sempre suave)
  if (k <= 0) return a; if (k >= 1) return b; const r = {};
  for (const n in b) { const x = a[n], y = b[n]; r[n] = Array.isArray(y) ? v4(x || y, y, k) : typeof y === 'number' ? mix(x === undefined ? y : x, y, k) : k < .5 && x !== undefined ? x : y; }
  return r;
}
function espera(p, t) { // na linha: balança, dá passinhos e às vezes um pulinho com os braços abertos para provocar
  const sd = p.h * 9, w = Math.sin(t * .95 + sd), vel = Math.cos(t * .95 + sd), ciclo = (t + sd * 1.7) % 5.6, pulo = ciclo > 4.7 ? Math.sin(Math.PI * (ciclo - 4.7) / .9) : 0, passo = Math.sin(t * 7.2 + sd), m = Math.abs(vel);
  const pe = (q) => [PE.base[0] + .28 * q * m, PE.base[1] - .45 * q * m, PE.base[2] + .05 * w];
  return { x: p.gx, y: p.gy + .26 * w + .04 * Math.sin(t * 2.3 + sd), h: HIP - .1 + .015 * Math.abs(Math.sin(t * 3.4)) + .2 * Math.max(0, pulo), rol: -vel * .07, inc: .14, tronco: .12, gira: 0, s: 1,
    lp: pe(Math.max(0, passo)), ll: pe(Math.max(0, -passo)), bp: v4(BR.espera, BR.provoca, Math.max(0, pulo)), bl: v4(BR.espera, BR.provoca, Math.max(0, pulo)), ik: 0, nz: .06 + .25 * Math.max(0, pulo), ny: 0 };
}
function pronto(p, t) { // lê o cobrador: para no meio, abaixa e dá o pulinho de ajuste na hora do chute
  const k = t - p.tChute, hop = k > -.22 && k < 0 ? Math.sin(Math.PI * (k + .22) / .22) : 0;
  return { x: p.gx, y: p.gy, h: HIP - .21 + .07 * hop, rol: 0, inc: .24, tronco: .22, gira: 0, s: p.s || 1, lp: PE.pronto, ll: PE.pronto, bp: BR.espera, bl: BR.espera, ik: 0, nz: .12, ny: 0 };
}
function antes(p, t) { const e = espera(p, t); return p.tChute === undefined || !isFinite(p.tChute) ? e : misturar(e, pronto(p, t), suave(p.tChute - .75, p.tChute - .3, t)); }
function levantar(p, L, w, x, y) { // do chão: apoia a mão, ajoelha e fica de pé
  const s = p.s || 1, K = { x, y, h: .66, rol: s * .32, inc: .38, tronco: .3, gira: 0, s, lp: PE.ajoelha, ll: PE.apoio, bp: BR.apoio, bl: BR.baixo, ik: 0, nz: .15, ny: 0 },
    S = { x, y, h: HIP - .04, rol: 0, inc: .06, tronco: .06, gira: 0, s, lp: PE.reta, ll: PE.reta, bp: BR.baixo, bl: BR.baixo, ik: 0, nz: 0, ny: 0 };
  return w < .5 ? misturar(L, K, io(w / .5)) : misturar(K, S, io((w - .5) / .5));
}
function reagir(p, E, r) { // depois de levantar: soco no ar e grito na defesa; mãos na cabeça no gol
  if (r <= 0) return E; const k = suave(0, .35, r), s = E.s;
  if (p.reacao === 'festa') { const q = Math.abs(Math.sin(r * 6.5)), fim = 1 - suave(2.2, 2.8, r); return misturar(E, Object.assign({}, E, { h: HIP - .04 + .2 * q * fim, inc: -.12, tronco: -.15, bp: BR.punho, bl: [.25, .55, 1.45, -.3], lp: [.25 * q, -.5 * q - .1, .14], ll: [.2 * q, -.5 * q - .1, .14], nz: .45, rol: s * .05 }), k); }
  if (p.reacao === 'lamenta') return misturar(E, Object.assign({}, E, { inc: .28, tronco: .25, bp: BR.cabeca, bl: BR.cabeca, nz: -.35, h: HIP - .07, lp: PE.solta, ll: PE.reta }), k);
  return misturar(E, Object.assign({}, E, { bp: [.6, .3, .9, -.6], bl: [.6, .3, .9, -.6], nz: .1 }), k); // alívio: mãos na cintura
}
function chao(p, t, v, x0, y0, H, rol0) { // depois do contato: termina o voo, cai amortecendo, rola, levanta e reage
  const s = p.s, y = y0 + s * .42 * (1 - Math.exp(-3.4 * v)), hh = H + p.vz * v - 4.9 * v * v, x = x0 + p.f * .15 * sai(v / .5);
  const seg = p.segura, braco = seg ? BR.abraca : BR.chao;
  let E;
  if (hh > .3 && v < p.tq) { const k = suave(0, p.tq, v); E = { x, y, h: hh, rol: s * mix(Math.abs(rol0), 1.5, k), inc: .08, tronco: .06, gira: 0, s, lp: v4(PE.estica, PE.solta, k), ll: v4(PE.dobra, PE.dobra, k), bp: v4(BR.cima, braco, seg ? suave(.05, .3, v) : k * .6), bl: v4(BR.cima, braco, seg ? suave(.05, .3, v) : k * .6), ik: seg ? 1 : p.defende ? 1 - suave(0, .12, v) : 0, nz: .1, ny: 0 }; return E; }
  const w = v - p.tq, quica = .055 * Math.exp(-7 * w) * Math.abs(Math.sin(11 * w)), rola = s * .75 * suave(0, .28, w) * (1 - suave(.42, .85, w));
  const L = { x, y, h: .3 + quica, rol: s * 1.5, inc: .05, tronco: .1, gira: rola, s, lp: PE.solta, ll: PE.dobra, bp: braco, bl: braco, ik: seg ? 1 : 0, nz: .15, ny: 0 };
  const tl = .85; if (w < tl) return L; const g = (w - tl) / 1.05; if (g < 1) { const E2 = levantar(p, L, g, x, y); E2.ik = seg ? 1 : 0; if (seg) { E2.bp = BR.abraca; E2.bl = BR.abraca; } return E2; }
  const S = levantar(p, L, 1, x, y); if (seg) { S.bp = BR.abraca; S.bl = BR.abraca; S.ik = 1; } return reagir(p, S, g - 1 - .02);
}
function mergulho(p, t) {
  const s = p.s, B = pronto(p, t);
  if (t < p.t1) { const u = io((t - p.tSai) / (p.t1 - p.tSai)); return Object.assign({}, B, { y: p.gy + s * .1 * u, h: B.h - .1 * u, rol: s * .1 * u, lp: v4(PE.pronto, PE.fundo, u), ll: v4(PE.pronto, PE.dobra, u * .3), bp: v4(BR.espera, BR.frente, u * .4), bl: v4(BR.espera, BR.frente, u * .4) }); }
  if (t < p.t2) { // voo: impulso pela perna do lado, corpo esticado em arco, braços à frente
    const u = (t - p.t1) / (p.t2 - p.t1), arco = .22 * (1 - suave(1.1, 2.1, p.Z)) + .05, h0 = HIP - .31;
    const lp = u < .3 ? v4(PE.fundo, PE.estica, io(u / .3)) : v4(PE.estica, [.2, -.36, .22], io((u - .3) / .7)), ll = v4(PE.dobra, [.55, -.95, .02], io(u));
    return { x: p.gx + p.f * .32 * io(u), y: p.gy + s * (.1 + (p.Ly - .1) * (.25 * u + .75 * sai(u))), h: mix(h0, p.H, io(u)) + arco * Math.sin(Math.PI * u) * (1 - .4 * u), rol: s * p.th * io(Math.min(1, u * 1.12)), inc: mix(.24, .06, u), tronco: mix(.2, .04, u), gira: 0, s,
      lp, ll, bp: v4(BR.frente, BR.cima, suave(0, .6, u)), bl: v4(BR.frente, BR.cima, suave(.05, .65, u)), ik: p.defende ? suave(.45, .95, u) : p.tarde ? .75 * suave(.5, .95, u) : 0, nz: .12, ny: 0 };
  }
  return chao(p, t, t - p.t2, p.gx + p.f * .32, p.gy + s * p.Ly, p.H, p.th);
}
function centro(p, t) { // bola no meio: agacha para encaixar, ou estica para cima, ou dá um passo tardio para o lado
  const B = pronto(p, t); if (t < p.t1) return B; const u = suave(p.t1, p.tC, t), dy = p.Y - p.gy, Z = p.Z;
  let E;
  if (p.defende) {
    if (Z < .85) E = Object.assign({}, B, { h: mix(B.h, .66, u), inc: mix(.24, .5, u), tronco: .35, lp: v4(PE.pronto, PE.agacha, u), ll: v4(PE.pronto, PE.agacha, u), bp: v4(BR.espera, BR.frente, u), bl: v4(BR.espera, BR.frente, u), ik: u, nz: -.2 * u });
    else if (Z > 1.75) { const sb = Math.sin(Math.PI * lim((t - p.t1) / (p.tC - p.t1 + .35), 0, 1)); E = Object.assign({}, B, { h: B.h + (Z - 1.6) * .75 * sb, inc: .05, tronco: 0, lp: v4(PE.pronto, PE.dobra, sb), ll: v4(PE.pronto, PE.reta, sb), bp: v4(BR.espera, BR.cima, u), bl: v4(BR.espera, BR.cima, u), ik: u, nz: .4 * u }); }
    else E = Object.assign({}, B, { h: B.h + .08 * u, inc: .1, bp: v4(BR.espera, BR.frente, u), bl: v4(BR.espera, BR.frente, u), ik: u, nz: 0 });
    E.y = p.gy + lim(dy * .4, -.35, .35) * u; E.rol = lim(dy * .2, -.25, .25) * u;
  } else E = Object.assign({}, B, { y: p.gy + lim(dy, -1, 1) * .45 * u, rol: Math.sign(dy || 1) * .4 * u, s: Math.sign(dy || 1), bp: v4(BR.espera, BR.cima, u), bl: v4(BR.espera, BR.frente, u), lp: v4(PE.pronto, PE.estica, u), ik: 0 });
  const v = t - p.tC; if (v < .45) return E;
  const S = { x: p.gx, y: E.y, h: HIP - .04, rol: 0, inc: .06, tronco: .06, gira: 0, s: E.s, lp: PE.reta, ll: PE.reta, bp: p.defende ? BR.abraca : BR.baixo, bl: p.defende ? BR.abraca : BR.baixo, ik: p.defende ? 1 : 0, nz: 0, ny: 0 };
  const k = suave(.45, 1.1, v); return k < 1 ? misturar(E, S, k) : reagir(p, S, v - 1.2);
}
function quadro(p, t) { // a pose do goleiro no tempo t, com a bola que ele segura (quando segura)
  const E = p.modo === 'mergulho' && t >= p.tSai ? mergulho(p, t) : p.modo === 'centro' && t >= p.t1 ? centro(p, t) : antes(p, t);
  E.mao = maos(E, p.f); if (p.segura || p.modo === 'centro' && p.defende) { const v = t - p.tC, c = peito(E, p.f); const A = p.alvo || E.mao; E.bola = v <= 0 ? null : misturar({ x: p.gx, y: A.y, z: A.z }, c, suave(0, p.modo === 'centro' ? .35 : .55, v)); } // a bola sai de onde a luva pegou e vem para o peito
  return E;
}
function maos(E, f) { const a = E.rol, k = E.ik > .5 || Math.abs(a) > .4 ? 1 : .55; return { x: E.x + (f || -1) * .3, y: E.y + Math.sin(a) * ALC * k, z: Math.max(.11, E.h + Math.cos(a) * ALC * k) }; } // onde as luvas estão, mais ou menos
function peito(E, f) { const a = E.rol; return { x: E.x + (f || -1) * .32, y: E.y + Math.sin(a) * .5, z: Math.max(.16, E.h + Math.cos(a) * .5) }; }

// ---------- leva o quadro ao boneco do leitor 3D (pose 'gkPen' em Leitor3D.prototype.POSES) ----------
function aplicar(ctx) {
  const { braco, perna, c, R, N, a, b } = ctx, G = a.gk, e = G && G.est; if (!e) return;
  const cd = Math.cos(a.dir) < 0 ? -1 : 1, esc = b.raiz.scale.y || 1.4, s = e.s || 1, perto = s * cd < 0 ? 0 : 1;
  b.raiz.position.set(e.x - 52.5, 0, e.y - 34);
  const th = e.rol * cd, ps = (e.gira || 0) * cd, ph = -(e.inc || 0); c.rotation.set(th, ps, ph);
  const x1 = -QUADRIL * Math.sin(ph), y1 = QUADRIL * Math.cos(ph), x2 = x1 * Math.cos(ps), z2 = -x1 * Math.sin(ps), y3 = y1 * Math.cos(th) - z2 * Math.sin(th), z3 = y1 * Math.sin(th) + z2 * Math.cos(th);
  c.position.set(-x2, e.h / esc - y3, -z3); // o giro é em volta do quadril, não dos pés
  R.rotation.set(0, 0, -(e.tronco || 0)); N.rotation.set(0, e.ny || 0, e.nz || 0);
  for (const i of [0, 1]) { const out = i ? -1 : 1, L = i === perto ? e.lp : e.ll, Bq = i === perto ? e.bp : e.bl; perna(i, L[0], L[1], out * L[2], L[3]); braco(i, out * Bq[0], Bq[1], Bq[2], out * (Bq[3] === undefined ? -.3 : Bq[3])); }
  const bola = G.bola; if (e.ik > .01 && bola && G.L && G.L.maos) G.L.maos(b, bola, braco, Math.min(1, e.ik), .11); // as luvas encontram a bola de verdade
}
function instalar(leitor) { // registra a pose e deixa o goleiro sem atraso (a curva já é suave por si)
  const L3 = WF.Leitor3D && WF.Leitor3D.prototype; if (L3 && L3.POSES && !L3.POSES.gkPen) L3.POSES.gkPen = aplicar;
  if (leitor && !leitor.gkSuave && leitor.suavizar) { const orig = leitor.suavizar; leitor.gkSuave = true; leitor.suavizar = function (b, a) { if (!(a.gk && a.acao === 'gkPen')) return orig.call(this, b, a); const d = this.dtp; this.dtp = 0; try { return orig.call(this, b, a); } finally { this.dtp = d; } }; }
}
function ligar(a, p, leitor, bola) { instalar(leitor); a.acao = 'gkPen'; a.ta = 0; a.salto = null; a.gk = { p, L: leitor, bola, est: null }; return a; }
function passo(a, t) { const G = a.gk; if (!G) return null; const e = G.est = quadro(G.p, t); a.x = e.x; a.y = e.y; a.vel = 0; a.dir = G.p.gx > 52.5 ? Math.PI : 0; return e; }
const GoleiroAnim = { HIP, ALC, plano, quadro, misturar, maos, aplicar, instalar, ligar, passo };
WF.GoleiroAnim = GoleiroAnim;
if (typeof module !== 'undefined' && module.exports) module.exports = GoleiroAnim;
})(typeof window !== 'undefined' ? window : globalThis);
