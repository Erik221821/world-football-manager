/* TRÂNSITO E ACIDENTES DO MUNDO ABERTO (sem tela, roda no node).
   Trânsito: cada carro segue o da frente na faixa e só entra no cruzamento quando é a vez da rua dele; ninguém atravessa ninguém.
   Batida: caixas giradas (o tamanho real do veículo), empurrão pelo peso, e o que o acidente custa para a sua carreira.
   Medidas do mundo aberto: 1,34 unidade = 1 metro; km/h = velocidade * 3,6 / 1,34. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, MA = WF.MundoAberto, lim = (v, a, b) => Math.min(b, Math.max(a, v)), KMH = 3.6 / 1.34;
// meio comprimento, meia largura e peso de cada veículo (os mesmos das formas de js/veiculos3d.js)
const DIM = { taxi: [3.15, 1.22, 1.15], van: [3.5, 1.35, 1.9], ambulancia: [3.6, 1.38, 2], kombi: [2.95, 1.2, 1.5], caminhao: [5, 1.5, 5], lixo: [4.9, 1.52, 6], bombeiro: [5.1, 1.55, 6], buggy: [2.2, 1.2, .8], quadriciclo: [1.35, .78, .5], bicicleta: [1.25, .35, .15], kart: [1.3, .85, .35], trator: [2.5, 1.4, 3], golfe: [1.8, .95, .6], barco: [4.3, 1.4, 1.5], jetski: [1.9, .65, .5], helicoptero: [3.2, 1.6, 2], aviao: [4.4, 1.4, 1.6], paraquedas: [.6, .6, .1],
  popular: [2.7, 1.18, 1], sedan: [3.15, 1.22, 1.15], eletrico: [3.15, 1.22, 1.3], suv: [3.1, 1.29, 1.5], esportivo: [3, 1.3, 1.1], hiper: [3.15, 1.38, 1.1], conversivel: [2.95, 1.24, 1], classico: [2.9, 1.15, 1.1], picape: [3.45, 1.28, 1.6], viatura: [3.15, 1.24, 1.4], onibus: [6.05, 1.55, 6], blindado: [3.7, 1.5, 4.5] }, MOTO = [1.5, .45, .3];
const dim = v => DIM[v.tipo] || (v.moto ? MOTO : DIM.popular);

// ---------- duas caixas giradas se tocam? devolve { nx, nz, prof } (direção de b para a) ou null ----------
function toca(a, b) {
  const A = dim(a), B = dim(b), dx = a.x - b.x, dz = a.z - b.z, alc = A[0] + A[1] + B[0] + B[1]; if (dx * dx + dz * dz > alc * alc) return null;
  const ca = Math.cos(a.h), sa = Math.sin(a.h), cb = Math.cos(b.h), sb = Math.sin(b.h); let prof = 1e9, nx = 0, nz = 0;
  for (const [x, z] of [[ca, sa], [-sa, ca], [cb, sb], [-sb, cb]]) {
    const ra = A[0] * Math.abs(ca * x + sa * z) + A[1] * Math.abs(-sa * x + ca * z), rb = B[0] * Math.abs(cb * x + sb * z) + B[1] * Math.abs(-sb * x + cb * z), d = dx * x + dz * z, p = ra + rb - Math.abs(d);
    if (p <= 0) return null; if (p < prof) { prof = p; const s = d < 0 ? -1 : 1; nx = x * s; nz = z * s; }
  }
  return { nx, nz, prof };
}
/* a batida do seu veículo (v) com outro (n; fixo = parado no lugar, não se mexe). Muda v e n e devolve a força em km/h */
function chocar(v, n, t, fixo) {
  const mv = dim(v)[2], mn = fixo ? 1e6 : dim(n)[2], q = mn / (mv + mn), o = n.off || (n.off = { x: 0, z: 0, h: 0, vx: 0, vz: 0, w: 0 });
  v.x += t.nx * t.prof * (fixo ? 1 : q); v.z += t.nz * t.prof * (fixo ? 1 : q); if (!fixo) { o.x -= t.nx * t.prof * (1 - q); o.z -= t.nz * t.prof * (1 - q); n.x -= t.nx * t.prof * (1 - q); n.z -= t.nz * t.prof * (1 - q); }
  const cx = Math.cos(v.h), cz = Math.sin(v.h), vx = cx * v.vel + (v.dx || 0), vz = cz * v.vel + (v.dz || 0), ox = fixo ? 0 : Math.cos(n.h) * (n.vel || 0) + o.vx, oz = fixo ? 0 : Math.sin(n.h) * (n.vel || 0) + o.vz, vn = (vx - ox) * t.nx + (vz - oz) * t.nz; if (vn >= 0) return 0;
  const j = -1.25 * vn / (1 / mv + 1 / mn), px = vx + j / mv * t.nx, pz = vz + j / mv * t.nz; v.vel = px * cx + pz * cz; const lat = -px * cz + pz * cx; v.dx = -cz * lat; v.dz = cx * lat; // o que sobra de lado vira derrapagem
  const lado = Math.sign((n.x - v.x) * -cz + (n.z - v.z) * cx) || 1, f = Math.min(1, -vn / 26); v.rod = (v.rod || 0) - lado * f * 2.4 * (1 - Math.abs(cx * t.nx + cz * t.nz) * .6);
  if (!fixo && -vn > 2) { o.vx = ox - j / mn * t.nx; o.vz = oz - j / mn * t.nz; const l2 = Math.sign((v.x - n.x) * -Math.sin(n.h) + (v.z - n.z) * Math.cos(n.h)) || 1; o.w = lim(o.w - l2 * f * 2.6 / mn, -3, 3); n.vel = 0; n.bat = Math.max(n.bat || 0, 4 + f * 7); }
  return -vn * KMH;
}

// ---------- o que o acidente custa ----------
const NIVEIS = ['toque', 'leve', 'media', 'grave'];
function nivel(kmh, moto) { const f = kmh * (moto ? 1.35 : 1); return f < 16 ? 0 : f < 45 ? 1 : f < 85 ? 2 : 3; }
/* d = { kmh, moto, muro }. r = sorteio (0 a 1). fama = a sua fama. Devolve o que muda; k = dinheiro em relação à base da loja */
function custo(d, r, fama) {
  const n = nivel(d.kmh, d.moto), m = d.moto ? 1.3 : 1, s = lim(d.kmh / 120, 0, 1.3); if (!n) return { nivel: 0, dano: 0 };
  if (n === 1) return { nivel: 1, dano: Math.round(3 + s * 14), cond: 0, lesao: 0, conf: 0, torcida: 0, img: 0, k: d.muro ? 0 : .003 + s * .01, horas: 0, noticia: 0 };
  if (n === 2) return { nivel: 2, dano: Math.round(14 + s * 18), cond: Math.round(10 * m), lesao: r() < .14 * m ? 1 : 0, conf: -1.5, torcida: -1, img: -1, k: d.muro ? 0 : .02 + s * .03, horas: 1, noticia: fama >= 20 ? 1 : 0 };
  return { nivel: 3, dano: Math.round(35 + s * 22), cond: Math.round(28 * m), lesao: 1 + (r() < .45 * m ? 1 : 0) + (r() < .2 * m ? 1 : 0), conf: -4, torcida: -3, img: -3, k: d.muro ? .01 : .06 + s * .06, horas: 5, noticia: 1 };
}
/* assumir = para, ajuda e paga; fugir = vai embora sem pagar e pode ser reconhecido */
function resolver(c, acao, r, fama) {
  if (acao !== 'fugir') return { ...c, conf: c.conf + (c.nivel > 1 ? .5 : 0), img: c.img + 1, pego: 0 }; const pego = r() < .35 + fama / 160;
  return pego ? { ...c, k: c.k * 2.2, conf: c.conf - 4, torcida: c.torcida - 4, img: c.img - 6, noticia: 1, pego: 1 } : { ...c, k: 0, pego: 0 };
}

// ---------- o trânsito ----------
/* CD = a cidade; rT = sorteio; foco = onde você está { x, z }; npcs = a lista de veículos (quem cria é a tela).
   n.a, n.b = esquinas; n.s = quanto andou; n.curva = virando; n.prox = para onde vai depois; n.cz = cruzamento que está usando */
function criar(CD, rT, foco, npcs) {
  const NN = CD.N, L = CD.CELL, FX = 2.3, R0 = 7.5, rc = i => MA.rc(i), sgn = Math.sign, BEIRA = 12, PARA = 5.2;
  const ponto = (a, b, d0) => { const dx = sgn(b[0] - a[0]), dz = sgn(b[1] - a[1]); return [rc(a[0]) + dx * d0 - dz * FX, rc(a[1]) + dz * d0 + dx * FX, dx, dz]; }; // na faixa da direita, d0 depois da esquina a
  const escolhe = v => { const [i, j] = v.b, di = i - v.a[0], dj = j - v.a[1], ok = ([p, q]) => i + p >= 0 && i + p <= NN && j + q >= 0 && j + q <= NN, reto = [di, dj], ops = [[dj, -di], [-dj, di]].filter(ok), e = ok(reto) && (v.onibus || rT() < .55 || !ops.length) ? reto : ops[Math.floor(rT() * ops.length)]; return [i + e[0], j + e[1]]; };
  const bez = (p, u) => { const k = 1 - u; return [k * k * p[0][0] + 2 * k * u * p[1][0] + u * u * p[2][0], k * k * p[0][1] + 2 * k * u * p[1][1] + u * u * p[2][1]]; };
  const RV = CD.rodovia, FR = 3.5, VOLTA = Math.PI * FR, LR = RV.len - 2 * BEIRA, TOT = 2 * (LR + VOLTA), PISTAS = [{ RV, LR, TOT }].concat((CD.estradas || []).map(e => { const l = 454 - 2 * BEIRA; return { RV: e, LR: l, TOT: 2 * (l + VOLTA) }; })); // rodo 1 = a via expressa; 2 e 3 = as estradas, que fazem o retorno dentro do túnel. A via: vai, faz o retorno antes da rua da cidade e volta
  const andarRodo = (n, d) => { const { RV, LR, TOT } = PISTAS[n.rodo - 1] || PISTAS[0], s = n.s = (n.s + d + TOT) % TOT; let p; if (s < LR || s >= LR + VOLTA && s < 2 * LR + VOLTA) { const ida = s < LR; p = MA.noRodo(RV, BEIRA + (ida ? s : 2 * LR + VOLTA - s)); n.lh = p[2] + (ida ? 0 : Math.PI); n.lx = p[0] - Math.sin(n.lh) * FR; n.lz = p[1] + Math.cos(n.lh) * FR; n.volta = 0; return; }
    const fim = s < 2 * LR; p = MA.noRodo(RV, fim ? BEIRA + LR : BEIRA); const h = p[2] + (fim ? 0 : Math.PI), f = (s - (fim ? LR : 2 * LR + VOLTA)) / FR; n.lx = p[0] - Math.sin(h) * FR * Math.cos(f) + Math.cos(h) * FR * Math.sin(f); n.lz = p[1] + Math.cos(h) * FR * Math.cos(f) + Math.sin(h) * FR * Math.sin(f); n.lh = h - f; n.volta = 1; };
  const vira = n => { const di = n.b[0] - n.a[0], dj = n.b[1] - n.a[1]; return !(n.prox[0] - n.b[0] === di && n.prox[1] - n.b[1] === dj); };
  const fazCurva = n => { const p0 = ponto(n.a, n.b, L - R0), p2 = ponto(n.b, n.prox, R0), B = ponto(n.b, n.prox, 0), p1 = p0[2] ? [B[0], p0[1]] : [p0[0], B[1]]; return { p: [p0, p1, p2], len: (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) * .9 }; };
  const chega = n => { n.a = n.b; n.b = n.prox; n.prox = null; n.cv = null; };
  const andarRua = (n, d) => { for (let g = 0; g < 4; g++) {
    if (n.u !== undefined && n.u !== null) { const cv = n.cv; n.u += d / cv.len; if (n.u < 1) { const p = bez(cv.p, n.u), q = bez(cv.p, Math.min(1, n.u + .02)); n.lx = p[0]; n.lz = p[1]; n.lh = Math.atan2(q[1] - p[1], q[0] - p[0]); return; } d = (n.u - 1) * cv.len; n.u = null; chega(n); n.s = R0; continue; }
    if (n.prox && n.cz && n.s + d >= L - R0 && vira(n)) { d -= L - R0 - n.s; n.cv = n.cv || fazCurva(n); n.u = 0; d = Math.max(0, d); continue; }
    n.s += d; d = 0; if (n.s >= L && n.prox) { n.s -= L; chega(n); } const p = ponto(n.a, n.b, n.s); n.lx = p[0]; n.lz = p[1]; n.lh = Math.atan2(p[3], p[2]); return; } };
  const poe = n => { const o = n.off; if (o) { n.x = n.lx + o.x; n.z = n.lz + o.z; n.h = n.lh + o.h; } else { n.x = n.lx; n.z = n.lz; n.h = n.lh; } if (n.desv) { n.x -= Math.sin(n.lh) * n.desv; n.z += Math.cos(n.lh) * n.desv; } }; // desv: encosta para a viatura passar
  const andar = (n, d) => { if (n.rodo) andarRodo(n, d); else if (n.a) andarRua(n, d); else return; poe(n); };

  // cruzamentos: uma rua por vez; quem espera há mais tempo passa primeiro
  const cruz = new Map(); let agora = 0; const larga = n => { if (n.cz) { n.cz.n--; n.cz.vai = n.cz.vai.filter(o => o !== n); n.cz = null; } };
  const lado = (a, b) => b[0] > a[0] ? 0 : b[0] < a[0] ? 1 : b[1] > a[1] ? 2 : 3, chave = (a, b) => (a[0] * 32 + a[1]) * 4 + lado(a, b), faixas = new Map(), naFaixa = k => faixas.get(k) || [];
  const pega = (i, j) => { const k = i * 32 + j; let c = cruz.get(k); if (!c) cruz.set(k, c = { n: 0, de: -1, t0: 0, vai: [], esp: [0, 0, 0, 0], ult: [-9, -9, -9, -9], sirene: 0 }); return c; }, esquina = (x, z) => { const i = Math.round((x - rc(0)) / L), j = Math.round((z - rc(0)) / L); return i < 0 || j < 0 || i > NN || j > NN || Math.hypot(x - rc(i), z - rc(j)) > 24 ? null : pega(i, j); };
  const pede = (n, eu) => { const [i, j] = n.b, c = pega(i, j); if (c.sirene) return false; const de = lado(n.a, n.b), hl = dim(n)[0];
    if (eu.carro && Math.hypot(eu.x - rc(i), eu.z - rc(j)) < 10 && (n.espEu = (n.espEu || 0) + 1) < 240) return false; // você está no meio do cruzamento
    let livre = 1e9, viva = 0; for (const o of naFaixa(chave(n.b, n.prox))) { const p = o.p1 - dim(o)[0]; if (p < livre) { livre = p; viva = o.vel; } } for (const o of c.vai) if (o.prox && o.prox[0] === n.prox[0] && o.prox[1] === n.prox[1]) livre -= 2 * dim(o)[0] + 2.4; if (livre < R0 + 2 * hl + 1.5 && viva < 4) return false; // só entra se couber do outro lado
    if (agora - c.ult[de] > .5) c.esp[de] = agora; c.ult[de] = agora; let outro = false; for (let q = 0; q < 4; q++) if (q !== de && agora - c.ult[q] < .5) { outro = true; if (!c.n && c.esp[q] < c.esp[de]) return false; }
    if (c.n && (c.de !== de || outro && agora - c.t0 > 5)) return false; if (!c.n) { c.t0 = agora; c.de = de; } c.n++; c.vai.push(n); c.ult[de] = -9; n.cz = c; n.espEu = 0; return true; };
  const freia = g => g <= 0 ? 0 : Math.sqrt(15 * g);

  function sortear(v, de, ate) { // põe o carro numa rua entre "de" e "ate" de você, longe dos outros
    for (let k = 0; k < 14; k++) { const a = [rT.int(NN + 1), rT.int(NN + 1)], op = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([p, q]) => a[0] + p >= 0 && a[0] + p <= NN && a[1] + q >= 0 && a[1] + q <= NN), e = op[rT.int(op.length)], b = [a[0] + e[0], a[1] + e[1]], sp = 14 + rT() * (L - 34 - (v.onibus ? 6 : 0)), p = ponto(a, b, sp), d = Math.hypot(p[0] - foco.x, p[1] - foco.z);
      if (d < de || d > ate || npcs.some(o => o !== v && Math.hypot(o.x - p[0], o.z - p[1]) < 11)) continue; larga(v); Object.assign(v, { a, b, s: sp, u: null, cv: null, prox: null, off: null, bat: 0 }); andar(v, 0); v.hA = v.h; return true; } return false; }

  /* um passo. eu = { x, z, h, vel, carro } (carro = o seu veículo ou null). q = número do quadro */
  const rodos = PISTAS.map(() => []); let nCar = -1;
  function passo(dt, eu, q) {
    agora += dt; if (nCar !== npcs.length) { nCar = npcs.length; for (const l of rodos) l.length = 0; for (const n of npcs) if (n.rodo) (rodos[n.rodo - 1] || rodos[0]).push(n); } for (const l of faixas.values()) l.length = 0;
    for (const n of npcs) if (!n.rodo && n.a && !n.solta) { n.p1 = n.u !== null && n.u !== undefined ? L - R0 + n.u * n.cv.len : n.s; const k = chave(n.a, n.b); let l = faixas.get(k); if (!l) faixas.set(k, l = []); l.push(n); }
    for (const l of rodos) l.sort((a, b) => a.s - b.s); const batidos = npcs.filter(n => n.solta || n.off && Math.abs(n.off.x) + Math.abs(n.off.z) > .8);
    const me = eu.carro ? dim(eu.carro) : [.5, .5], ex = Math.cos(eu.h) * (me[0] - me[1]), ez = Math.sin(eu.h) * (me[0] - me[1]);
    for (const n of npcs) { if (n.solta) continue; // viatura perseguindo: quem dirige é js/mundo-vivo3d.js
      const dEu = Math.hypot(n.x - eu.x, n.z - eu.z), hl = dim(n)[0], hw = dim(n)[1]; if (!n.rodo && (dEu > 345 || !n.a) && (q + n.id) % 12 === 0) sortear(n, 215, 330); if (!n.rodo && !n.a) continue;
      if (n.off) { const o = n.off; n.bat -= dt; o.x += o.vx * dt; o.z += o.vz * dt; o.h += o.w * dt; const at = Math.exp(-3.2 * dt); o.vx *= at; o.vz *= at; o.w *= at; const m = MA.bate(CD, n.lx + o.x, n.lz + o.z, hw); if (m) { o.x += m.x; o.z += m.z; o.vx = o.vz = 0; } n.vel = 0;
        if (n.bat <= 0) { const v = Math.exp(-2.2 * dt); o.x *= v; o.z *= v; o.h = Math.atan2(Math.sin(o.h), Math.cos(o.h)) * v; if (Math.abs(o.x) + Math.abs(o.z) + Math.abs(o.h) < .06) n.off = null; } poe(n); continue; } // bateu: roda, para, e depois volta para a faixa
      let alvo = n.u !== null && n.u !== undefined ? Math.min(n.alvoV, 8.5) : n.volta ? 6 : n.alvoV, vao = 1e9; const siga = (d, o) => { const g = d - hl - dim(o)[0] - (n.moto || o.moto ? 1.1 : 1.7); if (g < vao) vao = g; };
      if (n.rodo) { const { LR, TOT } = PISTAS[n.rodo - 1] || PISTAS[0], fila = rodos[n.rodo - 1] || rodos[0], i = fila.indexOf(n), o = fila[(i + 1) % fila.length]; if (n.rodo > 1 && Math.abs(BEIRA + (n.s < LR ? n.s : 2 * LR + VOLTA - n.s) - 338) < 18) alvo = Math.min(alvo, 5.5); /* devagar no pedágio */ if (o !== n) siga((o.s - n.s + TOT) % TOT || TOT, o); if (!n.volta) { const s = n.s < LR ? LR - n.s : 2 * LR + VOLTA - n.s; if (s < 40) alvo = Math.min(alvo, Math.sqrt(36 + 12 * s)); } }
      else {
        for (const o of naFaixa(chave(n.a, n.b))) if (o !== n && (o.p1 > n.p1 || o.p1 === n.p1 && o.id > n.id)) siga(o.p1 - n.p1, o);
        if (n.cz && n.s > R0 + hl && !n.prox) larga(n);
        if (!n.prox && !n.cz && n.s > L - 38) n.prox = escolhe(n);
        if (n.prox) { const cur = vira(n); if (!n.cz) { const ate = L - R0 - PARA - hl - n.s; if (ate < 15 && !pede(n, eu)) { alvo = Math.min(alvo, freia(ate)); if (ate < vao) vao = ate; } } if (cur && n.u !== 0 && !n.u) { const f = L - R0 - n.s; alvo = Math.min(alvo, Math.sqrt(64 + 14 * Math.max(0, f))); }
          if (n.cz) { if (cur && !n.cv) n.cv = fazCurva(n); const falta = cur ? L - R0 + n.cv.len - n.p1 - R0 : L - n.p1; for (const o of naFaixa(chave(n.b, n.prox))) if (o !== n) siga(falta + o.p1, o); } }
      }
      if (n.onibus && !n.u && n.u !== 0) { const PT = 34, kp = chave(n.a, n.b); if (n.ptK !== kp) { n.ptK = kp; n.ptT = (n.a[0] * 7 + n.a[1] * 3 + n.b[0] + n.b[1] * 5) % 3 ? 0 : 5.5; } const g = PT - n.s; if (n.ptT > 0 && g > -1) { alvo = Math.min(alvo, freia(Math.max(0, g))); if (g < vao) vao = Math.max(0, g); if (g < 1.2 && n.vel < .4) { n.ptT -= dt; n.noPonto = 1; } else n.noPonto = 0; } else n.noPonto = 0; } // para no ponto, abre as portas e segue
      const fx = Math.cos(n.h), fz = Math.sin(n.h), alc = 9 + hl + n.vel * 1.5, olhar = (px, pz, raio) => { const ox = px - n.x, oz = pz - n.z, ad = ox * fx + oz * fz; if (ad <= 0 || ad > alc || Math.abs(-ox * fz + oz * fx) > hw + raio + .45) return false; const g = ad - hl - raio - 1.2; if (g < vao) vao = g; return true; };
      if (dEu < 60) { let ve = olhar(eu.x, eu.z, me[1]); if (eu.carro) ve = olhar(eu.x + ex, eu.z + ez, me[1]) | olhar(eu.x - ex, eu.z - ez, me[1]) | ve; if (ve && n.vel < .5) n.presoEu = (n.presoEu || 0) + dt; else n.presoEu = 0; }
      for (const b of batidos) if (b !== n && Math.abs(b.x - n.x) < 40 && Math.abs(b.z - n.z) < 40) { const B = dim(b), c = Math.cos(b.h) * (B[0] - B[1]), s = Math.sin(b.h) * (B[0] - B[1]); olhar(b.x + c, b.z + s, B[1]); olhar(b.x - c, b.z - s, B[1]); }
      const ds = n.abre ? n.onibus ? 1.9 : 2.3 : 0; if (n.desv || ds) { n.desv = (n.desv || 0) + lim(ds - (n.desv || 0), -1.4 * dt, 1.8 * dt); if (Math.abs(n.desv) < .01 && !ds) n.desv = 0; } if (n.abre) alvo = Math.min(alvo, 5);
      alvo = Math.min(alvo, freia(vao)); n.vel += lim(alvo - n.vel, -24 * dt, 5 * dt); if (n.vel < .02) n.vel = 0; const d = Math.min(n.vel * dt, Math.max(0, vao)); if (d > 0) andar(n, d); else poe(n);
    }
  }
  return { andar, sortear, passo, larga, esquina, TOT, PISTAS, cruz };
}
WF.Transito = { DIM, dim, toca, chocar, NIVEIS, nivel, custo, resolver, criar, KMH };
if (typeof module !== 'undefined' && module.exports) module.exports = WF.Transito;
})(typeof window !== 'undefined' ? window : globalThis);
