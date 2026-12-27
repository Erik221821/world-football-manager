/* FÍSICA DO MUNDO ABERTO (sem tela, roda no node): objetos que caem, rolam e são derrubados, bolas que quicam, água onde se entra e a perseguição da polícia.
   Corpos rígidos simples: caixa (8 cantos batendo no chão, com atrito) ou bola. Quem está parado "dorme" e não gasta nada.
   Medidas do mundo aberto: 1,34 unidade = 1 metro. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, MA = WF.MundoAberto, lim = (v, a, b) => Math.min(b, Math.max(a, v)), G = 13;
// meias medidas [x, y, z], massa, quique e atrito
const TIPOS = {
  cone: { h: [.27, .45, .27], m: 2, q: .25, at: .7 }, lixeira: { h: [.4, .6, .4], m: 14, q: .15, at: .6 }, caixa: { h: [.42, .4, .42], m: 6, q: .2, at: .7 }, placa: { h: [.42, 1.45, .07], m: 16, q: .15, at: .6 }, banco: { h: [1.2, .55, .36], m: 40, q: .08, at: .8 }, mesa: { h: [.62, .5, .62], m: 9, q: .15, at: .7 }, cadeira: { h: [.3, .52, .3], m: 4, q: .2, at: .7 }, hidrante: { h: [.24, .52, .24], m: 30, q: .1, at: .8 },
  parachoque: { h: [.15, .15, 1], m: 7, q: .22, at: .6 }, calota: { h: [.05, .27, .27], m: 1.5, q: .35, at: .45 }, retrovisor: { h: [.12, .12, .17], m: 1, q: .3, at: .6 },
  bola: { r: .25, m: .6, q: .62, at: .25 }, praia: { r: .42, m: .25, q: .72, at: .3, ar: .9 }
};
function corpo(tipo, x, z, a, y) { const T = TIPOS[tipo] || TIPOS.caixa, hy = T.r || T.h[1], s = Math.sin((a || 0) / 2), c = Math.cos((a || 0) / 2); return { tipo, T, x, y: (y || 0) + hy, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q: [0, s, 0, c], q0: [0, s, 0, c], x0: x, z0: z, y0: (y || 0) + hy, dorme: 1, t: 0, r: T.r || Math.hypot(T.h[0], T.h[2]), alt: T.r || T.h[1], mudou: 0 }; }
const gira = (q, x, y, z) => { const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); return [x + w * tx + b * tz - c * ty, y + w * ty + c * tx - a * tz, z + w * tz + a * ty - b * tx]; };
function bateChao(b, px, py, pz, chao) { // um ponto de contato: empurra para cima e segura com atrito
  const T = b.T, fundo = chao - (b.y + py); if (fundo <= 0) return 0; const I = T.m * (T.r ? .4 * T.r * T.r : (T.h[0] * T.h[0] + T.h[1] * T.h[1] + T.h[2] * T.h[2]) * .45), ux = b.vx + b.wy * pz - b.wz * py, uy = b.vy + b.wz * px - b.wx * pz, uz = b.vz + b.wx * py - b.wy * px; b.y += fundo * .45;
  const en = () => T.m * (b.vx * b.vx + b.vy * b.vy + b.vz * b.vz) + I * (b.wx * b.wx + b.wy * b.wy + b.wz * b.wz), e0 = en(); if (uy < 0) { const k = 1 / T.m + (px * px + pz * pz) / I, j = -(1 + (uy < -1.2 ? T.q : 0)) * uy / k; b.vy += j / T.m; b.wx += -pz * j / I; b.wz += px * j / I; const u = Math.hypot(ux, uz); if (u > 1e-4) { const kt = 1 / T.m + (py * py + px * px * .5 + pz * pz * .5) / I, jt = Math.min(T.at * j, u / kt), fx = -ux / u * jt, fz = -uz / u * jt; b.vx += fx / T.m; b.vz += fz / T.m; b.wx += py * fz / I; b.wy += (pz * fx - px * fz) / I; b.wz += -py * fx / I; } const e1 = en(); if (e1 > e0) { const s = Math.sqrt(e0 / e1); b.vx *= s; b.vy *= s; b.vz *= s; b.wx *= s; b.wy *= s; b.wz *= s; } /* batida nunca cria energia */ } return 1; }
function passo(b, dt, CD) { // um corpo por dt segundos
  if (b.dorme) return; const T = b.T, n = dt > .02 ? 3 : 2, h = dt / n, chao = MA && CD ? MA.alturaMorro(CD, b.x, b.z) : 0, A = CD ? agua(CD, b.x, b.z) : null; b.mudou = 1; let toca = 0;
  for (let k = 0; k < n; k++) { b.vy -= G * (T.ar || 1) * h; let ch = chao; if (A) { const f = lim((A.nivel - (b.y - b.alt)) / (2 * b.alt), 0, 1); if (f > 0) { const boia = T.r ? 3 : T.m < 12 ? 1.6 : .7; b.vy += G * f * boia * h; const d = Math.exp(-2.6 * f * h); b.vx *= d; b.vy *= d; b.vz *= d; b.wx *= d; b.wz *= d; } ch = A.nivel - A.prof; }
    b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; const [a, c, d, w] = b.q, q = [a + .5 * h * (b.wx * w + b.wy * d - b.wz * c), c + .5 * h * (b.wy * w + b.wz * a - b.wx * d), d + .5 * h * (b.wz * w + b.wx * c - b.wy * a), w - .5 * h * (b.wx * a + b.wy * c + b.wz * d)], m = 1 / Math.hypot(q[0], q[1], q[2], q[3]); b.q = q.map(v => v * m);
    if (T.r) toca |= bateChao(b, 0, -T.r, 0, ch); else for (let i = 0; i < 8; i++) { const p = gira(b.q, i & 1 ? T.h[0] : -T.h[0], i & 2 ? T.h[1] : -T.h[1], i & 4 ? T.h[2] : -T.h[2]); toca |= bateChao(b, p[0], p[1], p[2], ch); }
  }
  if (b.vy > 8.5) b.vy = 8.5; const ar = Math.exp(-(T.r ? toca ? .55 : .12 : toca ? 1.6 : .15) * dt); b.vx *= ar; b.vz *= ar; b.wx *= ar; b.wy *= ar; b.wz *= ar; const vw = Math.hypot(b.wx, b.wy, b.wz); if (vw > 24) { const k = 24 / vw; b.wx *= k; b.wy *= k; b.wz *= k; }
  if (CD && MA && b.y - b.alt < 2.5) { const p = MA.bate(CD, b.x, b.z, Math.min(.4, b.r)); if (p) { const m = Math.hypot(p.x, p.z) || 1, nx = p.x / m, nz = p.z / m, v = b.vx * nx + b.vz * nz; b.x += p.x; b.z += p.z; if (v < 0) { b.vx -= (1.4) * v * nx; b.vz -= (1.4) * v * nz; } } }
  if (Math.hypot(b.vx, b.vy, b.vz) < .28 && Math.hypot(b.wx, b.wy, b.wz) < .4 && (toca || A)) { if ((b.t += dt) > .5 && !(A && T.r)) { b.dorme = 1; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; } } else b.t = 0;
}
/* um veículo (caixa de meio comprimento L e meia largura W, na direção h, com velocidade vel) passa por cima do objeto? devolve a força do tranco */
function atropela(b, v, L, W) {
  const dx = b.x - v.x, dz = b.z - v.z, al = L + W + b.r; if (dx > al || dx < -al || dz > al || dz < -al || b.y - b.alt > (v.y || 0) + 1.7 || (v.y || 0) > b.y + b.alt + .2) return 0; const c = Math.cos(v.h), s = Math.sin(v.h), lx = dx * c + dz * s, lz = -dx * s + dz * c, px = L + b.r * .8 - Math.abs(lx), pz = W + b.r * .8 - Math.abs(lz); if (px <= 0 || pz <= 0) return 0;
  const vx = c * v.vel + (v.dx || 0), vz = s * v.vel + (v.dz || 0); let nx, nz; if (px < pz || Math.abs(lx) > L * .8) { nx = c * Math.sign(lx || 1); nz = s * Math.sign(lx || 1); b.x += nx * px; b.z += nz * px; } else { nx = -s * Math.sign(lz || 1); nz = c * Math.sign(lz || 1); b.x += nx * pz; b.z += nz * pz; }
  const vn = (vx - b.vx) * nx + (vz - b.vz) * nz; if (vn <= .1) return 0; const lev = lim(1.25 - b.T.m / 120, .8, 1.25); b.vx += nx * vn * lev + vx * .12; b.vz += nz * vn * lev + vz * .12; b.vy = Math.max(b.vy, Math.min(9, 1 + vn * (b.T.r ? .3 : .22))); const g = vn * .55 / Math.max(.5, b.alt, b.r); b.wx += nz * g; b.wz += -nx * g; b.wy += (lz > 0 ? 1 : -1) * vn * .18; b.dorme = 0; b.t = 0; b.solto = 1; return vn * Math.min(1, b.T.m / 40); }
/* uma pessoa encosta no objeto: bola sai chutada, coisa leve é empurrada, coisa pesada segura a pessoa. Devolve o empurrão na pessoa ou null */
function encosta(b, p, vel, dir) {
  const dx = b.x - p.x, dz = b.z - p.z, al = b.r + .42; if (Math.abs(dx) > al || Math.abs(dz) > al) return null; const d = Math.hypot(dx, dz) || .01; if (d >= al || b.y - b.alt > (p.y || 0) + 1.6) return null; const nx = dx / d, nz = dz / d;
  if (b.T.r) { const f = 2 + vel * 1.55; b.vx = nx * f * .55 + Math.cos(dir) * f * .75; b.vz = nz * f * .55 + Math.sin(dir) * f * .75; b.vy = Math.max(b.vy, .6 + vel * .42); b.wz = -b.vx / b.T.r * .6; b.wx = b.vz / b.T.r * .6; b.x += nx * (al - d); b.z += nz * (al - d); b.dorme = 0; b.t = 0; b.solto = 1; return { chute: f }; }
  const pesado = b.T.m > 20; if (!pesado && vel > .5) { const f = vel * (b.T.m < 8 ? .8 : .45); b.vx += nx * f; b.vz += nz * f; const g = vel * (vel > 5 ? .9 : .35) / b.alt; b.wx += nz * g; b.wz += -nx * g; b.dorme = 0; b.t = 0; b.solto = 1; } return { x: -nx * (al - d) * (pesado ? 1 : .5), z: -nz * (al - d) * (pesado ? 1 : .5) }; }
const arruma = b => { b.x = b.x0; b.y = b.y0; b.z = b.z0; b.q = b.q0.slice(); b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; b.dorme = 1; b.solto = 0; b.mudou = 1; };

// ---------- água: mar que vai ficando fundo e piscinas ----------
function agua(CD, x, z) { // { nivel, prof, tipo } ou null
  if (CD.praia) { const m = x - (CD.FIM + 100); if (m > 0 && !(CD.pisos && CD.pisos.some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1))) return { nivel: .25, prof: .25 + Math.min(5, m * .075), tipo: 'mar' }; }
  for (const p of CD.piscinas || []) { const ax = Math.abs(x - p.x) - p.w / 2, az = Math.abs(z - p.z) - p.d / 2; if (ax < 0 && az < 0) return { nivel: p.y || .34, prof: Math.min(2.3, 1.15 + Math.min(-ax, -az) * .7), tipo: 'piscina' }; } return null; }
const NADA = 1.45; // a partir desta profundidade o boneco nada

// ---------- batida e suspensão ----------
/* de que lado do veículo foi a pancada: em (px, pz) do mundo → ponto na beirada da caixa, em coordenadas do veículo (x para a frente) */
function lado(v, px, pz, L, W) { const c = Math.cos(v.h), s = Math.sin(v.h), dx = px - v.x, dz = pz - v.z, x = dx * c + dz * s, z = -dx * s + dz * c, k = Math.max(Math.abs(x) / L, Math.abs(z) / W); return k > 1e-3 ? { x: x / k, z: z / k } : { x: L, z: 0 }; }
/* mola da carroceria: m = { y, v, chao, vChao }; chao = altura do piso debaixo do veículo; tranco = empurrão extra (meio-fio, quebra). Devolve a altura do corpo */
function mola(m, chao, tranco, dt) { if (!(dt > 0)) return m.y; if (m.chao === undefined) { m.chao = chao; m.vChao = 0; m.y = m.v = 0; } const vc = lim((chao - m.chao) / dt, -14, 14); m.v += lim(-(vc - m.vChao) * .3, -2.6, 2.6) + (tranco || 0); m.chao = chao; m.vChao = vc; const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { m.v += (-m.y * 130 - m.v * 9) * h; m.y += m.v * h; } if (m.y > .15) { m.y = .15; m.v = Math.min(0, m.v); } if (m.y < -.17) { m.y = -.17; m.v = Math.max(0, m.v) + Math.abs(m.v) * .15; } return m.y; }
const naCalcada = (CD, x, z) => { if (Math.abs(x) >= CD.FIM || Math.abs(z) >= CD.FIM) return false; const L = CD.CELL, f = v => (((v - CD.INI) % L) + L) % L > CD.RUA; return f(x) && f(z); };

// ---------- polícia ----------
const LIMITE = 60, AVENIDA = 80, limiteEm = (CD, x, z) => { if (Math.abs(x) >= CD.FIM || Math.abs(z) >= CD.FIM) return 140; const m = CD.INI + (CD.N >> 1) * CD.CELL + CD.RUA / 2, u = CD.INI + CD.N * CD.CELL + CD.RUA / 2; return Math.abs(x - m) < 9 || Math.abs(x - u) < 9 ? AVENIDA : LIMITE; }; // km/h na cidade e na via expressa
function multa(kmh, limite, base, fuga) { const ex = Math.max(0, kmh - limite); return { k: (ex < 20 ? .004 : ex < 45 ? .009 : .02) * (fuga ? 2.5 : 1), nivel: fuga ? 'Fuga da blitz' : ex < 20 ? 'Excesso leve' : ex < 45 ? 'Excesso grave' : 'Excesso gravíssimo', valor: Math.max(.05, (ex < 20 ? .004 : ex < 45 ? .009 : .02) * (fuga ? 2.5 : 1) * base) }; }
function rota(CD, n, alvo) { // para onde a viatura deve apontar: direto quando está perto, senão pelas ruas, de esquina em esquina
  const dx = alvo.x - n.x, dz = alvo.z - n.z, d = Math.hypot(dx, dz), livre = () => { const k = Math.ceil(d / 3); for (let i = 1; i < k; i++) if (MA.bate(CD, n.x + dx * i / k, n.z + dz * i / k, 1.4)) return false; return true; }; if (d < 70 && livre()) return { x: alvo.x, z: alvo.z, reto: 1 };
  const meio = v => lim(Math.round((v - MA.rc(0)) / CD.CELL), 0, CD.N), i = meio(n.x), j = meio(n.z), cx = MA.rc(i), cz = MA.rc(j), I = meio(alvo.x), J = meio(alvo.z); if (Math.hypot(n.x - cx, n.z - cz) > 9) { const nx = Math.abs(n.x - cx) < 7.5, nz = Math.abs(n.z - cz) < 7.5; if (nx || nz) { const s = nx ? Math.sign((Math.abs(alvo.x - n.x) < 8 ? alvo.z : MA.rc(J)) - n.z) : Math.sign((Math.abs(alvo.z - n.z) < 8 ? alvo.x : MA.rc(I)) - n.x), a = nx ? { x: cx, z: MA.rc(lim(Math.floor((n.z - MA.rc(0)) / CD.CELL) + (s > 0 ? 1 : 0), 0, CD.N)) } : { x: MA.rc(lim(Math.floor((n.x - MA.rc(0)) / CD.CELL) + (s > 0 ? 1 : 0), 0, CD.N)), z: cz }; if (Math.hypot(a.x - n.x, a.z - n.z) > 6) return a; } return { x: cx, z: cz }; }
  const di = I - i, dj = J - j; if (!di && !dj) return { x: alvo.x, z: alvo.z }; return Math.abs(di) >= Math.abs(dj) ? { x: MA.rc(i + Math.sign(di)), z: cz } : { x: cx, z: MA.rc(j + Math.sign(dj)) }; }

WF.Fisica = { TIPOS, corpo, passo, atropela, encosta, arruma, gira, lado, mola, naCalcada, agua, NADA, LIMITE, AVENIDA, limiteEm, multa, rota };
if (typeof module !== 'undefined' && module.exports) module.exports = WF.Fisica;
})(typeof window !== 'undefined' ? window : globalThis);
