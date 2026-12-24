/* CORPO 3D: bonecos com quadril, tronco, cabeça e pés separados. O pé fica plantado no chão durante a passada e o resto do corpo acompanha,
   como nos jogos feitos com captura de movimento. Todas as poses foram criadas para este jogo. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM, V = WF.Visual, GK = WF.Goleiro; if (!T || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype, COXA = .44, CANELA = .385, QUADRIL = .9, CINTURA = .95, PESCOCO = 1.56, ESCALA = 1.34;
const lim = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, suave = (a, b, v) => { const k = lim((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, volta = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- personagem de verdade: malha com esqueleto (Quaternius, CC0, em lib/boneco-dados.js) que copia as juntas do boneco ----------
// O boneco continua sendo um esqueleto de grupos (corpo, tronco, cabeça, pernas, braços) e todas as poses mexem nele; a cada quadro os
// ossos do modelo copiam a rotação de cada grupo, e as pernas acham o joelho para o tornozelo cair onde o boneco pôs o pé.
// Dois personagens com o MESMO esqueleto (mesmos ossos, na mesma ordem, com o mesmo giro na pose em T): o "clássico" (Quaternius,
// lib/boneco-dados.js) e o "realista" (MakeHuman/MPFB, CC0, lib/atletas-dados.js, em três biótipos). Opções → "Jogadores".
// Tudo o que mexe nos ossos (poses, animações, mãos do goleiro) serve para os dois; cada boneco guarda o seu em b.dec.
const MODS = { classico: WF.MODELO, realista: WF.ATLETA }, ESC_MOD = { classico: 1.05, realista: 1.07 }, DECS = {};
let DEC = null; const bin = s => { const t = raiz.atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
const CABELOS = { classico: ['simpleparted', 'buzzed', 'simpleparted', 'long', 'buzzed', 'simpleparted', null], realista: ['short02', 'short04', 'short03', 'afro01', 'short04', 'short02', null] }; // pelo estilo do boneco (6 = careca com barba)
function decodificar(tipo) {
  tipo = tipo === 'realista' && MODS.realista ? 'realista' : 'classico'; if (DECS[tipo] !== undefined) return DECS[tipo] || (tipo === 'realista' ? decodificar('classico') : null);
  const MOD = MODS[tipo]; if (!MOD || !raiz.atob) return (DECS[tipo] = null) || (tipo === 'realista' ? decodificar('classico') : null);
  try { return DECS[tipo] = montarDec(MOD, tipo); } catch (e) { console.warn('Personagem ' + tipo + ' não carregou:', e); DECS[tipo] = null; return tipo === 'realista' ? decodificar('classico') : null; } // dado com defeito: fica o clássico
}
function montarDec(MOD, tipo) {
  const O = MOD.ossos, J = O.length, nome = O.map(o => o.n), ix = n => nome.indexOf(n), V3 = a => new T.Vector3(...a), Q4 = a => new T.Quaternion(...a);
  if (DEC && (J !== DEC.J || nome.some((n, j) => n !== DEC.nome[j]))) throw new Error('esqueleto diferente');
  const malha = (m, base) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(bin(m.pos)), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin(m.nor)), 3, true));
    if (base) { for (const a of ['uv', 'skinIndex', 'skinWeight']) g.setAttribute(a, base.getAttribute(a)); g.setIndex(base.index); } // biótipo: mesma malha, outra forma
    else { g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bin(m.uv)), 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(bin(m.ji)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(bin(m.jw)), 4, true)); g.setIndex(new T.BufferAttribute(m.i32 ? new Uint32Array(bin(m.idx)) : new Uint16Array(bin(m.idx)), 1)); }
    g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.2); if (m.reg) g.userData.reg = new Uint8Array(bin(m.reg)); return g; };
  const d = { mod: tipo, MOD, IMG: {}, J, pai: O.map(o => o.p), lq: O.map(o => Q4(o.lq)), lp: O.map(o => V3(o.lp)), rq: O.map(o => Q4(o.rq)), rp: O.map(o => V3(o.rp)), tipo: new Int8Array(J), lado: new Int8Array(J), fat: new Float32Array(J), iHead: ix('Head'), esfera: new T.Sphere(new T.Vector3(0, .8, 0), 2) };
  if (raiz.Image) for (const n in MOD.tex) { const im = d.IMG[n] = new raiz.Image(); im.src = MOD.tex[n]; }
  const inv = new Float32Array(bin(MOD.inversas)); d.inv = O.map((_, j) => new T.Matrix4().fromArray(inv, j * 16));
  // 0 segue o pai; 1 quadril; 2 coluna (mistura quadril→peito); 3 peito; 4 pescoço; 5 cabeça; 6 braço; 7 antebraço e mão; 8 coxa; 9 canela; 10 pé
  O.forEach((o, j) => { const n = o.n, s = /_r$/.test(n) ? 1 : 0; d.lado[j] = s; d.tipo[j] = n === 'root' || n === 'pelvis' ? 1 : n === 'spine_01' ? 2 : n === 'spine_02' ? 2 : n === 'spine_03' || /^clavicle/.test(n) ? 3 : n === 'neck_01' ? 4 : n === 'Head' ? 5 : /^upperarm/.test(n) ? 6 : /^lowerarm_/.test(n) ? 7 : /^hand_/.test(n) ? 11 : /^thigh/.test(n) ? 8 : /^calf/.test(n) ? 9 : /^foot/.test(n) ? 10 : 0; d.fat[j] = n === 'spine_01' ? .35 : .7; });
  d.A1 = [0, 1].map(s => d.rp[ix('lowerarm_' + 'lr'[s])].distanceTo(d.rp[ix('upperarm_' + 'lr'[s])])); d.A2 = [0, 1].map(s => d.rp[ix('hand_' + 'lr'[s])].distanceTo(d.rp[ix('lowerarm_' + 'lr'[s])])); d.L1 = [0, 1].map(s => d.rp[ix('calf_' + 'lr'[s])].distanceTo(d.rp[ix('thigh_' + 'lr'[s])])); d.L2 = [0, 1].map(s => d.rp[ix('foot_' + 'lr'[s])].distanceTo(d.rp[ix('calf_' + 'lr'[s])]));
  d.dPe = [0, 1].map(s => d.rp[ix('foot_' + 'lr'[s])].clone().sub(new T.Vector3(0, .077, s ? .095 : -.095))); // do tornozelo do boneco ao do modelo, parado
  d.corpo = malha(MOD.corpo); d.corpos = { atleta: d.corpo }; for (const k in MOD.variantes || {}) d.corpos[k] = malha(MOD.variantes[k], d.corpo); d.nome = nome; if (tipo === 'realista') { for (const k in d.corpos) d.corpos[k] = refeita(d, d.corpos[k], camisaSolta); d.corpo = d.corpos.atleta; } d.olhos = malha(MOD.olhos); d.sobr = malha(MOD.sobr); d.cab = {}; for (const k in MOD.cabelos) d.cab[k] = malha(MOD.cabelos[k]);
  d.nome = nome; d.bind = d.inv.map(m => new T.Vector3().setFromMatrixPosition(m.clone().invert())); d.W = O.map(() => new T.Quaternion()); d.Pw = O.map(() => new T.Vector3()); d.Wb = O.map(() => new T.Quaternion()); d.Pb = O.map(() => new T.Vector3());
  if (!DEC) DEC = d; return d;
}
// número e nome nas costas, patrocínio e escudo na frente: lugar e tamanho em cima da camisa de cada personagem
// barba do realista: cor do cabelo, mas nunca mais clara que a pele (cabelo claro em pele escura virava uma mancha no rosto)
function corBarba(barba, pele, tipo) { const v = new T.Vector4(0, 0, 0, 0); if (!barba) return v; const lum = x => x.r * .3 + x.g * .59 + x.b * .11, c = new T.Color(barba), lp = lum(new T.Color(pele)) * .55, lc = lum(c) * .62; if (lc > lp) c.multiplyScalar(lp / lc); return v.set(c.r, c.g, c.b, tipo || 1); }
const corPele = h => { const c = new T.Color(h), k = suave(.28, .7, c.g); c.r *= 1 - .1 * k; c.g *= 1 - .24 * k; c.b *= 1 - .33 * k; return c; }; // a luz do jogo deixava a pele clara cor de giz
const FAIXAS = { peito: { y: 1.17, h: .52, w: .3, lado: 1 }, costas: { y: 1.205, h: .28, w: .36, lado: -1 }, frente: { y: 1.19, h: .11, w: .27, lado: 1 }, escudo: { y: 1.305, h: .094, w: .082, z: -.075, lado: 1 } }; // centro, altura e largura na camisa, com o boneco parado
function estampa(d, corpo, f, dy) { // recorta da própria camisa os triângulos onde vai a estampa: ela dobra junto com o corpo e nunca descola
  const S = d.estampas || (d.estampas = new Map()); let M = S.get(corpo); if (!M) S.set(corpo, M = {}); const ch = f + '|' + dy; if (M[ch]) return M[ch];
  const F = FAIXAS[f], cy = F.y + dy, cz = F.z || 0, P = corpo.attributes.position, N = corpo.attributes.normal, I = corpo.index, n = P.count, uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i < n; i++) { const z = P.getZ(i) - cz; uv[i * 2] = .5 - z * F.lado / F.w; uv[i * 2 + 1] = (P.getY(i) - cy) / F.h + .5; }
  for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], us = v.map(i => uv[i * 2]), vs = v.map(i => uv[i * 2 + 1]);
    if (Math.max(...us) < 0 || Math.min(...us) > 1 || Math.max(...vs) < 0 || Math.min(...vs) > 1 || v.reduce((s, i) => s + N.getX(i), 0) * F.lado < .15) continue; idx.push(...v); }
  const g = new T.BufferGeometry(); for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, corpo.getAttribute(a)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.boundingSphere = corpo.boundingSphere; return M[ch] = g;
}
function desenhoPeito(g, r) { // a frente da roupa, desenhada na própria malha: 384 x 512, gola no alto
  const w = 384, h = 512, esc = k => '#' + new T.Color(r.camisa).multiplyScalar(k).getHexString(), cl = new T.Color(r.camisa), claro = cl.r * .3 + cl.g * .59 + cl.b * .11 > .45, risco = claro ? 'rgba(0,0,0,.34)' : 'rgba(255,255,255,.3)', L = (x0, y0, x1, y1, c, e) => { g.strokeStyle = c; g.lineWidth = e; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, P = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.fill(); }, bt = (y, c) => { g.fillStyle = c; g.beginPath(); g.arc(192, y, 6, 0, 7); g.fill(); };
  if (r.peito === 'terno') { P('#f4f4f1', [112, 0], [272, 0], [192, 262]); P('#8d2230', [176, 34], [208, 34], [214, 62], [206, 72], [216, 218], [192, 246], [168, 218], [178, 72], [170, 62]); P(esc(1.35), [104, 0], [62, 96], [96, 112], [82, 136], [190, 276], [128, 40]); P(esc(1.35), [280, 0], [322, 96], [288, 112], [302, 136], [194, 276], [256, 40]); L(104, 0, 190, 276, 'rgba(0,0,0,.45)', 3); L(280, 0, 194, 276, 'rgba(0,0,0,.45)', 3); L(192, 280, 198, 512, 'rgba(0,0,0,.5)', 4); bt(306, '#0c0e12'); bt(362, '#0c0e12'); P('#f4f4f1', [270, 170], [312, 164], [308, 182], [274, 186]); }
  else if (r.peito === 'polo' || r.peito === 'camisa') { P(esc(claro ? .86 : 1.4), [122, 0], [186, 46], [150, 92], [94, 26]); P(esc(claro ? .86 : 1.4), [262, 0], [198, 46], [234, 92], [290, 26]); const f = r.peito === 'polo' ? 150 : 512; L(182, 46, 182, f, risco, 3); L(204, 46, 204, f, risco, 3); for (let y = 72; y < f; y += 52) bt(y, claro ? '#7b7f86' : '#e9ebee'); if (r.peito === 'camisa') { g.strokeStyle = risco; g.lineWidth = 3; g.strokeRect(250, 130, 66, 72); } }
  else if (r.peito === 'moletom') { L(160, 20, 152, 150, '#f0f0ee', 6); L(224, 20, 232, 142, '#f0f0ee', 6); g.strokeStyle = risco; g.lineWidth = 5; g.beginPath(); g.moveTo(96, 500); g.lineTo(96, 412); g.lineTo(136, 352); g.lineTo(248, 352); g.lineTo(288, 412); g.lineTo(288, 500); g.stroke(); }
  else if (r.peito === 'jaqueta') { P('#f1f1ee', [150, 0], [234, 0], [212, 512], [172, 512]); P(esc(1.4), [150, 0], [92, 40], [146, 120], [172, 60]); P(esc(1.4), [234, 0], [292, 40], [238, 120], [212, 60]); L(152, 10, 172, 512, '#c9ced4', 5); L(232, 10, 212, 512, '#c9ced4', 5); L(74, 330, 124, 360, risco, 5); L(310, 330, 260, 360, risco, 5); }
  else if (r.peito === 'agasalho') { P(r.cor2 || '#ffffff', [0, 120], [w, 120], [w, 150], [0, 150]); P(r.cor2 || '#ffffff', [0, 162], [w, 162], [w, 170], [0, 170]); L(192, 0, 192, 512, '#d6dade', 6); L(140, 0, 192, 60, risco, 4); L(244, 0, 192, 60, risco, 4); }
  else { g.fillStyle = claro ? '#20262e' : '#f1f1ee'; g.font = '800 58px Arial'; g.textAlign = 'center'; g.fillText('10', 192, 176); g.fillRect(132, 196, 120, 8); }
}
// ---------- animações de captura (Universal Animation Library, Quaternius, CC0, em lib/animacoes-dados.js) ----------
// Cada animação traz o giro de 23 ossos grandes a 30 quadros por segundo; o boneco mistura várias (parado, andando, trotando, correndo)
// pela velocidade, com a passada no mesmo compasso do boneco, e troca para a da ação (dança, carrinho, queda...) em fade suave.
const ANI = WF.ANIMACOES; let CLI = null; const AC = new Float32Array(23 * 4), AP = new Float32Array(3), qX = new T.Quaternion(), qY = new T.Quaternion(), qZ = new T.Quaternion(), vP = new T.Vector3(), vQ = new T.Vector3(), mRg = new T.Matrix4(), mTp = new T.Matrix4(), mTb = new T.Matrix4(), mQ = new T.Matrix4(), UM = new T.Vector3(1, 1, 1);
// ---------- acabamento: malha lisa de perto, corpo feminino e o pano (dobras, sombra nas juntas e brilho do tecido) ----------
function alisar(g) { // cada triângulo vira quatro e os pontos novos seguem a curva das normais: ombro, rosto e perna perdem as quinas
  if (g.userData.lisa) return g.userData.lisa; const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, S = g.attributes.skinIndex, K = g.attributes.skinWeight, I = g.index, n = P.count, p = Array.from(P.array), u = Array.from(U.array), si = Array.from(S.array), sw = Array.from(K.array), no = [], idx = [], meio = new Map(), a = new T.Vector3(), b = new T.Vector3(), na = new T.Vector3(), nb = new T.Vector3(), d = new T.Vector3(), m = new T.Vector3(), q = new T.Vector3();
  for (let i = 0; i < n; i++) { na.fromBufferAttribute(N, i).normalize(); no.push(na.x, na.y, na.z); }
  const ponto = (i, j) => { const ch = i < j ? i * 65536 + j : j * 65536 + i; let k = meio.get(ch); if (k !== undefined) return k; if (i > j) [i, j] = [j, i]; a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, j); na.fromArray(no, i * 3); nb.fromArray(no, j * 3); d.subVectors(b, a); m.addVectors(a, b).multiplyScalar(.5).addScaledVector(na, -d.dot(na) / 8).addScaledVector(nb, d.dot(nb) / 8);
    q.addVectors(na, nb); const L = d.lengthSq(); if (L > 1e-12) q.addScaledVector(d, -2 * d.dot(q) / L); q.normalize().multiplyScalar(2).add(na).add(nb).normalize(); k = p.length / 3; p.push(m.x, m.y, m.z); no.push(q.x, q.y, q.z); for (let e = 0; e < 2; e++) u.push(Math.round((U.array[i * 2 + e] + U.array[j * 2 + e]) / 2));
    const w = {}; for (const v of [i, j]) for (let e = 0; e < 4; e++) { const x = K.array[v * 4 + e]; if (x) w[S.array[v * 4 + e]] = (w[S.array[v * 4 + e]] || 0) + x / 2; } const l = Object.entries(w).sort((x, y) => y[1] - x[1]).slice(0, 4), tot = l.reduce((x, y) => x + y[1], 0) || 1; let soma = 0; for (let e = 0; e < 4; e++) { const x = l[e] ? Math.min(255 - soma, Math.round(l[e][1] / tot * 255)) : 0; si.push(l[e] ? +l[e][0] : 0); sw.push(x); soma += x; } sw[sw.length - 4] += 255 - soma; meio.set(ch, k); return k; };
  for (let t = 0; t < I.count; t += 3) { const x = I.getX(t), y = I.getX(t + 1), z = I.getX(t + 2), xy = ponto(x, y), yz = ponto(y, z), zx = ponto(z, x); idx.push(x, xy, zx, xy, y, yz, zx, yz, z, xy, yz, zx); }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); r.setAttribute('uv', new T.BufferAttribute(new Uint16Array(u), 2, true)); r.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(si), 4)); r.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(sw), 4, true)); r.setIndex(idx); r.boundingSphere = g.boundingSphere; r.userData.lisa = r; return g.userData.lisa = r;
}
function feminina(x, y, z, dom) { // do corpo masculino parado, de braços abertos, para o feminino: cintura fina, quadril e busto, ombro, braço e queixo mais delicados
  const az = Math.abs(z), s = z < 0 ? -1 : 1, g = (v, c, l) => Math.exp(-(v - c) * (v - c) / (l * l)); if (/arm|hand|index|middle|ring|pinky|thumb/.test(dom)) { const k = mix(.84, .72, suave(.22, .32, az)) + .1 * suave(.62, .7, az); return [-.028 + (x + .028) * k, 1.319 + (y - 1.319) * k, z - s * .034 * suave(.15, .24, az)]; }
  if (/calf|foot|ball/.test(dom)) return [-.07 + (x + .07) * .92, y, s * (.09 + (az - .09) * .9)];
  if (/Head|neck/.test(dom)) { const q = 1 - suave(1.5, 1.56, y), k = y < 1.44 ? .86 : 1 - .09 * q; return [y < 1.44 ? -.035 + (x + .035) * .88 : x - .004 * q, y, z * k]; }
  const cin = g(y, 1.06, .085), qua = g(y, .86, .09), omb = suave(1.2, 1.34, y); let X = x, Z = z * (1 - .25 * cin + .07 * qua - .16 * omb * suave(.07, .15, az)); if (x < -.05) X = -.05 + (x + .05) * (1 + .16 * qua - .1 * omb); else X = -.05 + (x + .05) * (1 - .16 * cin - .1 * omb);
  if (x > .0) X += .042 * g(y, 1.225, .062) * g(az, .074, .058) * suave(.0, .05, x); return [X, y, Z];
}
function normais(r) { // normais lisas; na costura da textura o ponto é repetido, e a normal tem de ser uma só
  r.computeVertexNormals(); const N = r.attributes.normal, P = r.attributes.position, soma = new Map(), ch = i => Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4); for (let i = 0; i < P.count; i++) { const c = ch(i), v = soma.get(c) || [0, 0, 0]; v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i); soma.set(c, v); }
  for (let i = 0; i < P.count; i++) { const v = soma.get(ch(i)), l = Math.hypot(...v) || 1; N.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } return r;
}
function refeita(d, g, f) { // a mesma malha (pesos, texturas e triângulos) com outra forma
  const P = g.attributes.position, S = g.attributes.skinIndex, p = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) p.set(f(P.getX(i), P.getY(i), P.getZ(i), d.nome[S.getX(i)]), i * 3);
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p, 3)); for (const a of ['uv', 'skinIndex', 'skinWeight']) r.setAttribute(a, g.getAttribute(a)); r.setIndex(g.index); r.boundingSphere = g.boundingSphere; return normais(r);
}
const gau = (v, c, l) => Math.exp(-(v - c) * (v - c) / (l * l));
const camisaSolta = (x, y, z, dom) => /^(spine|pelvis|clavicle)/.test(dom) && Math.abs(z) < .21 ? [-.015 + (x + .015) * (1 + .13 * gau(y, 1.02, .085)), y, z * (1 + .2 * gau(y, 1.03, .08) + .05 * gau(y, .95, .03))] : /^thigh/.test(dom) && y > .67 ? [-.03 + (x + .03) * (1 - .1 * gau(y, .74, .07)), y, z * (1 - .085 * gau(y, .74, .07) * suave(.08, .15, Math.abs(z)))] : [x, y, z]; // o pano cai reto do peito até o calção, sem colar na cintura
function corpoCivil(d) { // gente da rua: menos músculo que um jogador
  return d.corpos.civil || (d.corpos.civil = refeita(d, d.corpos.magro || d.corpo, (x, y, z, dom) => { const az = Math.abs(z), s = z < 0 ? -1 : 1; if (/arm|hand|index|middle|ring|pinky|thumb/.test(dom)) { const k = mix(.9, .84, suave(.22, .3, az)) + .1 * suave(.62, .7, az); return [-.028 + (x + .028) * k, 1.319 + (y - 1.319) * k, z - s * .02 * suave(.16, .24, az)]; }
    if (/Head|neck/.test(dom)) return y < 1.44 ? [-.035 + (x + .035) * .92, y, z * .9] : [x, y, z]; if (/calf|thigh/.test(dom) && y < .8) return [-.06 + (x + .06) * .92, y, s * (.09 + (az - .09) * .9)]; const o = suave(1.16, 1.32, y); return [x < 0 ? x : x * (1 - .16 * o + .16 * gau(y, 1.0, .07)), y, z * (1 - .1 * o * suave(.08, .16, az))]; }));
}
function corpoMulher(d) {
  return d.corpos.mulher || (d.corpos.mulher = refeita(d, d.corpos.magro || d.corpo, feminina));
}
// GLSL usado pelos bonecos e pela multidão; vRest é o ponto do corpo parado, de braços abertos, em metros
const GLSL_PANO = `
float rd3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rn3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(rd3(i), rd3(i + vec3(1, 0, 0)), f.x), mix(rd3(i + vec3(0, 1, 0)), rd3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(rd3(i + vec3(0, 0, 1)), rd3(i + vec3(1, 0, 1)), f.x), mix(rd3(i + vec3(0, 1, 1)), rd3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float dobraH(vec3 p) { float az = abs(p.z); // altura das dobras do pano: anéis na manga, franzido na cintura e na axila, ondas em pé no calção
  if (p.y > 1.22 && az > .2) return rn3(vec3(p.x * 8.0, p.y * 8.0, p.z * 24.0)) * smoothstep(.2, .24, az);
  if (p.y > .93) return rn3(vec3(p.x * 7.0, p.y * 17.0 + az * 21.0, p.z * 8.0)) * (.55 + .7 * smoothstep(1.12, .96, p.y) + .5 * smoothstep(.09, .17, az) * smoothstep(1.12, 1.24, p.y)) * smoothstep(.93, .965, p.y) * (1.0 - smoothstep(.165, .2, az) * smoothstep(1.17, 1.22, p.y));
  return rn3(vec3(p.x * 21.0, p.y * 6.0 + p.x * 5.0, p.z * 21.0)) * 1.1 * smoothstep(.93, .895, p.y); }
float golaH(vec3 p) { return p.y - 1.424 + .45 * (p.x + .03); } // acima de zero é pescoço: um plano inclinado, mais baixo na frente
vec3 amassa(vec3 pos, vec3 n, vec3 p, float forca) { float perto = length(fwidth(p)), k = forca * (1.0 - smoothstep(.004, .02, perto)); float h = k > 0.0 ? dobraH(p) : 0.0; vec2 dH = clamp(vec2(dFdx(h), dFdy(h)), -.4, .4) * k; vec3 vx = dFdx(pos), vy = dFdy(pos), r1 = cross(vy, n), r2 = cross(n, vx); float d = dot(vx, r1); if (k <= 0.0 || abs(d) < 1e-12) return n; return normalize(abs(d) * n - sign(d) * (dH.x * r1 + dH.y * r2)); }
float vinco(vec3 p) { float az = abs(p.z), y = p.y; // sombra suave onde a luz não entra: axila, entre as pernas, debaixo do queixo e da barra
  float s = 1.0 - .34 * smoothstep(.09, .0, distance(vec2(y, az), vec2(1.235, .205))); s *= 1.0 - .2 * smoothstep(.085, .0, az) * smoothstep(.6, .8, y) * (1.0 - smoothstep(.86, .93, y));
  s *= 1.0 - .3 * smoothstep(1.375, 1.42, y) * (1.0 - smoothstep(1.43, 1.475, y)) * step(-.03, p.x) * step(az, .1); return s; }
vec3 traco(vec3 cor, vec3 p) { float az = abs(p.z), x = p.x, y = p.y; // rosto: boca, bochecha e o fundo dos olhos
  if (x < .03 || y < 1.44) return cor; float boca = smoothstep(1.25, .7, length(vec2((y - 1.4795) / .0115, az / .025))) * smoothstep(.085, .098, x); cor = mix(cor, cor * vec3(.86, .56, .56), boca * .75);
  cor *= mix(vec3(1.0), vec3(1.05, .9, .88), smoothstep(.03, .0, distance(vec2(y, az), vec2(1.507, .043))) * .7); return cor * (1.0 - .2 * smoothstep(.021, .008, distance(vec2(y * 1.25, az), vec2(1.553 * 1.25, .031))) * smoothstep(.055, .08, x)); }`;
// brilho do tecido (largo e fraco) e da pele (mais fechado): usa a luz que já chegou, então some na sombra
const GLSL_BRILHO = (molhado, pl) => `{ float lzB = dot(reflectedLight.directDiffuse, vec3(.3333)) / max(dot(diffuseColor.rgb, vec3(.3333)), .03); vec3 olB = normalize(vViewPosition), nB = normalize(normal);
#if NUM_DIR_LIGHTS > 0
  float hB = max(dot(nB, normalize(directionalLights[0].direction + olB)), 0.0); outgoingLight += vec3(1.0, .97, .92) * lzB * mix(pow(hB, 11.0) * ${molhado ? '.3' : '.05'}, pow(hB, 26.0) * ${molhado ? '.5' : '.13'}, ${pl});
#endif
}`;
function quadroClipe(lista, ajuste) { // pose pronta de uma ou mais animações, sem boneco (a multidão guarda estas poses numa textura): matrizes dos ossos na ordem de ANI.ossos
  const d = decodificar('realista'); if (!clipes() || !d) return null; const acc = { w: 0, chao: 0 }, W = d.W.map(() => new T.Quaternion()), Q = d.W.map(() => new T.Vector3()), l = new T.Quaternion(); AC.fill(0); AP.fill(0); for (const c of lista) somarClipe(c[0], c[1], c[2] === undefined ? 1 : c[2], acc);
  for (let j = 0; j < d.J; j++) { const p = d.pai[j], s = CLI.slot[j]; if (s >= 0) l.set(AC[s * 4], AC[s * 4 + 1], AC[s * 4 + 2], AC[s * 4 + 3]).normalize(); else l.copy(d.lq[j]); if (p < 0) { W[j].copy(l); Q[j].copy(d.rp[j]); } else { W[j].multiplyQuaternions(W[p], l); if (j === CLI.iPel) { Q[j].set(AP[0], AP[1] - acc.chao / acc.w, AP[2]); } else Q[j].copy(d.lp[j]); Q[j].applyQuaternion(W[p]).add(Q[p]); } if (ajuste) ajuste(d.nome[j], W[j], d.rq[j], W, d); }
  return CLI.osso.map(j => new T.Matrix4().compose(Q[j], W[j], UM).multiply(d.inv[j]));
}
WF.Corpo3D = { decodificar, clipes, quadroClipe, alisar, corpoMulher, corpoCivil, corPele, GLSL_PANO, GLSL_BRILHO };
function clipes() {
  if (CLI !== null) return CLI; if (!ANI || !DEC || !raiz.atob) return CLI = false; const osso = ANI.ossos.map(n => DEC.nome.indexOf(n)), slot = new Int8Array(DEC.J).fill(-1); osso.forEach((j, i) => { slot[j] = i; });
  const c = {}; for (const k in ANI.clipes) { const x = ANI.clipes[k]; c[k] = Object.assign({}, x, { q: new Int16Array(bin(x.q)), p: new Int16Array(bin(x.p)) }); }
  return CLI = { /* os dois personagens têm os mesmos ossos na mesma ordem: as mesmas posições servem para ambos */ osso, slot, n: osso.length, c, fps: ANI.fps, iPel: DEC.nome.indexOf('pelvis'), mHead: DEC.nome.indexOf('Head'), mNeck: DEC.nome.indexOf('neck_01') };
}
function somarClipe(nome, tempo, peso, acc) { // soma a pose do quadro (interpolada) com este peso
  const C = CLI.c[nome]; if (!C || !(peso > 0)) return; const nb = CLI.n, ult = C.n - 1; let f = tempo * CLI.fps; if (C.laco) { f %= ult; if (f < 0) f += ult; } else f = lim(f, 0, ult); const i0 = Math.floor(f), i1 = Math.min(i0 + 1, ult), u = f - i0, q = C.q, p = C.p;
  for (let b = 0; b < nb; b++) { const o0 = (i0 * nb + b) * 4, o1 = (i1 * nb + b) * 4, s1 = q[o0] * q[o1] + q[o0 + 1] * q[o1 + 1] + q[o0 + 2] * q[o1 + 2] + q[o0 + 3] * q[o1 + 3] < 0 ? -1 : 1; let x = q[o0] + (q[o1] * s1 - q[o0]) * u, y = q[o0 + 1] + (q[o1 + 1] * s1 - q[o0 + 1]) * u, z = q[o0 + 2] + (q[o1 + 2] * s1 - q[o0 + 2]) * u, w = q[o0 + 3] + (q[o1 + 3] * s1 - q[o0 + 3]) * u;
    const o = b * 4; if (acc.w > 0 && AC[o] * x + AC[o + 1] * y + AC[o + 2] * z + AC[o + 3] * w < 0) { x = -x; y = -y; z = -z; w = -w; } const k = peso / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); AC[o] += x * k; AC[o + 1] += y * k; AC[o + 2] += z * k; AC[o + 3] += w * k; }
  for (let e = 0; e < 3; e++) AP[e] += (p[i0 * 3 + e] + (p[i1 * 3 + e] - p[i0 * 3 + e]) * u) / 10000 * peso; acc.w += peso; acc.chao += (C.chao || 0) * peso;
}
const qC = new T.Quaternion(), qP = new T.Quaternion(), qR = new T.Quaternion(), qT = new T.Quaternion(), qL = [new T.Quaternion(), new T.Quaternion()], qK = [new T.Quaternion(), new T.Quaternion()], qF = [new T.Quaternion(), new T.Quaternion()], qA = [new T.Quaternion(), new T.Quaternion()], qE = [new T.Quaternion(), new T.Quaternion()];
const mao = [new T.Vector3(), new T.Vector3()], kB = [1, 1], alvo = [new T.Vector3(), new T.Vector3()], jRig = [new T.Vector3(), new T.Vector3()], v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), BAIXO = new T.Vector3(0, -1, 0), IDENT = new T.Matrix4();

Object.assign(L3, {
  corpo(k) { // k = { cam, det, meia, pele, cab, estilo, gol, chut, pad }: quem é igual divide as mesmas malhas
    const ch = Object.values(k).join('|'); if (this.corpos[ch]) return this.corpos[ch]; const { cil, tampa, caixa } = this.G, bola = (r, x, y, z) => new T.SphereGeometry(r, ...(r < .022 ? [6, 4] : r < .05 ? [10, 7] : [16, 11])).scale(x, y, z), torno = p => new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), 22), { cam, det, meia, pele, cab, estilo, gol, chut, pad, cal, longa } = k, calcao = cal || det;
    const pano = (x, y, z) => pad === 'v' ? (Math.floor((z + 1) / .085) % 2 ? det : cam) : pad === 'h' ? (Math.floor(y / .1) % 2 ? det : cam) : Math.abs(z) > .185 && y < 1.34 ? det : cam;
    const tronco = [[torno([[.166, .9], [.164, 1], [.175, 1.1], [.192, 1.2], [.207, 1.3], [.212, 1.34], [.209, 1.4], [.182, 1.455], [.11, 1.5], [.062, 1.515]]).scale(.74, 1, 1.14), gol || longa ? cam : pano, 0, 0, 0, 0, true], [cil(.07, .078, .035, 14), gol ? det : pad ? cam : det, 0, 1.515], [cil(.05, .06, .13, 10), pele, .004, 1.56]];
    const quadril = [[torno([[0, .835], [.1, .838], [.148, .85], [.168, .875], [.172, .93], [.166, .97]]).scale(.8, 1, 1.08), calcao]];
    const c = [[bola(.115, .98, 1.16, .86), pele, 0, 1.715], [bola(.082, 1, .82, .95), pele, .026, 1.638], [bola(.024, .6, 1.2, .6), pele, 0, 1.705, .1], [bola(.024, .6, 1.2, .6), pele, 0, 1.705, -.1], [bola(.019, 1.1, 1.3, .8), pele, .116, 1.69], [bola(.015, .6, 1, 1.1), '#f4f4f2', .1, 1.733, .04], [bola(.015, .6, 1, 1.1), '#f4f4f2', .1, 1.733, -.04], [bola(.009, .7, 1, 1), '#16181c', .109, 1.733, .04], [bola(.009, .7, 1, 1), '#16181c', .109, 1.733, -.04], [caixa(.014, .01, .042), cab, .106, 1.76, .042], [caixa(.014, .01, .042), cab, .106, 1.76, -.042], [caixa(.01, .009, .045), '#8f4a3c', .108, 1.645, 0]];
    const calota = (r, a, inc) => c.push([tampa(r, a).scale(1, 1.14, .9), cab, -.008, 1.722, 0, inc]);
    if (estilo === 0) calota(.126, 1.42, .34); else if (estilo === 1) calota(.121, 1.3, .3); else if (estilo === 2) { calota(.122, 1.35, .34); c.push([bola(.07, 1.1, .62, 1), cab, .045, 1.835]); } else if (estilo === 3) c.push([bola(.15, .98, .95, 1), cab, -.035, 1.785]); else if (estilo === 4) { calota(.128, 1.5, .36); c.push([bola(.1, .55, 1.25, .95), cab, -.085, 1.64]); } else if (estilo === 5) { calota(.122, 1.3, .32); c.push([bola(.042, 1, 1, 1), cab, -.125, 1.8]); }
    if (estilo === 6 || k.barba) c.push([bola(.085, .92, .62, .98), cab, .022, 1.618]);
    const coxa = [[bola(.112, 1, 1, 1), calcao, 0, -.02], [cil(.11, .118, .25, 16), calcao, 0, -.135], [cil(.086, .062, .34, 16), pele, .004, -.28], [bola(.062, 1.04, 1, 1), pele, .006, -.44]], canela = [[cil(.061, .042, .36, 14), longa ? calcao : meia, 0, -.2], [bola(.06, .95, 1.9, .95), longa ? calcao : meia, -.016, -.135], [cil(.067, .065, .035, 14), longa ? calcao : det === meia ? cam : det, 0, -.04], [bola(.046, 1, 1, .95), longa ? calcao : meia, 0, -.37]];
    const pe = [[bola(.05, 1, 1, .95), chut, 0, 0], [bola(.135, 1, .4, .42), chut, .055, -.03], [bola(.06, 1, .7, .85), chut, -.03, -.03], [caixa(.2, .018, .078), '#d4d9de', .065, -.064]];
    const braco = [[bola(.076, 1, 1, 1), gol || longa ? cam : pad === 'v' ? det : cam, 0, 0], [cil(.072, .08, .18, 12), pad === 'v' && !longa ? det : cam, 0, -.09], [cil(.082, .082, .022, 12), det, 0, -.185], [cil(.045, .038, .17, 8), gol || longa ? cam : pele, 0, -.22]], ante = gol ? [[cil(.046, .04, .24, 8), cam, 0, -.11], [bola(.062, .7, 1.1, 1), '#f4f6f8', 0, -.275]] : [[bola(.04, 1, 1, 1), longa ? cam : pele, 0, 0], [cil(.038, .027, .23, 8), longa ? cam : pele, 0, -.115], [bola(.036, .62, 1.25, .95), pele, 0, -.262], [cil(.01, .012, .05, 5), pele, .028, -.245, 0, .5]];
    const g = this.corpos[ch] = {}; for (const [n, v] of Object.entries({ tronco, quadril, cabeca: c, coxa, canela, pe, braco, ante })) g[n] = this.juntar(v); return g;
  },
  matModelo(d) { // o que todos os personagens do mesmo tipo dividem: texturas, olhos e as medidas que separam camisa, calção, meia e chuteira
    d = d || DEC; const MM = this.modMats || (this.modMats = {}); if (MM[d.mod]) return MM[d.mod]; const MOD = d.MOD, IMG = d.IMG, R = d.mod === 'realista';
    const tex = n => { const t = this.guardar(new T.Texture(IMG[n])); t.colorSpace = T.SRGBColorSpace; t.flipY = false; if (IMG[n].complete) t.needsUpdate = true; else IMG[n].addEventListener('load', () => { t.needsUpdate = true; }); return t; };
    const lin = a => new T.Color().setRGB(a[0], a[1], a[2], T.SRGBColorSpace), mp = lin(MOD.media.pele), mc = R ? 1 : lin([MOD.media.cabelo, MOD.media.cabelo, MOD.media.cabelo]).r, f = x => x.toFixed(4), molhado = !!this.molhado, B = d.bind, o = n => B[d.nome.indexOf(n)];
    const contorno = (sh, forca) => { const k = sh.fragmentShader.includes('#include <opaque_fragment>') ? '#include <opaque_fragment>' : '#include <output_fragment>'; sh.fragmentShader = sh.fragmentShader.replace(k, 'float rimW = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0); outgoingLight += vec3(1.0, .96, .88) * pow(rimW, 2.6) * ' + (molhado ? forca * 1.7 : forca).toFixed(3) + ' + diffuseColor.rgb * .06;\n' + k); };
    // medidas na pose em T do modelo (espaço do jogo): braço aberto em z, o resto pela altura
    const ombro = Math.abs(o('upperarm_l').z), cot = Math.abs(o('lowerarm_l').z), punho = Math.abs(o('hand_l').z), joelho = o('calf_l').y, coxa = o('thigh_l').y;
    const L = { ombro, manga: ombro + (cot - ombro) * .55, punho: punho - .012, pesc: o('neck_01').y + .03, nx: o('neck_01').x, cint: o('pelvis').y + .055, barra: joelho + (coxa - joelho) * .47, meia: joelho - .065, torn: o('foot_l').y + .028, rP: R ? .079 : .066, rG: R ? .093 : .083 }; // rP e rG: raio do pescoço (pele) e da gola, o pescoço do realista é mais grosso
    const frag = `uniform vec3 uCam, uDet, uGola, uManga, uAnte, uMao, uCal, uBainha, uCoxa, uMeia, uBorda, uPele; uniform vec4 uPl; varying vec3 vRest;${R ? `
uniform vec4 uBarba; // barba do realista: cor do cabelo, pintada na pele do queixo, das bochechas e do bigode (medidas da cabeça do MakeHuman)
vec3 pele(vec3 p) { if (uBarba.a < .5) return uPele; float x = p.x - ${f(L.nx)}, az = abs(p.z), y = p.y;
  float m = smoothstep(-.012, .035, x) * step(1.418, y) * (1.0 - smoothstep(mix(1.535, 1.497, smoothstep(.045, .085, x)) - .008, mix(1.535, 1.497, smoothstep(.045, .085, x)), y));
  m *= 1.0 - step(.086, x) * (1.0 - smoothstep(.016, .03, az)) * step(1.468, y) * step(y, 1.49); // boca sem barba
  float g = fract(sin(dot(floor(p * 260.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453); if (uBarba.a > 3.5) m *= step(1.481, y) * (1.0 - smoothstep(.024, .034, az)); else if (uBarba.a > 2.5) m *= 1.0 - smoothstep(.022, .032, az); return mix(uPele, uBarba.rgb * .62, m * (uBarba.a > 1.5 ? .74 + .22 * g : .38 + .3 * g)); } // barba rala, mais escura que o cabelo, com falhas` : 'vec3 pele(vec3 p) { return uPele; }'}
${GLSL_PANO}
vec3 roupa(vec3 p, out float pl) { float az = abs(p.z), y = p.y; pl = 0.0;
  if (y > 1.24 && az > ${f(L.ombro)}) { if (az < ${f(L.manga - .022)}) return uManga; if (az < ${f(L.manga)}) return uDet; if (az < ${f(L.punho)}) { pl = uPl.x; return uAnte; } pl = uPl.z; return uMao; }
  float rN = length(vec2(p.x - ${f(L.nx)}, p.z));${R ? ' float gH = golaH(p); if (gH > 0.0) { pl = 1.0; return pele(p); } if (gH > -.021) return uGola;' : ''}
  if (${R ? 'false && ' : ''}y > ${f(L.pesc + .07)} || y > ${f(L.pesc - .06)} && rN < ${f(L.rP)} || y > ${f(L.pesc + (R ? -.024 : .005))} && p.x > ${f(L.nx + .025)}) { pl = 1.0; return pele(p); }
  if (${R ? 'false && ' : ''}y > ${f(L.pesc - .075)} && rN < ${f(L.rG)}) return uGola;
  if (y > ${f(L.cint)}) { float li = 0.0; if (uPl.w > 2.5) li = step(abs(p.x + .015), .04) * step(.09, az) * step(y, 1.3); else if (uPl.w > 1.5) li = mod(floor(y / .1), 2.0); else if (uPl.w > .5) li = mod(floor((p.z + 1.0) / .085), 2.0); return mix(uCam, uDet, li); }
  if (y > ${f(L.barra + .017)}) return uCal;
  if (y > ${f(L.barra)}) return uBainha;
  if (y > ${f(L.meia)}) { pl = uPl.y; return uCoxa; }
  if (y > ${f(L.meia - .03)}) return uBorda;
  if (y > ${f(L.torn)}) return uMeia;
  return uMeia; }
float pxR = 0.0; float costura(vec3 p) { float az = abs(p.z), y = p.y, s = 1.0, e = .0022 + pxR * .8; // costuras e a sombra da barra sobre o que vem embaixo
  if (y > 1.24 && az > ${f(L.ombro)}) { s -= .3 * smoothstep(e, .0, abs(az - ${f(L.manga - .022)})) * uPl.x; s -= .3 * uPl.x * smoothstep(.03, .0, az - ${f(L.manga)}) * step(${f(L.manga)}, az); return s; }
  if (y > 1.0) { s -= .16 * smoothstep(e, .0, abs(az - ${f(L.ombro - .035)} - (y - 1.3) * .12)) * step(1.24, y); return s; }
  s -= .38 * smoothstep(.028, .0, ${f(L.cint)} - y) * step(y, ${f(L.cint)}); s -= .14 * smoothstep(e, .0, abs(y - ${f(L.cint + .016)}));
  s -= .34 * uPl.y * smoothstep(.05, .0, ${f(L.barra)} - y) * step(y, ${f(L.barra)}); s -= .12 * smoothstep(e, .0, abs(p.x + .05)) * step(.09, az) * step(${f(L.barra)}, y) * step(y, ${f(L.cint)});
  if (y < ${f(L.meia)}) s *= .95 + .05 * sin(atan(p.x + .06, az - .093) * 26.0); return s; }
vec3 tecido(vec3 p, out float pl) { vec3 c = roupa(p, pl); return c * costura(p); }
`;
    const olho = this.guardar(new T.MeshLambertMaterial({ map: tex('olho') })); olho.userData.pessoa = true;
    const texCab = {}; if (R) for (const n in MOD.cabelos) texCab[n] = tex('cab_' + n); else texCab._ = tex('cabelo');
    return MM[d.mod] = { mod: d.mod, olho, pele: tex('pele'), texCab, texSobr: R ? tex('sobr') : null, mc, contorno, cab: {}, kit: {}, frag, media: `vec3(${f(mp.r)}, ${f(mp.g)}, ${f(mp.b)})`, molhado };
  },
  matCabelo(hex, d, estilo) { // realista: mechas recortadas (alphaTest), uma textura por corte; clássico: uma textura para todos
    const M = this.matModelo(d), R = M.mod === 'realista', ch = hex + (R ? '|' + estilo : ''); if (M.cab[ch]) return M.cab[ch];
    const m = M.cab[ch] = this.guardar(new T.MeshLambertMaterial(R ? { map: estilo === 'sobr' ? M.texSobr : M.texCab[estilo], alphaTest: estilo === 'sobr' ? .15 : .22, alphaToCoverage: true, side: T.DoubleSide } : { map: M.texCab._ }));
    m.color.set(hex).multiplyScalar(R ? (estilo === 'sobr' ? .55 : 1.7) : .85 / M.mc); m.userData.pessoa = true; m.onBeforeCompile = sh => { M.contorno(sh, .2); if (R) { const c = estilo === 'sobr' || estilo === 'afro01' ? '.3' : '.45'; sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `float aFio = clamp((diffuseColor.a - ${c}) / max(fwidth(diffuseColor.a), .02) + .5, 0.0, 1.0); if (aFio < .3) discard;`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = aFio;'); } }; m.customProgramCacheKey = () => 'wfmCab' + M.mod + M.molhado + (estilo === 'sobr' || estilo === 'afro01'); return m; },
  matKit(k, d) { // um material por uniforme: as cores vão em uniforms e o shader decide, ponto a ponto, onde acaba a manga, o calção e a meia
    const M = this.matModelo(d), R = M.mod === 'realista', ch = Object.values(k).join('|'); if (M.kit[ch]) return M.kit[ch]; const { cam, det, meia, pele, pad, gol, chut, cal, longa } = k, ml = k.ml === undefined ? longa : k.ml, pl = k.pl === undefined ? longa : k.pl, calcao = cal || det, c = h => ({ value: new T.Color(h) });
    const u = { uCam: c(cam), uDet: c(det), uGola: c(gol ? det : pad ? cam : det), uManga: c(gol || ml ? cam : pad === 'v' ? det : cam), uAnte: { value: gol || ml ? new T.Color(cam) : k.pel2 ? new T.Color(k.pel2) : R ? corPele(pele) : new T.Color(pele) }, uMao: { value: gol ? new T.Color('#f4f6f8') : k.mao ? new T.Color(k.mao) : R ? corPele(pele) : new T.Color(pele) }, uCal: c(calcao), uCoxa: { value: pl ? new T.Color(calcao) : R ? corPele(pele) : new T.Color(pele) }, uMeia: c(pl ? calcao : meia), uBorda: c(pl ? calcao : det === meia ? cam : det), uBainha: { value: new T.Color(calcao).multiplyScalar(pl ? 1 : .6) }, uPele: { value: R ? corPele(pele) : new T.Color(pele) }, uBarba: { value: corBarba(k.barba, pele, k.bt) },
      uPl: { value: new T.Vector4(gol || ml || k.pel2 ? 0 : 1, pl ? 0 : 1, gol || k.mao ? 0 : 1, gol || longa ? 0 : pad === 'v' ? 1 : pad === 'h' ? 2 : 3) } };
    const m = M.kit[ch] = this.guardar(new T.MeshLambertMaterial({ map: M.pele })); m.userData.pessoa = true; m.customProgramCacheKey = () => 'wfmCorpo' + M.mod + M.molhado;
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;' + (R ? ' if (uPl.y < .5 && position.y < .72 && position.y > .09) { vec2 cP = vec2(-.066, position.z < 0.0 ? -.093 : .093), rP = position.xz - cP; float lP = max(length(rP), .001); transformed.xz = cP + rP / lP * mix(lP, max(lP + .004, mix(.07, .085, smoothstep(.1, .7, position.y))), smoothstep(.72, .62, position.y)); }' : '')); if (R) sh.vertexShader = 'uniform vec4 uPl;\n' + sh.vertexShader; // calça de corte reto, sem colar na perna
      sh.fragmentShader = M.frag + sh.fragmentShader.replace('#include <map_fragment>', `if (vRest.y < .085) discard; float plR; vec3 corR = roupa(vRest, plR);${R ? ` pxR = length(fwidth(vRest)); { vec3 ax = dFdx(vRest) * .35, ay = dFdy(vRest) * .35; float p2, p3, p4; corR = (tecido(vRest + ax * .4 + ay, plR) + tecido(vRest - ax * .4 - ay, p2) + tecido(vRest + ax - ay * .4, p3) + tecido(vRest - ax + ay * .4, p4)) * .25; plR = (plR + p2 + p3 + p4) * .25; }` : ''}
#ifdef USE_MAP
  vec3 txP = texture2D(map, vMapUv).rgb / ${M.media}; float txL = dot(txP, vec3(.3333));
  corR *= mix(vec3(mix(1.0, txL, .12)), txP, plR);
#endif${R ? `
  corR *= vinco(vRest); if (plR > .5) corR = traco(corR, vRest);` : ''}
  diffuseColor.rgb *= corR;`);
      if (R) { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (plR < .5) normal = amassa(-vViewPosition, normal, vRest, .011);'); const kb = sh.fragmentShader.includes('#include <opaque_fragment>') ? '#include <opaque_fragment>' : '#include <output_fragment>'; sh.fragmentShader = sh.fragmentShader.replace(kb, GLSL_BRILHO(M.molhado, 'plR') + '\n' + kb); }
      M.contorno(sh, R ? .2 : .26); };
    return m;
  },
  chuteira(cor, mais) { // mais = 'detalhe|solado' da chuteira comprada; bico arredondado, calcanhar, cano baixo, solado escuro com travas, cadarço e a faixa da marca; medidas a partir do tornozelo
    this.modBota = this.modBota || {}; const ch = cor + '|' + (mais || ''), [cd, cs] = String(mais || '').split('|'); if (this.modBota[ch]) return this.modBota[ch]; const { cil } = this.G, cl = new T.Color(cor), luz = cl.r * .3 + cl.g * .59 + cl.b * .11;
    const marca = cd || (luz < .08 ? '#f2f3f5' : luz > .7 ? '#15181d' : '#ffffff'), laco = luz > .7 ? '#d6dae0' : luz < .08 ? '#2a2d33' : '#f2f3f5', sola = cs || '#1b1d21', trava = '#a7adb4', esc = h => '#' + new T.Color(h).multiplyScalar(.6).getHexString();
    const fino = this.nivel >= 1, /* na rua (sem nível) vai a mais leve */ larg = x => .0465 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x - .031) / .1275), 3.3)), .42) * (1 - .1 * suave(.0, -.07, x) + .06 * suave(.03, .085, x)), topo = x => mix(.012, -.036, Math.pow(suave(-.005, .145, x), .85)), sup = (f, nu, nv, v0, v1) => { // superfície: x do calcanhar ao bico, a da esquerda para a direita por cima do pé
      const P = [], I = []; for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) P.push(...f(i / nu, mix(v0, v1, k / nv))); for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) { const o = i * (nv + 1) + k; I.push(o, o + nv + 2, o + 1, o, o + nv + 1, o + nv + 2); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
    const pele = (x, a, d) => { const w = larg(x), h = topo(x) + .064, k = Math.min(1, w / .03), sn = Math.max(0, Math.sin(a)); return [x, -.064 + Math.pow(sn, .62) * h * Math.sqrt(k) + (d || 0) * sn, Math.cos(a) * (w * (1 - .2 * sn) + (d || 0))]; }, X = u => .031 - Math.cos(u * Math.PI) * .1274, nu = fino ? 16 : 9, nv = fino ? 14 : 8;
    const p = [[sup((u, a) => pele(X(u), a), nu, nv, 0, Math.PI), cor], [sup((u, a) => { const x = X(u); return [.031 + (x - .031) * 1.02, -.0675 + Math.sin(a) * .0085, Math.cos(a) * larg(x) * 1.05]; }, nu, 8, 0, Math.PI * 2), sola]];
    p.push([new T.LatheGeometry([[.054, -.035], [.05, -.008], [.0465, .012], [.049, .024], [.0475, .029], [.042, .027]].map(q => new T.Vector2(q[0], q[1])), fino ? 20 : 12).scale(1.06, 1, .9), cor, -.016, 0, 0], [new T.TorusGeometry(.0485, .0032, 5, fino ? 20 : 12).rotateX(Math.PI / 2).scale(1.06, 1, .9), marca, -.016, .0275]); // cano na altura do tornozelo
    for (const l of [0, 1]) { const A = a => l ? Math.PI - a : a; for (const [x0, e] of [[-.012, .02], [.034, .011]]) p.push([sup((u, k) => { const a = l ? 1 - k : k; return pele(x0 + e * u + a * .042, A(mix(.16, 1.02, a)), .0012); }, 2, 8, 0, 1), marca]); } // faixas da lateral
    p.push([sup((u, a) => pele(mix(.02, .083, u), a, .0016), 6, 4, 1.32, 1.82), laco === cor ? marca : esc(cor)], [sup((u, a) => pele(mix(-.0962, -.078, u), a, .0014), 3, 8, .25, Math.PI - .25), marca]); // língua e calcanhar
    if (fino) for (const x of [.026, .041, .056, .071]) for (const s of [-1, 1]) { const a = pele(x, Math.PI / 2 - s * .36, .003), b = pele(x + .008, Math.PI / 2 + s * .36, .003), v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), q = new T.CylinderGeometry(.0021, .0021, v.length(), 5); q.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); p.push([q, laco, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .001, (a[2] + b[2]) / 2]); } // cadarço trançado
    for (const [x, z] of [[.125, .02], [.125, -.02], [.092, .036], [.092, -.036], [.05, .034], [.05, -.034], [-.055, .026], [-.055, -.026], [-.08, .016], [-.08, -.016]]) p.push([cil(.0085, .0055, .013, fino ? 8 : 5), trava, x, -.0805, z]);
    return this.modBota[ch] = this.juntar(p);
  },
  montarModelo(b, k, crianca) { // ossos soltos dentro da raiz (posição e giro calculados a cada quadro) e as malhas presas a eles
    const d = b.dec, R = d.mod === 'realista', M = this.matModelo(d), cont = new T.Group(), ossos = d.lq.map(() => new T.Bone()); ossos.forEach(o => cont.add(o)); b.raiz.add(cont); const sk = new T.Skeleton(ossos, d.inv);
    const malha = (g, mat, sombra) => { const m = new T.SkinnedMesh(g, mat); m.bind(sk, IDENT); m.boundingSphere = d.esfera; m.castShadow = sombra !== false; b.raiz.add(m); return m; }, c0 = k.corte ? k.corte[d.mod] || null : CABELOS[d.mod][k.estilo], c = R && c0 === 'short02' && this.nivel < 2 ? 'short03' : c0, mc = this.matCabelo(k.cab, d, c);
    const corpo = R && k.fem ? corpoMulher(d) : R && k.civil ? corpoCivil(d) : R ? d.corpos[k.porte < .97 ? 'magro' : k.porte > 1.02 ? 'forte' : 'atleta'] || d.corpo : d.corpo; // realista: o porte escolhe o biótipo (malhas prontas, nada esticado)
    b.malhaCorpo = malha(corpo, this.matKit({ cam: k.cam, det: k.det, meia: k.meia, pele: k.pele, pad: k.pad, gol: !!k.gol, chut: k.chut, cal: k.cal, longa: !!k.longa, barba: R && (k.corte ? k.bt : k.estilo === 6 || k.barba) && !crianca ? k.cab : '', bt: k.bt || 0, ml: k.ml, pl: k.pl, pel2: k.pel2 || '', mao: k.mao || '' }, d)); b.malhaCorpo.onBeforeRender = (r, s, c) => { this.camV = c; }; malha(d.olhos, M.olho, !R); malha(d.sobr, R ? this.matCabelo(k.cab, d, 'sobr') : mc, !R);
    if (c && d.cab[c]) malha(d.cab[c], mc, !R); if (!R && (c === 'long' || c === 'buns')) malha(d.cab.buzzed, mc); /* cabelo comprido não cobre o alto da cabeça: põe o raspado por baixo */ if (!R && (k.corte ? k.bt === 2 || k.bt === 3 : k.estilo === 6 || k.barba)) malha(d.cab.beard, mc); if (crianca) ossos[d.iHead].scale.setScalar(1.22); // mechas recortadas não fazem sombra (a sombra sairia em blocos)
    for (const n of ['foot_l', 'foot_r']) { const j = d.nome.indexOf(n), m = new T.Mesh(this.chuteira(k.chut, k.chut2), this.mPessoa || this.mCorpo); m.quaternion.copy(d.rq[j]).invert(); m.castShadow = true; ossos[j].add(m); } // chuteira presa ao osso do pé
    const rH = d.rp[d.iHead], rA = d.rp[d.nome.indexOf('upperarm_l')]; b.mod = ossos; b.cabeca.position.y = 1.45 + rH.y - 1.487; b.rosto.position.y = 1.578 - .82 * 1.715 - 1.45; b.rosto.position.x = rH.x + .016; b.rosto.scale.setScalar(.82); // o que vai na cabeça (boné, capacete) cai na cabeça do modelo
    b.bracos.forEach((p, i) => p.position.set(rA.x, rA.y, i ? -rA.z : rA.z)); b.cotovelos.forEach(p => p.position.y = -d.A1[0]); // bandeira e cartão na mão do modelo
    if (!crianca && !R) { const s = k.porte; for (const n of ['spine_02', 'spine_03', 'clavicle_l', 'clavicle_r']) ossos[d.nome.indexOf(n)].scale.setScalar(s); for (const n of ['thigh_l', 'thigh_r']) ossos[d.nome.indexOf(n)].scale.set(1, (s + 1) / 2, (s + 1) / 2); ossos[d.nome.indexOf('neck_01')].scale.setScalar((s + 2) / 3); } // porte: magro, normal ou forte
  },
  ancorar(b, liga) { // número, patrocínio, escudo, cartão, bandeira e o que vai na cabeça acompanham o osso do modelo quando a animação de captura manda
    const d = b.dec, J = b.juntasP || (b.juntasP = new Set([b.cabeca, b.rosto, ...b.bracos, ...b.cotovelos])), A = b.ancoras || (b.ancoras = [[b.peito, d.nome.indexOf('spine_03')], [b.rosto, d.iHead], [b.cotovelos[0], d.nome.indexOf('lowerarm_l')], [b.cotovelos[1], d.nome.indexOf('lowerarm_r')]]);
    if (!liga) { for (const [g] of A) for (const o of g.children) if (!J.has(o) && o.userData.m0) o.userData.m0.decompose(o.position, o.quaternion, o.scale); b.ancorado = false; return; }
    for (const [g, j] of A) { let tem = false; for (const o of g.children) if (!J.has(o) && o.children.length + (o.isMesh ? 1 : 0)) { tem = true; break; } if (!tem) continue;
      mRg.identity(); for (let o = g; o && o !== b.raiz; o = o.parent) { o.updateMatrix(); mRg.premultiply(o.matrix); } // do grupo do boneco até a raiz
      mTp.compose(d.Pw[j], d.W[j], UM); mTb.compose(d.Pb[j], d.Wb[j], UM); mQ.copy(mRg).invert().multiply(mTb).multiply(mTp.invert()).multiply(mRg);
      for (const o of g.children) { if (J.has(o) || !(o.children.length || o.isMesh)) continue; if (!o.userData.m0) { o.updateMatrix(); o.userData.m0 = o.matrix.clone(); } mTp.multiplyMatrices(mQ, o.userData.m0).decompose(o.position, o.quaternion, o.scale); } }
    b.ancorado = true;
  },
  moverModelo(b) { // copia a pose do boneco para os ossos do modelo
    const d = b.dec, c = b.corpo, W = d.W, Pw = d.Pw, os = b.mod, dt = this.dtp || 0; b.alS = (b.alS || 0) + ((b.alc || 0) - (b.alS || 0)) * (dt ? Math.min(1, dt * 12) : 1); b.alc = 0; const al = b.alS, cheio = !!(b.anim && b.anim.k > .999 && al <= .01 && CLI && !(b.pedeW > .01)); qC.copy(c.quaternion); qP.multiplyQuaternions(qC, b.tronco.quaternion); qR.multiplyQuaternions(qP, b.cabeca.quaternion); // cheio: a animação de captura manda em tudo, então braços e pernas do boneco nem são calculados
    for (let i = 0; i < 2 && !cheio; i++) { qL[i].multiplyQuaternions(qC, b.pernas[i].quaternion); qK[i].multiplyQuaternions(qL[i], b.joelhos[i].quaternion); qF[i].multiplyQuaternions(qK[i], b.pes[i].quaternion); qA[i].multiplyQuaternions(qP, b.bracos[i].quaternion); qE[i].multiplyQuaternions(qA[i], b.cotovelos[i].quaternion);
      if (al > .01) mao[i].set(0, CINTURA, 0).applyQuaternion(qC).add(c.position).add(v1.set(0, 1.405 - CINTURA, i ? .25 : -.25).applyQuaternion(qP)).add(v2.set(0, -.28, 0).applyQuaternion(qA[i])).add(v3.set(0, -.205, 0).applyQuaternion(qE[i])); // o punho que põe a palma onde ficava a luva do boneco antigo
      jRig[i].set(0, -COXA, 0).applyQuaternion(qL[i]); v1.set(0, -CANELA, 0).applyQuaternion(qK[i]); alvo[i].set(0, QUADRIL, i ? .095 : -.095).applyQuaternion(qC).add(c.position).add(jRig[i]).add(v1).add(d.dPe[i]); }
    for (let j = 0; j < d.J; j++) { const p = d.pai[j], q = W[j], s = d.lado[j], t = d.tipo[j]; if (cheio && (t === 0 || t >= 6)) { if (t === 6 || t === 7 || t === 11) os[j].scale.y = 1; continue; }
      if (p < 0) { q.multiplyQuaternions(qC, d.rq[j]); Pw[j].copy(d.rp[j]).applyQuaternion(qC).add(c.position); }
      else { Pw[j].copy(d.lp[j]).applyQuaternion(W[p]).add(Pw[p]);
        if (t === 0) q.multiplyQuaternions(W[p], d.lq[j]); else if (t === 1) q.multiplyQuaternions(qC, d.rq[j]); else if (t === 2) q.multiplyQuaternions(qT.slerpQuaternions(qC, qP, d.fat[j]), d.rq[j]); else if (t === 3) q.multiplyQuaternions(qP, d.rq[j]);
        else if (t === 4) q.multiplyQuaternions(qT.slerpQuaternions(qP, qR, .5), d.rq[j]); else if (t === 5) q.multiplyQuaternions(qR, d.rq[j]); else if (t === 10) q.multiplyQuaternions(qF[s], d.rq[j]);
        else if (t === 6 || t === 7 || t === 11) { q.multiplyQuaternions(t === 6 ? qA[s] : qE[s], d.rq[j]); os[j].scale.y = 1; if (al > .01) { // goleiro buscando a bola: a mão vai aonde ia a luva do boneco antigo
          if (t === 6) { const A1 = d.A1[s], A2 = d.A2[s], S = Pw[j]; v1.subVectors(mao[s], S); const dist = v1.length(); kB[s] = 1 + (lim(dist / (A1 + A2), 1, 1.4) - 1) * al; const L1 = A1 * kB[s], L2 = A2 * kB[s], dd = lim(dist, .05, L1 + L2 - 1e-4); v1.normalize();
            v2.set(0, -1, 0).applyQuaternion(qA[s]); v2.addScaledVector(v1, -v2.dot(v1)); if (v2.lengthSq() < 1e-6) { v2.set(-1, 0, 0).applyQuaternion(qP); v2.addScaledVector(v1, -v2.dot(v1)); } v2.normalize(); // o cotovelo dobra para o mesmo lado que o do boneco
            const aa = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, L1 * L1 - aa * aa)); v3.copy(v1).multiplyScalar(aa).addScaledVector(v2, hh).normalize(); v2.copy(BAIXO).applyQuaternion(qA[s]); qT.setFromUnitVectors(v2, v3); qT.multiply(qA[s]).multiply(d.rq[j]); q.slerp(qT, al); os[j].scale.y = kB[s]; }
          else if (t === 7) { Pw[j].copy(d.lp[j]).multiplyScalar(kB[s]).applyQuaternion(W[p]).add(Pw[p]); v1.subVectors(mao[s], Pw[j]).normalize(); v2.copy(BAIXO).applyQuaternion(qE[s]); qT.setFromUnitVectors(v2, v1); qT.multiply(qE[s]).multiply(d.rq[j]); q.slerp(qT, al); os[j].scale.y = kB[s]; }
          else { Pw[j].copy(d.lp[j]).multiplyScalar(kB[s]).applyQuaternion(W[p]).add(Pw[p]); q.slerp(qT.multiplyQuaternions(W[p], d.lq[j]), al); } } }
        else if (t === 8) { // coxa: acha o joelho (lei dos cossenos) na mesma direção para onde o joelho do boneco aponta
          const L1 = d.L1[s], L2 = d.L2[s], H = Pw[j]; v1.subVectors(alvo[s], H); const dd = lim(v1.length(), .05, L1 + L2 - 1e-4); v1.normalize(); v2.copy(jRig[s]).addScaledVector(v1, -jRig[s].dot(v1)); if (v2.lengthSq() < 1e-6) { v2.set(1, 0, 0).applyQuaternion(qL[s]); v2.addScaledVector(v1, -v2.dot(v1)); } v2.normalize();
          const aa = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, L1 * L1 - aa * aa)); v3.copy(v1).multiplyScalar(aa).addScaledVector(v2, hh).normalize(); v2.copy(BAIXO).applyQuaternion(qL[s]); qT.setFromUnitVectors(v2, v3); q.multiplyQuaternions(qT, qL[s]).multiply(d.rq[j]); }
        else if (t === 9) { v1.subVectors(alvo[s], Pw[j]).normalize(); v2.copy(BAIXO).applyQuaternion(qK[s]); qT.setFromUnitVectors(v2, v1); q.multiplyQuaternions(qT, qK[s]).multiply(d.rq[j]); } }
      os[j].position.copy(Pw[j]); os[j].quaternion.copy(q); }
    if (b.anim && b.anim.k > .002 && al <= .01 && clipes()) { this.misturarClipes(b); if (!this.cam || b.raiz.position.distanceToSquared(this.cam.position) < 1300) this.ancorar(b, true); } /* longe da câmera, alguns centímetros não aparecem */ else if (b.ancorado) this.ancorar(b, false); // sem animação, capacete, número e escudo voltam ao lugar
  },
  misturarClipes(b) { // a pose final de cada osso fica entre a do boneco (poses feitas no código) e a das animações, pelo peso k
    const d = b.dec, A = b.anim, os = b.mod, W = d.W, Pw = d.Pw, Wb = d.Wb, Pb = d.Pb, acc = { w: 0, chao: 0 }; AC.fill(0); AP.fill(0);
    for (const c of A.lista) somarClipe(c[0], c[1], c[2], acc); if (!(acc.w > 0)) return; const k = A.k, chao = acc.chao / acc.w, sl = CLI.slot;
    qY.copy(A.base); // a raiz das animações gira com o corpo do boneco (inclinação nas curvas) ou fica reta
    for (let j = 0; j < d.J; j++) { const p = d.pai[j], s = sl[j];
      if (s >= 0) { const o = s * 4; qX.set(AC[o], AC[o + 1], AC[o + 2], AC[o + 3]).normalize(); }
      if (p < 0) { if (s >= 0) qX.premultiply(qY); else qX.copy(W[j]); Wb[j].slerpQuaternions(W[j], qX, k); Pb[j].copy(Pw[j]); Pb[j].y -= b.corpo.position.y * k; } // a altura do quadril vem da animação
      else if (s < 0 && d.tipo[j] === 0) { Wb[j].multiplyQuaternions(Wb[p], d.lq[j]); Pb[j].copy(d.lp[j]).applyQuaternion(Wb[p]).add(Pb[p]); } // dedos: seguem a mão, sem conta a mais
      else { const ty = d.tipo[j], m = s < 0 ? 0 : j === CLI.mHead || j === CLI.mNeck ? k * .55 : b.pedeW > .01 && d.lado[j] === 1 && (ty === 6 || ty === 7 || ty === 11) ? k * (1 - b.pedeW) : k; let lp; // a cabeça guarda um pouco do olhar para a bola
        if (m > .999) lp = qX; else { lp = qZ.copy(W[p]).invert().multiply(W[j]); if (m > 0) lp.slerp(qX, m); } // giro do osso em relação ao pai: o da animação, o do boneco ou a mistura
        vP.copy(d.lp[j]); if (j === CLI.iPel) vP.lerp(vQ.set(AP[0], AP[1], AP[2]), k); // fora o quadril, a distância até o pai é fixa
        Wb[j].multiplyQuaternions(Wb[p], lp); Pb[j].copy(vP).applyQuaternion(Wb[p]).add(Pb[p]); if (j === CLI.iPel) Pb[j].y -= chao * k; }
      os[j].position.copy(Pb[j]); os[j].quaternion.copy(Wb[j]); }
  },
  boneco(a) { // a.papel: juiz, auxiliar, tecnico ou crianca; sem papel, é jogador
    const papel = a.papel, k = a.kit || this.kit[a.lado], gol = !papel && a.slot[0] === 'GOL', time = this.cfg[a.lado.toLowerCase()].time, h = [...String(a.cara || a.id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7), cam = gol ? k.gol : k.camisa, det = gol ? '#1a1f28' : k.detalhe, pad = gol || a.kit || k.camisa !== time.cor ? '' : V.padrao(time), cab = V.CABELO[a.j.cabelo || 0], crianca = papel === 'crianca', b = { raiz: new T.Group(), corpo: new T.Group(), gol, v: 0, f: h % 100 / 100, pe: h % 4 ? 1 : 0, h };
    const kk = { cam, det, meia: k.meia || (gol ? cam : h % 3 ? cam : det), pele: V.PELE[a.j.pele || 0], cab, estilo: crianca ? [0, 2, 3, 4, 5][h % 5] : h % 7, barba: !crianca && h % 4 === 1, gol, chut: !papel && this.chuteiraEu(a) || (a.j.chut && !papel ? a.j.chut : papel && !crianca ? '#15181d' : ['#15181d', '#f3f4f6', '#ff5a36', '#2fc4ff', '#d4f23c', '#ff4fa0'][h % 6]), pad, cal: k.calcao || '', longa: papel === 'tecnico' || papel === 'policial', porte: [.95, 1, 1, 1.06, 1.03][Math.floor(h / 7) % 5] }, ap = a.id !== 'mascote' && !crianca && WF.Aparencia ? WF.Aparencia.doBoneco(a, this.cfg) : null, mod = a.id !== 'mascote' && decodificar(this.tipoCorpo()); if (!papel) kk.chut2 = this.chuteiraEuCores(a); if (ap) this.aparencia(kk, ap); const rua = !ap && papel === 'tecnico' && (a.rua || /^p\d+$/.test(a.id) && this.cfg.casa.time.nome === 'Cidade') ? this.gentedaRua(kk, a, h) : null; const G = mod ? {} : this.corpo(kk); b.dec = mod || null; // o mascote continua de fantasia, feito à mão
    const por = (g, x, y, z, pai) => { const p = new T.Group(); if (g) { const m = new T.Mesh(g, this.mPessoa || this.mCorpo); m.castShadow = true; p.add(m); } p.position.set(x, y, z); pai.add(p); return p; }, eixo = (y, pai) => { const g = new T.Group(), d = new T.Group(); g.position.y = y; d.position.y = -y; g.add(d); pai.add(g); return [g, d]; };
    por(G.quadril, 0, 0, 0, b.corpo); const [tronco, peito] = eixo(CINTURA, b.corpo), [cabeca, rosto] = eixo(PESCOCO, peito); Object.assign(b, { tronco, peito, cabeca, rosto }); por(G.tronco, 0, 0, 0, peito); por(G.cabeca, 0, 0, 0, rosto); if (crianca) cabeca.scale.setScalar(1.28);
    b.pernas = [-.095, .095].map(z => por(G.coxa, 0, QUADRIL, z, b.corpo)); b.joelhos = b.pernas.map(p => por(G.canela, 0, -COXA, 0, p)); b.pes = b.joelhos.map(p => por(G.pe, 0, -CANELA, 0, p)); b.bracos = [-.25, .25].map(z => por(G.braco, 0, 1.405, z, peito)); b.cotovelos = b.bracos.map(p => por(G.ante, 0, -.28, 0, p));
    const tinta = V.contraste(cam); if (!papel) {
      const nome = a.j.nome.split(' ').pop().toUpperCase().slice(0, 12), n = this.faixaCorpo(a.id + gol, 256, 256, g => { g.scale(2, 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = cam; g.fillStyle = tinta; g.font = '800 84px Arial'; g.strokeText(a.j.num, 64, 80); g.fillText(a.j.num, 64, 80); g.font = '800 21px Arial'; g.strokeText(nome, 64, 18, 120); g.fillText(nome, 64, 18, 120); }); n.position.y = 1.21; n.userData.faixa = 'costas'; peito.add(n);
      const marca = time.patro && time.patro.camisa; if (marca) { const f = this.faixaCorpo(a.lado + gol + 'f', 256, 52, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = tinta; g.strokeStyle = cam; g.lineWidth = 8; g.font = '800 34px Arial'; const s = String(marca.nome || marca).toUpperCase(); g.strokeText(s, 128, 28, 246); g.fillText(s, 128, 28, 246); }, true); f.position.y = 1.25; f.userData.faixa = 'frente'; peito.add(f); }
    }
    if (a.id !== 'mascote' && !a.kit) { const e = new T.Mesh(this.gEsc = this.gEsc || this.guardar(new T.PlaneGeometry(.082, .094)), this.escudoMat(a.lado)); e.position.set(.157, 1.36, -.085); e.rotation.y = Math.PI / 2 + .24; e.userData.faixa = 'escudo'; peito.add(e); } // escudo no peito
    if (papel === 'auxiliar') { const { cil, caixa } = this.G, m = new T.Mesh(this.gBand = this.gBand || this.juntar([[cil(.012, .012, .5, 6), '#e8e8e8', 0, -.46], [caixa(.02, .24, .3), '#f5d21b', 0, -.56, .15], [caixa(.022, .12, .15), '#e0331f', 0, -.5, .075], [caixa(.022, .12, .15), '#e0331f', 0, -.62, .225]]), this.mCorpo); b.cotovelos[1].add(m); }
    if (papel === 'policial') { const { cil, caixa } = this.G, m = new T.Mesh(this.gBone = this.gBone || this.juntar([[cil(.105, .112, .075, 14), '#10203f', 0, 1.795], [caixa(.1, .014, .17), '#0b1730', .12, 1.765], [caixa(.012, .03, .03), '#f2c230', .11, 1.8]]), this.mCorpo); rosto.add(m); const n = this.faixaCorpo('policia', 128, 64, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '800 27px Arial'; g.fillText('POLÍCIA', 64, 34, 120); }); n.position.y = 1.29; n.userData.faixa = 'costas'; peito.add(n); }
    if (papel === 'juiz') { const m = b.cartao = new T.Mesh(this.gCard = this.gCard || this.guardar(new T.BoxGeometry(.012, .13, .09)), this.mCard = this.mCard || this.guardar(new T.MeshBasicMaterial({ color: 0xf2d21b }))); m.position.y = -.35; m.visible = false; b.cotovelos[1].add(m); }
    if (mod && ap && ap.vestir) { const r = ap.vestir, f = this.faixaCorpo('peito|' + [r.peito, r.camisa, r.cor2].join('|'), 384, 512, g => desenhoPeito(g, r)); f.userData.faixa = 'peito'; peito.add(f); }
    if (mod) { this.montarModelo(b, kk, crianca); if (ap || rua) this.acessorios(b, ap || rua); // número, patrocínio e escudo assentados no peito e nas costas do modelo
      for (const o of peito.children.slice()) { const f = o.userData.faixa; if (!f) continue; peito.remove(o); const m = new T.SkinnedMesh(estampa(mod, b.malhaCorpo.geometry, f, f === 'costas' ? Math.round((o.position.y - 1.21) * 100) / 100 : 0), this.matEstampa(o.material)); m.bind(b.malhaCorpo.skeleton, IDENT); m.boundingSphere = mod.esfera; m.renderOrder = 1; b.raiz.add(m); (b.estampas = b.estampas || []).push([m, f, f === 'costas' ? Math.round((o.position.y - 1.21) * 100) / 100 : 0]); }
      b.cotovelos[1].children.forEach(o => { o.position.y += .07; }); }
    b.raiz.add(b.corpo); b.raiz.scale.setScalar(ESCALA * (mod ? ESC_MOD[mod.mod] : 1) * (crianca ? .62 + h % 5 * .015 : ap && ap.altura ? ap.altura * .99 : .93 + Math.floor(h / 3) % 12 * .011)); this.s.add(b.raiz); if (mod) this.moverModelo(b); return b;
  },
  chuteiraEuCores(a) { try { const x = this.chuteiraEu(a) && WF.Acessorios.equipados(WF.UI.C).find(q => q.tipo === 'chuteira'), b = x && WF.Vitrine && WF.Vitrine.BOTAS[x.id]; return b ? b.d + '|' + b.s : ''; } catch (e) { return ''; } },
  aparencia(k, ap) { // troca o visual sorteado pelo que a pessoa montou (js/aparencia.js)
    if (ap.mao) k.mao = ap.mao; if (ap.so) return; Object.assign(k, { cab: ap.cab, pele: ap.pele, corte: ap.corte, bt: ap.barba, barba: ap.barba === 2, estilo: ap.corte.realista ? { short02: 0, short03: 2, short04: 1, afro01: 3 }[ap.corte.realista] : 6, porte: ap.porte }); if (ap.manga) k.pel2 = ap.manga;
    if (ap.vestir) { const r = ap.vestir; Object.assign(k, { cam: r.camisa, det: r.camisa, cal: r.calcao, meia: r.bermuda ? '#f2f2f0' : r.calcao, chut: r.sapato, longa: true, ml: !!r.manga, pl: !r.bermuda, pad: '' }); }
  },
  gentedaRua(k, a, h) { // quem conversa, vende ou passeia na cidade: homens e mulheres, manga curta ou comprida, calça ou bermuda, cabelos e acessórios variados
    const n = h * 7 + (h >> 4), fem = a.fem === undefined ? n % 2 === 1 : !!a.fem, bt = !fem && n % 5 === 1 ? 1 + n % 3 : 0; k.fem = fem; k.civil = !fem; k.ml = n % 3 === 0; k.pl = n % 4 !== 1; k.bt = bt; k.barba = false; k.chut = ['#f3f4f6', '#23262c', '#8a5a34', '#c8322c'][n % 4]; if (!k.pl) k.meia = '#f2f2f0';
    const c = fem ? [['short02', 'comprido'], ['short02', 'comprido'], ['short04', 'rabo'], ['short04', 'coque'], ['afro01', '']][(n >> 1) % 5] : [['short02', ''], ['short03', ''], ['short04', ''], ['afro01', '']][(n >> 1) % 4]; k.corte = { realista: c[0], classico: fem ? 'long' : 'buzzed' }; const usa = {}; if (n % 7 === 2) usa.oculos = ['#1b1f26', 2]; if (!fem && n % 6 === 3) usa.chapeu = [k.cam, 1]; if (fem && n % 2) usa.brinco = ['#e6c04a', 3]; return { extra: c[1], cab: k.cab, usa, leve: 1 };
  },
  acessorios(b, ap) { // peças presas aos ossos: medidas do corpo parado, com os braços abertos
    const d = b.dec, R = d.mod === 'realista', sk = b.malhaCorpo.skeleton, { cil, caixa } = this.G, bola = (r, x, y, z) => new T.SphereGeometry(r, 14, 10).scale(x || 1, y || 1, z || 1), anel = (r, f, n) => new T.TorusGeometry(r, f, 7, n || 26), u = ap.usa, cab = ap.cab;
    const por = (osso, v, mat) => { const j = d.nome.indexOf(osso), m = new T.Mesh(this.guardar(this.juntar(v)), mat || this.mPessoa || this.mCorpo); m.applyMatrix4(d.inv[j]); m.castShadow = !ap.leve; sk.bones[j].add(m); return m; }, g = (geo, ...giros) => { for (const [e, a] of giros) geo['rotate' + e](a); return geo; };
    const S = R ? 1 : 1.06, H = (x, y, z) => R ? [x, y, z] : [x * 1.04 - .013, (y - 1.546) * 1.06 + 1.579, z * 1.06], cabeca = []; const add = (geo, cor, x, y, z) => { geo.scale(S, S, S); cabeca.push([geo, cor, ...H(x, y, z)]); };
    const fio = (a, r0, y0, comp, gr, cor, abre) => { const q = g(new T.CylinderGeometry(gr, gr * .55, comp, 5), ['Z', Math.cos(a) * -(abre || .12)], ['X', Math.sin(a) * (abre || .12)]); add(q, cor, -.012 + Math.cos(a) * r0, y0 - comp / 2, Math.sin(a) * r0 * .92); };
    if (ap.extra === 'moicano') for (let i = 0; i < 18; i++) { const f = i / 17, a = mix(.8, 2.75, f), alt = .035 + Math.sin(f * Math.PI) * .03; add(g(new T.ConeGeometry(.019, alt * 2, 6), ['Z', a - Math.PI / 2]), cab, Math.cos(a) * .094 - .012, 1.56 + Math.sin(a) * .1, 0); }
    else if (ap.extra === 'coque') { add(bola(.036), cab, -.088, 1.63, 0); add(anel(.022, .007), '#20242c', -.07, 1.618, 0); } else if (ap.extra === 'rabo') { add(bola(.024), cab, -.1, 1.6, 0); for (let i = 0; i < 7; i++) add(bola(.024 - i * .0022, .8, 1.3, .9), cab, -.112 - Math.sin(i * .5) * .012, 1.585 - i * .026, 0); }
    else if (ap.extra === 'topete') { for (let i = 0; i < 9; i++) { const z = (i - 4) * .014; add(g(bola(.026, 1.25, 1, .7), ['Z', .5]), cab, .055 - Math.abs(i - 4) * .004, 1.655 - Math.abs(i - 4) * .005, z); } } else if (ap.extra === 'black') { add(bola(.116, .96, .92, 1), cab, -.03, 1.612, 0); for (let i = 0; i < 130; i++) { const a = i * 2.4, e = Math.acos(1 - (i + .5) / 130 * 1.4); add(new T.SphereGeometry(.0165, 7, 5), cab, -.03 + Math.sin(e) * Math.cos(a) * .109, 1.612 + Math.cos(e) * .104, Math.sin(e) * Math.sin(a) * .114); } }
    else if (ap.extra === 'trancas') { for (let i = 0; i < 9; i++) for (let k = 0; k < 13; k++) { const a = mix(.6, 2.6, k / 12); add(bola(.0075), cab, Math.cos(a) * .094 - .012, 1.553 + Math.sin(a) * .1 - Math.abs(i - 4) * .004 * (1 + Math.abs(i - 4) * .25), (i - 4) * .0165); } for (let i = 0; i < 15; i++) { const a = mix(1.75, 4.53, i / 14); fio(a, .08, 1.565, .16 + (i % 3) * .015, .007, cab, .05); } }
    else if (ap.extra === 'comprido') for (let k = ap.leve ? 1 : 0, n = ap.leve ? 22 : 44; k < 2; k++) for (let i = 0; i < n; i++) { const a = mix(1.5, 4.78, i / (n - 1)); fio(a, .076 + k * .008, 1.6 - k * .03, .17 + (i * 7 % 5) * .008, ap.leve ? .017 : .0095, k ? cab : '#' + new T.Color(cab).multiplyScalar(.8).getHexString(), .045); }
    if (u.fita) add(g(anel(.089, .006, 34).scale(1.09, .88, 2.3), ['X', Math.PI / 2], ['Z', .16]), u.fita, -.003, 1.592, 0);
    if (u.oculos) { const [c, t] = u.oculos, aro = t === 1 ? c : '#15181d'; for (const z of [.0315, -.0315]) { add(g(anel(.0195, .0028, 20).scale(1.12, .92, 1), ['Y', Math.PI / 2]), aro, .099, 1.546, z); if (t > 1) add(g(cil(.0195, .0195, .003, 18).scale(1, 1, 1.12), ['Z', Math.PI / 2]), c, .0995, 1.546, z); add(caixa(.105, .0045, .0035), aro, .046, 1.551, z > 0 ? .0755 : -.0755); add(caixa(.006, .0045, .022), aro, .096, 1.55, z > 0 ? .066 : -.066); } add(caixa(.005, .004, .022), aro, .102, 1.55, 0); }
    if (u.chapeu) { const [c, t] = u.chapeu, es = '#' + new T.Color(c).multiplyScalar(.72).getHexString(); if (t === 3) { add(new T.SphereGeometry(.1, 22, 12, 0, 6.29, 0, 1.62).scale(1.09, .88, .89), c, -.002, 1.583, 0); add(cil(.103, .101, .03, 28).scale(1.08, 1, .89), es, -.002, 1.59, 0); add(bola(.017), '#f2f2f0', -.01, 1.68, 0); } else { const s = t === 2 ? -1 : 1; add(new T.SphereGeometry(.1, 22, 12, 0, 6.29, 0, 1.57).scale(1.09, .84, .88), c, -.002, 1.587, 0); add(cil(.1015, .1015, .009, 28).scale(1.09, 1, .88), es, -.002, 1.59, 0); add(g(cil(.06, .063, .006, 24).scale(1.25, 1, 1.02), ['Z', -.12 * s]), es, s * .1 - .002, 1.587, 0); add(bola(.006), es, -.01, 1.672, 0); } }
    if (u.brinco) for (const z of [.0815, -.0815]) add(u.brinco[1] === 3 ? anel(.012, .0024, 16) : bola(.0065), u.brinco[0], -.004, u.brinco[1] === 3 ? 1.504 : 1.515, z); if (cabeca.length) por('Head', cabeca);
    if (u.cordao) { const [c, t] = u.cordao, y = R ? 1.41 : 1.432, x = R ? .012 : -.02, v = [[g(anel(R ? .072 : .08, .0038, 34), ['X', Math.PI / 2], ['Z', -.52]), c, x, y, 0]]; if (t === 3) v.push([caixa(.007, .028, .02), c, x + .074, y - .052, 0]); por('spine_03', v); }
    const px = R ? -.026 : -.061, py = R ? 1.319 : 1.353, pz = R ? .69 : .637, pr = R ? .031 : .033; if (u.pulso) por('lowerarm_r', [[g(cil(pr, pr + .002, .045, 18), ['X', Math.PI / 2]), u.pulso, px, py, pz - .015]]); if (u.relogio) por('lowerarm_l', [[g(cil(pr - .001, pr - .001, .017, 18), ['X', Math.PI / 2]), '#1b1f26', px, py, -pz], [g(cil(.02, .02, .012, 18)), u.relogio, px, py + pr, -pz], [g(cil(.015, .015, .014, 16)), '#f4f6f8', px, py + pr + .0005, -pz]]);
    if (u.faixa) por('upperarm_l', [[g(cil(.056, .054, .05, 18), ['X', Math.PI / 2]), u.faixa, px, py, R ? -.33 : -.3]]);
  },
  chuteiraEu(a) { // carreira de jogador: o seu jogador entra em campo com a chuteira equipada no Armário (js/acessorios.js)
    try { const A = WF.Acessorios, K = WF.Carreira, C = WF.UI && WF.UI.C; if (!A || !K || !K.eu || !C || !C.eu) return null; const eu = K.eu(C); if (!eu || (a.id !== eu.id && !(a.j && a.j.id === eu.id))) return null;
      const c = A.equipados(C).find(x => x.tipo === 'chuteira'); return c && /^#[0-9a-f]{6}$/i.test(c.cor) ? c.cor : null; } catch (e) { return null; }
  },
  tipoCorpo() { // "Jogadores" nas Opções: realistas, clássicos ou automático (realistas, menos no gráfico baixo); um tipo só por partida
    if (this.tipoMod) return this.tipoMod; const p = WF.Transmissao && WF.Transmissao.pref ? WF.Transmissao.pref('jogadores') : null;
    return this.tipoMod = p === 'classicos' ? 'classico' : p === 'realistas' ? 'realista' : this.nivel === 0 ? 'classico' : 'realista';
  },
  matEstampa(m) { // a mesma tinta das faixas, sem nada fora do retângulo da estampa
    const E = this.estamparias || (this.estamparias = new Map()); let x = E.get(m); if (x) return x; x = this.guardar(new T.MeshLambertMaterial({ map: m.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    x.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'if (vMapUv.x < 0.0 || vMapUv.x > 1.0 || vMapUv.y < 0.0 || vMapUv.y > 1.0) discard;\n#include <map_fragment>'); }; x.customProgramCacheKey = () => 'wfmEstampa'; E.set(m, x); return x;
  },
  detalhar(b) { // perto da câmera entra a malha lisa (quatro vezes mais triângulos); longe volta a leve. A estampa troca junto, para nunca descolar
    const d = b.dec; if (!d || d.mod !== 'realista' || this.nivel === 0 || !this.camV) return; const c = this.camV, x = b.raiz.position.distanceToSquared(c.position), z = (c.fov || 34) / 34, k = (this.r ? 18 : 10) * (b.lisa ? 1.15 : 1), perto = x * z * z < k * k && b.raiz.visible; if (!this.r) { const so = x < (b.semSomb ? 900 : 1100); if (so === !!b.semSomb) { b.semSomb = !so; b.raiz.traverse(m => { if (!m.isMesh) return; if (m.userData.somb === undefined) m.userData.somb = m.castShadow; m.castShadow = so && m.userData.somb; }); } } /* na cidade, a mais de 30 metros a sombra de cada pessoa mal aparece */ if (perto === !!b.lisa) return;
    if (perto && !b.malhaCorpo.geometry.userData.lisa) { if (this.tLisa === this.t && this.t) return; this.tLisa = this.t; } /* uma malha nova por quadro */ if (!b.grossa) b.grossa = b.malhaCorpo.geometry; b.lisa = perto; const g = b.malhaCorpo.geometry = perto ? alisar(b.grossa) : b.grossa; for (const [m, f, dy] of b.estampas || []) m.geometry = estampa(d, g, f, dy); },
  virar(b, al, dt) { const k = dt ? 1 - Math.exp(-dt * 20) : 1; b.ry = b.ry === undefined || !dt ? al : b.ry + volta(al - b.ry) * k; b.raiz.rotation.y = b.ry; },
  medirPasso(b, a, dt) { // velocidade para a frente e para o lado, em metros por segundo
    const c = Math.cos(a.dir), s = Math.sin(a.dir); let vx = a.vel * c, vy = a.vel * s; if (b.px !== undefined && dt > 0) { const dx = a.x - b.px, dy = a.y - b.py; if (Math.hypot(dx, dy) < Math.max(2, dt * 40)) { vx = dx / dt; vy = dy / dt; } else b.vf = undefined; } if (dt > 0 || b.px === undefined) { b.px = a.x; b.py = a.y; } else return;
    const f = vx * c + vy * s, l = vy * c - vx * s, k = b.vf === undefined ? 1 : 1 - Math.exp(-dt * 11), antes = b.vf || 0; if (b.vf === undefined) { b.vf = f; b.vl = l; b.ac = 0; } b.vf += (f - b.vf) * k; b.vl += (l - b.vl) * k; b.ac += (lim((b.vf - antes) / Math.max(dt, .008), -14, 14) - b.ac) * Math.min(1, dt * 6);
  },
  posar(b, a, t) {
    t = t || 0; if (b.junta && !(isFinite(b.cy) && isFinite(b.f))) { b.junta = null; b.cy = undefined; b.f = 0; b.vf = undefined; b.giro = 0; b.baixo = 0; } // um número inválido não pode apagar o boneco
    const dt = this.dtp || 0; this.medirPasso(b, a, dt); const esc = b.raiz.scale.y, vf = b.vf || 0, vl = b.vl || 0, real = Math.hypot(vf, vl), gira = Math.min(1.1, Math.abs(b.giro || 0) * .28), sp = Math.min(9.5, Math.max(real, gira)) / (esc / ESCALA), r = suave(2.1, 4, sp), z = suave(5.2, 8.2, sp), w = suave(.18, 1, sp), c = b.corpo, P = b.pernas, J = b.joelhos, F = b.pes, A = b.bracos, Q = b.cotovelos, R = b.tronco, N = b.cabeca, ar = Math.sin(t * 1.8 + b.h) * .5 + .5;
    const cad = Math.min(2.5, mix(.72 + .3 * sp, 1.08 + .12 * sp, r)); if (sp > .12) b.f = (b.f + dt * cad) % 1; if (this.donoBola === a && a.passo !== undefined && sp > 1.2 && !a.acao && !b.gol) { const alvo = ((a.passo / 6.2832 + .22 - b.pe * .5) % 1 + 1) % 1, d = ((alvo - b.f + 1.5) % 1) - .5; b.f = (b.f + d * Math.min(1, dt * 5) + 1) % 1; } const st = mix(.6, mix(.42, .31, z), r), D = Math.min(1.25, sp / ESCALA * st / cad), frente = real > .15 ? vf / real : 1, lado = real > .15 ? vl / real : 0, u0 = b.f, gk = b.gol && !a.acao && sp < 2.4, pronto = !a.papel && !a.acao && sp < 1.4 && this.olho && Math.hypot(this.olho.x - a.x, this.olho.y - a.y) < 16 ? 1 : 0;
    b.baixo = (b.baixo || 0) + ((gk ? .1 : pronto ? .035 : 0) - (b.baixo || 0)) * Math.min(1, dt * 6 || 1);
    b.raiz.position.set(a.x - 52.5, a.alt || 0, a.y - 34); if (b.gol && a.acao && ['mergulha', 'levanta', 'defende'].includes(a.acao)) { if (b.ry === undefined) b.ry = -a.dir; } else if (b.gol) this.virar(b, -a.dir, dt); else b.raiz.rotation.y = -a.dir; b.raiz.visible = !(a.alt < -9); if (!b.raiz.visible) return;
    const onda = Math.cos(4 * Math.PI * (u0 - st / 2)), baixa = mix(.012 + .006 * ar, mix(.032, .062, r) + .012 * z, w) + b.baixo; c.position.set(0, -baixa + w * onda * mix(.014, -.03, r), 0); c.rotation.set(w * Math.sin(2 * Math.PI * u0) * mix(.035, .02, r), 0, 0);
    // pernas: escolhe onde o pé deve estar e dobra o joelho para chegar lá
    for (const i of [0, 1]) {
      const u = (u0 + i * .5) % 1; let q, h, tomb; if (u < st) { const k = u / st, sai = Math.max(0, (k - .55) / .45); q = .5 - k; h = .1 * sai * sai * (1 + .4 * r); tomb = k < .18 ? .24 * (1 - k / .18) * (1 - z) : -.85 * Math.pow(sai, 1.4); } else { const k = (u - st) / (1 - st); q = -.5 + k * k * (3 - 2 * k) + .13 * Math.sin(Math.PI * k) * k; h = mix(.1, mix(.33, .5, z), r) * Math.sin(Math.PI * Math.pow(k, .78)) + .1 * (1 - k) * (1 - k) * (1 - k); tomb = mix(-.85, .24 * (1 - z), suave(0, .9, k)); }
      const abre = (gk ? .13 : .035 + b.baixo * 1.6) * (i ? 1 : -1), px = mix(i ? -.035 : .055, q * D * frente - .05 * z, w), pz = mix(abre, q * D * lado * .85 + (i ? -.03 : .03) * r * (1 - Math.abs(lado)), w), py = .077 + h * w - (QUADRIL + c.position.y);
      const d = lim(Math.hypot(px, Math.hypot(py, pz)), .3, COXA + CANELA - .002), jo = Math.PI - Math.acos(lim((COXA * COXA + CANELA * CANELA - d * d) / (2 * COXA * CANELA), -1, 1)), co = Math.atan2(px, Math.hypot(py, pz)) + Math.acos(lim((COXA * COXA + d * d - CANELA * CANELA) / (2 * COXA * d), -1, 1));
      P[i].rotation.set(-Math.atan2(pz, -py), 0, co); J[i].rotation.set(0, 0, -jo); F[i].rotation.set(0, 0, lim(tomb * w - co + jo, -1.15, .7));
    }
    // tronco, cabeça e braços giram ao contrário das pernas
    const vai = Math.cos(2 * Math.PI * u0), inc = .03 * w + .1 * r + .11 * z + lim((b.ac || 0) * .02, -.16, .16) * w * frente + b.baixo * 2.2; R.rotation.set(-c.rotation.x * .8, vai * w * mix(.1, .24, r), -inc);
    let olha = 0, desce = 0; if (this.olho && a.olha !== false) { const dx = this.olho.x - a.x, dy = this.olho.y - a.y, al = volta(Math.atan2(dy, dx) - a.dir), d = Math.hypot(dx, dy); if (Math.abs(al) < 2.4) olha = -lim(al, -1.05, 1.05) * .8; desce = d < 3.5 ? -.38 * (1 - d / 3.5) : 0; }
    N.rotation.set(0, olha - R.rotation.y * .9, inc * .7 + desce);
    const braco = (i, x, zz, q, y) => { A[i].rotation.set(x, 0, zz); Q[i].rotation.set(0, y === undefined ? (i ? .3 : -.3) : y, q); }, perna = (i, q, j, x, p) => { P[i].rotation.set(x === undefined ? (i ? -.04 : .04) : x, 0, q); J[i].rotation.set(0, 0, j); F[i].rotation.set(0, 0, p === undefined ? lim(-(q + j) * .75, -.9, .6) : p); }, amp = mix(.34, mix(.62, .98, z), r);
    for (const i of [0, 1]) { const v = (i ? vai : -vai), g = v * amp * w - .12 * r * w; braco(i, (i ? -1 : 1) * (.12 + .05 * r + .02 * ar + b.baixo * 1.5), g + .05 * (1 - w) + b.baixo * 3.2, mix(.2 + b.baixo * 5, mix(.35, 1.38 + .3 * v, r), w)); }
    if (gk) { braco(0, .34, .4, .85); braco(1, -.34, .4, .85); c.position.y += Math.abs(Math.sin(t * 3)) * .012; }
    const B = b.gol && this.bolaJogo, tem = B && B.z > .45 && B.z < 1.75 && Math.hypot(B.x - a.x, B.y - a.y) < .95 && Math.hypot(B.vx || 0, B.vy || 0) < 1; if (tem && !a.acao) { this.maos(b, B, braco, 1); N.rotation.z -= .12; } // bola nas mãos
    const perdeu = !a.acao && !b.gol && this.perdeu && a.id === this.perdeu.id && this.t > this.perdeu.de && this.t < this.perdeu.ate, ac = perdeu ? 'cabeca' : a.acao, ta = perdeu ? this.t - this.perdeu.de : a.ta, id = b.h, pe = b.pe, o = 1 - pe, s = pe ? 1 : -1, dom = this.relJogo !== undefined && a.tDom !== undefined ? this.relJogo - a.tDom : 9;
    const zd = a.zDom || 0, tipoD = zd > 1.55 ? 'cabeca' : zd > 1 ? 'peito' : zd > .42 ? 'coxa' : 'pe', durD = tipoD === 'pe' ? .34 : .5, domina = !ac && !b.gol && this.donoBola === a && dom >= 0 && dom < durD;
    if (domina) { const q = Math.sin(Math.PI * dom / durD); // domínio: o corpo vai ao encontro da bola na altura em que ela chega e amortece
      if (tipoD === 'peito') { R.rotation.z += .42 * q; N.rotation.z = -.42 * q; c.position.y -= .05 * q; braco(0, 1.05 * q + .1, -.15 * q + .05, .45); braco(1, -1.05 * q - .1, -.15 * q + .05, .45); perna(0, .18 * q, -.4 * q - .06); perna(1, .1 * q, -.34 * q - .06); } // peito estufado, tronco para trás, olho na bola
      else if (tipoD === 'coxa') { perna(pe, 1.3 * q - .05, -1.45 * q - .1, undefined, -.3 * q); perna(o, -.06, -.22 * q - .08); R.rotation.z -= .05 * q; N.rotation.z = -.45 * q; braco(o, (o ? -1 : 1) * .6 * q, .4, .5); braco(pe, (pe ? -1 : 1) * .45 * q, .3, .4); c.position.y -= .03 * q; } // a coxa sobe e recua com a bola
      else if (tipoD === 'cabeca') { const h = Math.sin(Math.PI * lim(dom / .32, 0, 1)); c.position.y += .16 * h; N.rotation.z = mix(.35, -.25, suave(.05, .25, dom)) * q; R.rotation.z += .12 * q; braco(0, .5 * q + .1, .6, .7); braco(1, -.5 * q - .1, .6, .7); perna(0, .2 * h, -.5 * h - .06); perna(1, .1 * h, -.4 * h - .06); } // ajeita de cabeça
      else { perna(pe, .5 * q - .05, -.55 * q - .1, undefined, -.35 * q); R.rotation.z -= .1 * q; N.rotation.z += .3 * q; braco(o, (o ? -1 : 1) * .55 * q, .35, .5); } } // no pé
    b.pedeW = (b.pedeW || 0) + ((a.pede && !ac && !b.gol && !a.papel ? 1 : 0) - (b.pedeW || 0)) * (dt > 0 ? Math.min(1, dt * 7) : 1); if (a.pede) b.pedeT = a.pede;
    if (b.pedeW > .01 && !ac && !b.gol) { const w = b.pedeW, P0 = PEDE_BRACO[b.pedeT] || PEDE_BRACO.pe, Aq = A[1].rotation, Qq = Q[1].rotation, onda = b.pedeT === 'cruza' || b.pedeT === 'pe' ? Math.sin(t * 7 + id) * (b.pedeT === 'cruza' ? .28 : .1) : 0; // pede a bola: braço no alto, apontando para onde quer
      Aq.set(mix(Aq.x, P0[0], w), Aq.y, mix(Aq.z, P0[1] + onda, w)); Qq.set(Qq.x, mix(Qq.y, 0, w), mix(Qq.z, P0[2], w)); N.rotation.z += .1 * w; }
    if (ac === 'chuta') { // corpo abre, perna passa e o braço contrário equilibra
      const q = lim(ta / .5, 0, 1), f = a.forca === undefined ? .85 : a.forca, sobe = suave(0, .42, q), fim = suave(.5, 1, q), alto = sobe * (1 - fim); perna(pe, -.25 + (1.15 + .6 * f) * alto - .05 * fim, -.62 * (1 - sobe) - .5 * fim - .08, undefined, -.5 * (1 - fim)); perna(o, -.08 - .25 * alto, -.22 - .12 * alto, undefined, -.25 * alto * f);
      c.position.y = -.03 + .07 * Math.sin(Math.PI * q) * f; c.rotation.x = -s * .17 * (1 - fim) * f; R.rotation.set(0, s * mix(.42, -.5, sobe) * (1 - fim) * f, mix(.1, -.32, sobe) * f * (1 - fim * .7)); braco(o, -s * -1.15 * (1 - fim * .7) * f - s * -.12, mix(-.5, 1.05, sobe) * f, .35); braco(pe, -s * .5, mix(.3, -.95, sobe) * f, .3); N.rotation.set(0, -R.rotation.y * .7, -.3 * (1 - fim)); const vo = (a.zDom || 0) > .45 && dom >= 0 && dom < .7 ? lim(((a.zDom || 0) - .3) / .9, 0, 1) : 0; if (vo) { P[pe].rotation.z += .85 * vo * alto; c.rotation.x -= s * .38 * vo * alto; c.position.y += .04 * vo * alto; }
    } else if (ac === 'cabeceia') { const pu = a.pulo === undefined ? .75 : a.pulo, sb = Math.sin(Math.PI * lim(ta / .46, 0, 1)), ag = ta < .08 ? Math.sin(Math.PI * ta / .08) * .5 : 0, g = suave(.15, .27, ta), fim = suave(.34, .6, ta); c.position.y = sb * (.22 + .42 * pu) - .06 * ag; R.rotation.set(0, 0, mix(.4, -.55, g) * (1 - fim)); N.rotation.set(0, 0, mix(.38, -.5, g) * (1 - fim * .7)); perna(0, mix(-.45, .35, g) * sb + .3 * ag, -1.2 * sb - .35 * ag - .05, .12, -.6 * sb); perna(1, mix(-.3, .15, g) * sb + .3 * ag, -1 * sb - .35 * ag - .05, -.12, -.6 * sb); braco(0, 1.15, mix(.45, -.35, g), .8); braco(1, -1.15, mix(.45, -.35, g), .8); }
    else if (ac === 'pegaAlto' || ac === 'soca') { const sobe = lim(((a.zPega || 2) - 1.85) / 1.1, 0, .6), q = Math.sin(Math.PI * lim(ta / .55, 0, 1)), e = suave(0, .12, ta); c.position.y = sobe * q + .02; perna(0, .55 * q, -.9 * q - .05, .1, -.4 * q); perna(1, -.1 * q, -.35 * q - .05, -.1, -.3 * q); R.rotation.z = .1 * q; N.rotation.z = .3 * q; // goleiro sobe na bola alta: agarra lá em cima ou soca
      if (ac === 'soca') { braco(1, -.15, mix(1.2, 2.9, e), mix(1.4, .05, e), 0); braco(0, .25, 1.4, .9); } else if (B && Math.hypot(B.x - a.x, B.y - a.y) < 2.2) this.maos(b, B, braco, Math.min(1, ta * 6)); else { braco(0, .14, 2.8 * e, .25); braco(1, -.14, 2.8 * e, .25); } }
    else if (ac === 'comemora' && this.festaGol(a, b, sp, ta, { braco, perna, c, R, N })) { /* artilheiro e abraço em grupo */ }
    else if (ac === 'cabeca') { const e = suave(0, .3, ta); braco(0, .45, .1 + 2.3 * e, 1.8 * e, -.7 * e); braco(1, -.45, .1 + 2.3 * e, 1.8 * e, .7 * e); N.rotation.z = .35 * e; R.rotation.z = .06 * e; } // perdeu a chance: mãos na cabeça
    else if (ac === 'comemora') {
      const q = Math.abs(Math.sin(ta * 5.6 + id)), n = id % 5; if (sp > 1.6) { if (n < 2) { braco(0, 1.5, .1, .05, 0); braco(1, -1.5, .1, .05, 0); c.rotation.x = Math.sin(ta * 2.4) * .24; } else if (n === 2) braco(1, -.2, 2.9, .1, 0); else { braco(0, .35, 2.6 + q * .3, .5); braco(1, -.35, 2.6 + q * .3, .5); } N.rotation.z = .25; }
      else if (n === 0) { c.position.y = q * .34; perna(0, .35 * q, -.95 * q - .1); perna(1, .2 * q, -.95 * q - .1); braco(1, -.25, 2.75 - q * .5, .9 - q * .7); braco(0, .2, .5, 1.5); } // soco no ar
      else if (n === 1) { c.position.y = -.03; R.rotation.z = .16; N.rotation.z = .28; braco(0, 1.45, .25, .12, 0); braco(1, -1.45, .25, .12, 0); } // braços abertos
      else if (n === 2) { c.position.y = -QUADRIL + .5; perna(0, .15, -1.6, undefined, -1); perna(1, .15, -1.6, undefined, -1); R.rotation.z = .3; N.rotation.z = .3; braco(0, .7, 2.2, .4); braco(1, -.7, 2.2, .4); } // de joelhos
      else if (n === 3) { braco(0, .16, 2.95, .05, 0); braco(1, -.16, 2.95, .05, 0); N.rotation.z = .5; R.rotation.z = .08; } // aponta para o céu
      else { c.position.y = q * .4; perna(0, .1, -.9 * q - .1); perna(1, .1, -.9 * q - .1); braco(0, .45, 2.7, .3); braco(1, -.45, 2.7, .3); }
    } else if (a.vei && (ac === 'senta' || ac === 'pilota')) this.conduzir(b, a, { braco, perna, c, R, N, t });
    else if (ac === 'senta' || ac === 'pilota') { // dirigindo (mãos no volante) ou pilotando a moto (mãos no guidão); o quadril fica na altura da raiz
      const moto = ac === 'pilota', vira = lim(a.volante || 0, -1, 1); c.position.set(0, -QUADRIL + .02, 0); c.rotation.set(0, 0, 0); perna(0, moto ? 1.05 : 1.5, moto ? -1.45 : -1.55, moto ? .2 : .1, moto ? .35 : .1); perna(1, moto ? 1.05 : 1.5, moto ? -1.45 : -1.55, moto ? -.2 : -.1, moto ? .35 : .1);
      R.rotation.set(vira * .08, 0, moto ? -.32 : .08); N.rotation.set(0, -vira * .25, moto ? .22 : -.02); braco(0, .2 + vira * .25, moto ? 1.25 : 1.05, moto ? .35 : .75); braco(1, -.2 + vira * .25, moto ? 1.25 : 1.05, moto ? .35 : .75);
    } else if (ac === 'hino') { R.rotation.set(0, 0, .02); N.rotation.set(0, Math.sin(t * .4 + id) * .06, .08 + Math.sin(t * 2.1 + id) * .015); braco(0, .1, .03, .08); braco(1, -.12, .5, 1.95, 1.15); } // mão no peito
    else if (ac === 'sentido') { R.rotation.set(0, 0, .02); N.rotation.set(0, Math.sin(t * .35 + id) * .1, .05); braco(0, .1, .03, .1); braco(1, -.1, .03, .1); }
    else if (ac === 'abraco') { braco(0, 1.45, .1, .35); braco(1, -1.45, .1, .35); R.rotation.x = Math.sin(t * 1.4) * .03; }
    else if (ac === 'danca') { const q = Math.sin(ta * 5); c.position.y = Math.abs(q) * .13 - .03; c.rotation.y = Math.sin(ta * 2.5) * .5; R.rotation.set(q * .2, q * .25, -.05); braco(0, 1.9 + q * .6, .3, .6); braco(1, -1.9 + q * .6, .3, .6); perna(0, .35 * Math.max(0, q), -.7 * Math.max(0, q) - .1); perna(1, .35 * Math.max(0, -q), -.7 * Math.max(0, -q) - .1); }
    else if (ac === 'lamenta') { const n = id % 4; if (n < 2) { R.rotation.z = -.14; N.rotation.set(0, 0, n ? .25 : -.3); braco(0, .45, 2.3, 1.75, -.7); braco(1, -.45, 2.3, 1.75, .7); } else if (n === 2) { R.rotation.z = -.2; N.rotation.set(0, 0, -.45); braco(0, .62, -.25, 1.2, -1.2); braco(1, -.62, -.25, 1.2, 1.2); } else { c.position.y = -.28; perna(0, .85, -1.35); perna(1, .85, -1.35); R.rotation.z = -.62; N.rotation.set(0, 0, -.3); braco(0, .12, .85, .3); braco(1, -.12, .85, .3); } }
    else if (ac === 'empurra') { const q = Math.sin(ta * 7 + id * 1.7); R.rotation.set(0, q * .12, -.2 - .12 * q); c.position.x = .07 * q; braco(0, .1, 1.45 + .25 * q, .35 - .3 * q); braco(1, -.1, 1.45 - .25 * q, .35 + .3 * q); perna(0, .4, -.45); perna(1, -.42, -.15); N.rotation.set(0, 0, .1); }
    else if (ac === 'segura' || ac === 'ergue') { const q = ac === 'ergue' ? lim(ta * 1.6, 0, 1) : 0, e = q * q * (3 - 2 * q); braco(0, .12, 1.05 + 1.95 * e, .55 - .5 * e); braco(1, -.12, 1.05 + 1.95 * e, .55 - .5 * e); R.rotation.set(0, 0, .06 * e); N.rotation.set(0, 0, .4 * e - .15 * (1 - e)); c.position.y = e * Math.abs(Math.sin(ta * 3.2)) * .1; if (this.trofeu) { if (this.trofeu.parent !== c) c.add(this.trofeu); this.trofeu.scale.setScalar(.6); this.trofeu.position.set(.42 - .36 * e, 1.02 + .88 * e, 0); this.trofeu.rotation.y = Math.PI / 2; } }
    else if (ac === 'lateral') { const e = suave(.1, .5, ta), BL = this.bolaJogo; braco(0, .13, 3.05 * e, .7 * e + .1, 0); braco(1, -.13, 3.05 * e, .7 * e + .1, 0); if (BL && Math.hypot(BL.x - a.x, BL.y - a.y) < 1.3) this.maos(b, BL, braco, suave(.02, .16, ta), .12); R.rotation.set(0, 0, mix(-.3, .2, e)); N.rotation.set(0, Math.sin(t * 1.6 + id) * .22 * e, .02); perna(0, .2, -.16); perna(1, -.28, -.18, undefined, -.2); } // lateral: bola nas mãos, acima da cabeça
    else if (ac === 'carrinho') { const q = suave(0, .22, ta), v = suave(.62, .95, ta); c.rotation.set(.22 * q, 0, 1.36 * q * (1 - v)); c.position.y = .1 * q * (1 - v); R.rotation.set(0, 0, -.62 * q); N.rotation.set(0, 0, -.35 * q); perna(pe, .22 * q, -.08, undefined, -.2); perna(o, .85 * q, -1.75 * q, undefined, -.3); braco(o, -s * -.7, -.9 * q, .25); braco(pe, -s * .9, .6 * q, .5); } // desliza e se levanta
    else if (ac === 'caido') { const q = suave(0, .75, ta); c.rotation.set((id % 2 ? 1 : -1) * 2.7 * q, 0, -1.48 * suave(0, .2, ta)); c.position.y = .17; R.rotation.z = -.25; perna(0, .3 + .9 * q, -.5 - 1.1 * q); perna(1, .1, -.3); braco(0, .4, 1.1, 1.1); braco(1, -.4, mix(2.2, 1, q), .8); N.rotation.set(0, 0, -.2); } // rola e segura a perna
    else if (ac === 'mergulha') { // deita para o lado do chute
      const esq = a.x < 52.5; this.virar(b, esq ? 0 : Math.PI, dt); const S = a.salto, vq = S && S.v || 4.5, q = Math.min(1, ta * vq), K = S ? GK.corpo(S) : { ang: 1.35, sobe: .7 }, cai = lim((ta - 1 / vq) * 2.6, 0, 1), l = (esq ? 1 : -1) * (S ? S.s : a.lado_m); // as luvas chegam ao ponto onde a bola passa
      c.rotation.set(l * (K.ang + (1.5 - K.ang) * cai) * q, 0, 0); c.position.y = (K.sobe / ESCALA * q) * (1 - cai * cai) + .16 * q * (.3 + .7 * cai); if (S && S.gy !== undefined) b.raiz.position.z = a.y + (K.y - a.y) * q - 34; const imp = Math.sin(Math.PI * lim(ta * vq * 1.6, 0, 1)), B2 = this.bolaJogo, junto = B2 ? Math.hypot(B2.x - a.x, B2.y - a.y, B2.z) : 9; R.rotation.set(l * .12 * q, -l * .22 * q, -.08 * q - .22 * cai * (junto < 3 ? 1 : .4)); N.rotation.set(-l * .22 * q, 0, .1); c.position.y -= .12 * imp * (1 - q);
      braco(0, -2.8 * q, .25 * q, .12, 0); braco(1, 2.8 * q, .25 * q, .12, 0); if (B2 && junto < 4.2) this.maos(b, B2, braco, suave(.25, .95, q) * (junto < 3.3 ? 1 : (4.2 - junto) / .9), .11); /* as luvas procuram a bola */ const ba = l > 0 ? 0 : 1; perna(ba, mix(.35, .95, imp) * q + .25 * cai, -1.25 * q - .35 * cai, undefined, -.5); perna(1 - ba, -.12 * q + .35 * cai, -.18 - .7 * cai, (l > 0 ? -1 : 1) * .12 * q, -.6);
    } else if (ac === 'levanta') { // sai do chão: apoia, ajoelha e fica de pé
      const l = (a.x < 52.5 ? 1 : -1) * (a.salto ? a.salto.s : a.lado_m), q = suave(0, .8, ta), m = Math.sin(Math.PI * q); this.virar(b, a.x < 52.5 ? 0 : Math.PI, dt); c.rotation.set(l * 1.5 * (1 - q) * (1 - .25 * m), 0, -.12 * m); c.position.y = .16 * (1 - q) - .34 * m; R.rotation.set(0, 0, -.45 * m - .22 * (1 - q)); N.rotation.set(0, 0, .25 * m);
      perna(0, mix(.35, 0, q) + 1.0 * m, -.7 * (1 - q) - 1.55 * m); perna(1, mix(.35, 0, q) + .45 * m, -.7 * (1 - q) - 1.3 * m); if (B && Math.hypot(B.x - a.x, B.y - a.y) < 2.6 && Math.hypot(B.vx || 0, B.vy || 0) < 1) this.maos(b, B, braco, 1); else { braco(l > 0 ? 1 : 0, (l > 0 ? -1 : 1) * .5, .35, .25); braco(l > 0 ? 0 : 1, (l > 0 ? 1 : -1) * .35, .7, .8); }
    } else if (ac === 'defende') { // bola em cima dele: fecha os braços na altura dela
      const esq = a.x < 52.5, alt = (tem ? B.z : a.salto ? a.salto.z : 1.2) / ESCALA, q = Math.min(1, ta * 6), ab = Math.max(0, .95 - alt); this.virar(b, esq ? 0 : Math.PI, dt); const g = lim(1.57 + (alt - (tem ? 1.45 : 1.35) + ab * .5) * 1.5, .15, 2.9) * q; c.position.y = alt > 1.75 ? (alt - 1.75) * q : -ab * .42 * q; c.rotation.set(0, 0, -ab * .55 * q); R.rotation.set(0, 0, 0); N.rotation.set(0, 0, 0); braco(0, .14, g, .25); braco(1, -.14, g, .25); if (B && Math.hypot(B.x - a.x, B.y - a.y) < 2.4) this.maos(b, B, braco, q); N.rotation.z = lim((alt - 1.3) * .6, -.45, .4); perna(0, .6 * ab * q, -1.5 * ab * q - .1); perna(1, -.2 * ab * q, -1.2 * ab * q - .1);
    } else if (ac) (POSES[ac] || (() => {}))({ braco, perna, c, R, N, A, Q, ta, t, id, a, b, vai, w, s, q: Math.sin(ta * 2 + id) });
    if (!ac && a.ginga) { // fintas: cada uma mexe quadril, pernas e ombros do seu jeito
      const q = a.tg, l = a.gs || 1, f = Math.max(0, 1 - q / .6), on = Math.sin(q * 15);
      if (a.ginga === 'corte') { R.rotation.x = l * .34 * f; c.rotation.x = -l * .3 * f; perna(l > 0 ? 1 : 0, .55 * f, -.4, l * -.42 * f); }
      else if (a.ginga === 'pedalada') { const i = on > 0 ? 0 : 1, m = Math.abs(on); perna(i, .75 * m, -.35 * m - .15, (i ? -1 : 1) * .62 * m); perna(1 - i, -.12, -.3); R.rotation.x = (i ? -1 : 1) * .26 * m; c.position.y = -.05; braco(0, .9, .3 * on, .5); braco(1, -.9, -.3 * on, .5); }
      else if (a.ginga === 'roleta') { c.rotation.y = l * Math.PI * 2 * Math.min(1, q / .5); braco(0, 1.1, .2, .4); braco(1, -1.1, .2, .4); perna(0, .35, -.7); perna(1, -.2, -.3); }
      else if (a.ginga === 'elastico') { const m = Math.sin(Math.min(1, q / .42) * Math.PI * 2); perna(pe, .6, -.4, m * .62); perna(o, -.2, -.35); R.rotation.x = -m * .3; c.rotation.x = m * .16; }
      else if (a.ginga === 'caneta') { R.rotation.z = -.22 * f; perna(pe, .95 * f, -.2); c.rotation.x = l * .22 * Math.sin(Math.min(1, q / .4) * Math.PI); }
    }
    if (b.cartao) b.cartao.visible = ac === 'cartao';
    this.suavizar(b, a); if (b.mod) { this.animar(b, a, ac, ta, sp, frente, dt, t, domina); this.moverModelo(b); this.detalhar(b); }
  },
  maos(b, B, braco, peso, abre) { // leva as duas luvas até a bola, dobrando o cotovelo: vale em pé, no salto e no chão
    b.alc = Math.max(b.alc || 0, peso === undefined ? 1 : peso); // o modelo, de braço mais curto, usa isto para a mão chegar à bola
    const v = this.vMao = this.vMao || new T.Vector3(), m = this.mMao = this.mMao || new T.Matrix4(), BR = .28, AN = .3; b.peito.updateWorldMatrix(true, false); m.copy(b.peito.matrixWorld).invert(); v.set(B.x - 52.5, .155 + B.z, B.y - 34).applyMatrix4(m);
    for (const i of [0, 1]) { const l = i ? 1 : -1, x = v.x - .02, y = v.y - 1.405, z = v.z + l * (abre || .1) - l * .25, r = lim(Math.hypot(x, y, z), .12, BR + AN - .004), e = Math.PI - Math.acos(lim((BR * BR + AN * AN - r * r) / (2 * BR * AN), -1, 1)), d = Math.hypot(x, y, z) || 1, s = Math.asin(lim(x / d, -1, 1)), cima = y > 0, psi = cima ? Math.PI - s : s, phi = cima ? Math.atan2(z, y) : Math.atan2(-z, -y), th = psi - Math.acos(lim((BR * BR + r * r - AN * AN) / (2 * BR * r), -1, 1));
      const A = b.bracos[i].rotation, p = peso === undefined ? 1 : peso; braco(i, A.x + volta(phi - A.x) * p, mix(A.z, th, p), mix(b.cotovelos[i].rotation.z, e, p), 0); }
  },
  // mundo aberto: conduz de verdade. a.vei = { moto, maos: [ponto, ponto], pes, lean (inclinação), vira, corre 0-1, freia 0-1, mont 0-1 (subindo ou descendo), estilo, deita, treme }
  maoEm(b, i, alvo, peso) { const v = this.vMao = this.vMao || new T.Vector3(), m = this.mMao = this.mMao || new T.Matrix4(), BR = .28, AN = .3, l = i ? 1 : -1; b.alc = Math.max(b.alc || 0, peso); b.peito.updateWorldMatrix(true, false); m.copy(b.peito.matrixWorld).invert(); v.copy(alvo).applyMatrix4(m);
    const x = v.x, y = v.y - 1.405, z = v.z - l * .25, d = Math.hypot(x, y, z) || 1, r = lim(d, .12, BR + AN - .004), e = Math.PI - Math.acos(lim((BR * BR + AN * AN - r * r) / (2 * BR * AN), -1, 1)), th = Math.acos(lim(-y / d, -1, 1)) - Math.acos(lim((BR * BR + r * r - AN * AN) / (2 * BR * r), -1, 1)), yy = lim(Math.atan2(-z, Math.max(.05, x)), -1.3, 1.3), A = b.bracos[i].rotation, Q = b.cotovelos[i].rotation; A.set(mix(A.x, 0, peso), mix(A.y, yy, peso), mix(A.z, th, peso)); Q.set(0, mix(Q.y, 0, peso), mix(Q.z, e, peso)); },
  peEm(b, i, alvo, peso, ponta) { const v = this.vMao = this.vMao || new T.Vector3(), m = this.mMao = this.mMao || new T.Matrix4(), l = i ? 1 : -1; b.corpo.updateWorldMatrix(true, false); m.copy(b.corpo.matrixWorld).invert(); v.copy(alvo).applyMatrix4(m); const px = v.x, py = v.y - QUADRIL, pz = v.z - l * .095, d = lim(Math.hypot(px, py, pz), .3, COXA + CANELA - .004), jo = Math.PI - Math.acos(lim((COXA * COXA + CANELA * CANELA - d * d) / (2 * COXA * CANELA), -1, 1)), co = Math.atan2(px, Math.hypot(py, pz)) + Math.acos(lim((COXA * COXA + d * d - CANELA * CANELA) / (2 * COXA * d), -1, 1)), P = b.pernas[i].rotation, J = b.joelhos[i].rotation, F = b.pes[i].rotation;
    P.set(mix(P.x, -Math.atan2(pz, -py), peso), 0, mix(P.z, co, peso)); J.set(0, 0, mix(J.z, -jo, peso)); F.set(0, 0, mix(F.z, lim(jo - co + (ponta || 0), -1.1, .7), peso)); },
  conduzir(b, a, { braco, perna, c, R, N, t }) { const v = a.vei, q = v.mont === undefined ? 1 : suave(0, 1, v.mont), m = v.mont === undefined ? 0 : Math.sin(Math.PI * lim(v.mont, 0, 1)), lean = v.lean || 0, vira = v.vira || 0, co = v.corre || 0, fr = v.freia || 0, h = (v.treme || 0) * Math.sin(t * 31 + b.h) * .012, ar = Math.sin(t * 1.7 + b.h) * .012; c.rotation.set(0, 0, 0);
    if (v.moto) { const E = v.estilo || 0, deb = (.3 + .26 * Math.max(0, E) + .3 * Math.min(0, E) + .26 * co * (E < 0 ? .3 : 1) - .17 * fr * (1 - .4 * co)) * q; c.position.set(-.03 * co * q, (-QUADRIL + .02) * q + h, lean * .13 * q); c.rotation.x = lean * .16 * q; R.rotation.set(lean * .3 * q, -vira * .16 * q, -deb + ar - .25 * m); N.rotation.set(-lean * .62 * q, -vira * .55 * q, deb * .72 + .12 * m); // o corpo entra na curva e a cabeça fica de pé, olhando para a saída
      perna(0, .9 * q, -1.4 * q - .05, .2 * q); perna(1, .9 * q + .5 * m, -1.4 * q - .05 - .5 * m, -.2 * q - .75 * m); if (v.pes) for (const i of [0, 1]) this.peEm(b, i, v.pes[i], q * (1 - .8 * m), i ? .06 : 0); }
    else { c.position.set(0, (-QUADRIL + .02) * q + h, 0); R.rotation.set(-lean * 2.2 * q, -vira * .1 * q, (v.deita || .1) * q + ar - .1 * fr * q + .05 * co * q - .55 * m); N.rotation.set(lean * 1.6 * q, -vira * .5 * q, -(v.deita || .1) * .85 * q + .06 * fr * q); perna(0, 1.42 * q, -1.12 * q, .1 * q, .1); perna(1, (1.4 + .07 * co - .05 * fr) * q, -1.1 * q, -.08 * q, -.12 * co); }
    if (v.maos && q > .5) for (let k = 0; k < 4; k++) { b.peito.updateWorldMatrix(true, false); let longe = 0; for (const i of [0, 1]) { const w = (this.vMao = this.vMao || new T.Vector3()).copy(v.maos[i]); b.peito.worldToLocal(w); longe = Math.max(longe, Math.hypot(w.x, w.y - 1.405, w.z - (i ? .25 : -.25))); } if (longe < .55) break; R.rotation.z -= .085; N.rotation.z += .06; } // o corpo vai à frente até a mão alcançar
    if (v.maos) for (const i of [0, 1]) this.maoEm(b, i, v.maos[i], q * (1 - .55 * m)); },
  suavizar(b, a) { // junta uma pose na outra, para o corpo não dar saltos; o goleiro no voo segue exato, por causa da bola
    const dt = this.dtp || 0, v = b.junta || (b.junta = [b.corpo, b.tronco, b.cabeca, ...b.pernas, ...b.joelhos, ...b.pes, ...b.bracos, ...b.cotovelos].map((o, i) => ({ o, perna: i > 2 && i < 9, x: o.rotation.x, y: o.rotation.y, z: o.rotation.z }))), exato = !dt || dt > .2 || a.acao === 'mergulha' && a.ta > .06 || a.acao === 'defende' && a.ta > .06, k = exato ? 1 : 1 - Math.exp(-dt * (a.acao === 'chuta' ? 34 : 18)), kp = exato ? 1 : a.acao ? k : 1 - Math.exp(-dt * 90);
    let g = a.dir - (b.dirA === undefined ? a.dir : b.dirA); g = volta(g); b.dirA = a.dir; if (dt) b.giro = (b.giro || 0) + ((exato ? 0 : g / dt) - (b.giro || 0)) * Math.min(1, dt * 7); if (!a.acao) b.corpo.rotation.x += lim((b.giro || 0) * .011 * Math.min(8, b.vf || 0), -.34, .34); // inclina o corpo na curva
    for (const j of v) { const r = j.o.rotation, q = j.perna ? kp : k; j.x += (r.x - j.x) * q; j.y += (r.y - j.y) * q; j.z += (r.z - j.z) * q; r.set(j.x, j.y, j.z); } const p = b.corpo.position; if (b.cy === undefined || exato) b.cy = p.y; b.cy += (p.y - b.cy) * Math.min(1, dt * 26); p.y = exato ? p.y : b.cy;
  },
  animar(b, a, ac, ta, sp, frente, dt, t, domina) { // escolhe as animações de captura do quadro e quanto cada uma pesa
    const C = clipes(); if (!C || raiz.WFM_SEM_CLIPES) { if (b.anim) b.anim.k = 0; return; } const A = b.anim || (b.anim = { lista: [], acoes: [], loc: 0, k: 0, base: new T.Quaternion() }), id = b.h, teste = raiz.WFM_TESTE_ANIM, kd = dt > 0 && dt < .25 ? 1 - Math.exp(-dt * 9) : 1;
    const longe = this.nivel === 0 && !teste && this.cam && b.raiz.position.distanceToSquared(this.cam.position) > 900; // gráfico baixo: longe da câmera fica com a pose do código, que pesa menos
    const alvo = longe ? null : teste ? [teste, (t + id * .13) * (raiz.WFM_TESTE_VEL || 1)] : ac ? this.clipeAcao(b, a, ac, ta, sp) : !a.papel && !b.gol && sp < 1.5 && this.reclamando(a) ? [id % 2 ? 'nao' : 'fala', t + id * .4] : null;
    let tem = false; for (const e of A.acoes) { if (alvo && e.n === alvo[0]) { tem = true; e.tm = alvo[1]; e.p += (1 - e.p) * kd; } else e.p -= e.p * kd * 1.3; } A.acoes = A.acoes.filter(e => e.p > .01); if (alvo && !tem && C.c[alvo[0]]) A.acoes.push({ n: alvo[0], tm: alvo[1], p: kd });
    const livre = !longe && !ac && !a.ginga && !domina && !(b.gol && sp < 2.4) && !(b.alc > 0) && frente > .3 && !a.salto; A.loc += ((livre ? 1 : 0) - A.loc) * (dt > 0 && dt < .25 ? 1 - Math.exp(-dt * 7) : 1);
    let P = 0; A.lista.length = 0; for (const e of A.acoes) { P += e.p; A.lista.push([e.n, e.tm, e.p]); } P = Math.min(1, P); const L = (1 - P) * A.loc;
    if (L > .002) { const wP = 1 - suave(.12, .55, sp), wA = suave(.12, .55, sp) * (1 - suave(1.7, 2.8, sp)), wT = suave(1.7, 2.8, sp) * (1 - suave(5, 6.8, sp)), wC = suave(5, 6.8, sp), cic = n => { const c = C.c[n]; return ((b.f + c.fase) % 1) * c.dur; };
      if (wP > .01) A.lista.push(['parado', t * .9 + id * .7, L * wP]); if (a.papel && a.papel !== 'juiz') P -= .5 * L * wP; /* fora do jogo, em pé de um jeito mais solto: metade da pose vem do código */ if (wA > .01) A.lista.push(['anda', cic('anda'), L * wA]); if (wT > .01) A.lista.push(['trota', cic('trota'), L * wT]); if (wC > .01) A.lista.push(['corre', cic('corre'), L * wC]); }
    A.k = lim(P + L, 0, 1); A.base.copy(b.corpo.quaternion); if (P > 0) A.base.slerp(qZ.identity(), P);
  },
  clipeAcao(b, a, ac, ta, sp) { // [animação, tempo dentro dela] para a ação do boneco, ou null para ficar com a pose feita no código
    const id = b.h;
    if (ac === 'danca') return ['danca', ta + id * .1];
    if (ac === 'empurra') return ['empurra', ta * 1.2 + id * .37];
    if (ac === 'caido') return ['cai', Math.min(ta * 1.9, 1.75)];
    if (ac === 'carrinho') return ta < .55 ? ['desliza', ta * 1.5] : ta < .75 ? ['deslizando', ta - .55] : ['sai', (ta - .75) * 2.5];
    if (ac === 'lamenta') { const n = id % 4; return n === 3 ? ['agacha', ta + id] : n === 2 && ta > .6 ? ['nao', ta] : null; }
    if (ac === 'comemora') { if (sp > 1.6) return null; const A = this.autorGolId; if (A && a.id === A) { const est = this.estiloGol(a, b); return est === 2 ? ['danca', ta] : null; } if (A) return null; return id % 5 === 4 ? ['danca', ta + id * .2] : null; }
    if (ac === 'tecnico' && !a.humor) { const n = (Math.floor(((this.t || 0) + id * .7) / 3.6) + id) % 5; return n === 3 ? ['cruza', ta] : n === 4 || a.tenso && n !== 3 ? ['chama', ta] : n === 1 ? ['fala', ta] : null; }
    return null;
  },
  reclamando(a) { // logo depois de falta ou cartão, quem está perto do juiz reclama com ele
    const co = this.ultCo, e = co && co.evento; if (!e || (e.tipo !== 'FALTA' && e.tipo !== 'CARTAO')) return false; if (this.evRec !== e) { this.evRec = e; this.tRec = this.t || 0; }
    const dt = (this.t || 0) - this.tRec, J = this.juizes && this.juizes[0]; if (dt > 4.5 || !J || e.time === undefined && e.lado === undefined) return false; const lado = e.time || e.lado; return a.lado === lado && Math.hypot(a.x - J.x, a.y - J.y) < 9;
  }
});
// poses das cenas: aquecimento, entrada, arbitragem. Cada uma mexe só no que precisa; o que sobra vem da passada
const POSES = {
  alonga({ braco, perna, c, R, N, ta, id }) { // cada jogador começa em um exercício e troca a cada 3 segundos
    const n = (Math.floor(ta / 3) + id) % 5, q = Math.sin(ta * 2.2), e = suave(0, .5, ta % 3) * (1 - suave(2.6, 3, ta % 3));
    if (n === 0) { perna(0, -.25 * e, -2.25 * e - .1, undefined, -.7 * e); braco(0, .12, -.75 * e, .5 * e); braco(1, -1.35 * e - .1, .2, .15, 0); R.rotation.set(.05 * e, 0, -.05); } // puxa o pé atrás
    else if (n === 1) { R.rotation.set(0, 0, -1.35 * e); N.rotation.set(0, 0, -.2); braco(0, .05, 1.5 * e, .05, 0); braco(1, -.05, 1.5 * e, .05, 0); perna(0, .06, -.08); perna(1, .06, -.08); } // mãos nos pés
    else if (n === 2) { R.rotation.set(0, q * .75, 0); N.rotation.set(0, q * .2, 0); braco(0, .95, .3, 1.5); braco(1, -.95, .3, 1.5); perna(0, .05, -.15, .2); perna(1, .05, -.15, -.2); } // gira o tronco
    else if (n === 3) { c.position.y = -.2 * e; perna(0, .95 * e, -1.05 * e); perna(1, -.75 * e, -.45 * e, undefined, -.5 * e); R.rotation.set(0, 0, -.05); braco(0, .1, .55 * e, .6); braco(1, -.1, .55 * e, .6); } // passada funda
    else { R.rotation.set(.38 * e, 0, 0); braco(0, .5, -.1, 1.3, -1.2); braco(1, -2.75 * e - .1, 0, .15, 0); perna(0, .04, -.1, .2); perna(1, .04, -.1, -.2); } // inclina de lado
  },
  polichinelo({ braco, perna, c, ta, id }) { const q = Math.abs(Math.sin(ta * 5 + id)); c.position.y = Math.abs(Math.sin(ta * 10 + id * 2)) * .09 - .02; braco(0, .15 + 2.6 * q, 0, .1, 0); braco(1, -.15 - 2.6 * q, 0, .1, 0); perna(0, .03, -.1, .34 * q); perna(1, .03, -.1, -.34 * q); },
  joelho({ braco, perna, c, ta, id, R }) { const q = Math.sin(ta * 9 + id), a0 = Math.max(0, q), a1 = Math.max(0, -q); c.position.y = Math.abs(q) * .06 - .02; perna(0, 1.45 * a0, -1.5 * a0 - .08); perna(1, 1.45 * a1, -1.5 * a1 - .08); braco(0, .15, -q * .8, 1.5); braco(1, -.15, q * .8, 1.5); R.rotation.set(0, q * .15, -.06); },
  maodada({ braco, a, c, id, t, b }) { const l = a.mao > 0 ? 1 : 0; if (a.papel === 'crianca') braco(l, l ? -.75 : .75, 1.1 + Math.sin(b.f * 12.6) * .08, .25, 0); else braco(l, l ? -.36 : .36, .12 + Math.sin(b.f * 12.6) * .05, .12, 0); }, // de mãos dadas
  bolanamao({ braco }) { braco(1, -.3, .25, 1.05, 1.0); }, // juiz com a bola junto do corpo
  pegabola({ braco, R, N, ta }) { const q = Math.sin(Math.PI * lim(ta / 1.1, 0, 1)); R.rotation.z = -.35 * q; N.rotation.set(0, 0, -.2 * q); braco(0, .1, 1.15 * q + .1, .4); braco(1, -.1, 1.15 * q + .1, .4); },
  cumprimenta({ braco, R, N, ta }) { const q = Math.sin(ta * 8) * .08; braco(1, -.08, 1.12 + q, .42, 0); R.rotation.set(0, .12, -.05); N.rotation.set(0, 0, 0); },
  acena({ braco, N, ta, id }) { braco(1, -.35, 2.65, .35 + Math.sin(ta * 7 + id) * .4, 0); N.rotation.z = .12; },
  aplaude({ braco, ta, id }) { const q = Math.abs(Math.sin(ta * 8 + id)); braco(0, .32 * q + .02, 1.25, .95, -.45); braco(1, -.32 * q - .02, 1.25, .95, .45); },
  apita({ braco, N, id }) { braco(1, -.15, 1.15, 1.75, .75); N.rotation.set(0, 0, 0); braco(0, .2, 1.5, .05, 0); },
  aponta({ braco }) { braco(0, .2, 1.55, .03, 0); },
  cartao({ braco, N }) { braco(1, -.12, 2.95, .05, 0); N.rotation.z = .12; },
  bandeira({ braco }) { braco(1, -.1, 2.95, .03, 0); },
  tecnico({ braco, perna, c, R, N, ta, t, id, a }) { // técnico: orienta, cobra, bate palma; comemora e lamenta com o time
    const h = a.humor; if (h === 'festa') { const q = Math.abs(Math.sin(ta * 7)); c.position.y = q * .22; braco(0, .3, 2.75, .35); braco(1, -.3, 2.75, .35); perna(0, .3 * q, -.7 * q - .08); perna(1, .3 * q, -.7 * q - .08); N.rotation.z = .3; return; }
    if (h === 'lamenta') { braco(0, .45, 2.35, 1.8, -.7); braco(1, -.45, 2.35, 1.8, .7); R.rotation.z = -.12; N.rotation.z = .25; return; }
    const n = (Math.floor((t + id * .7) / 3.6) + id) % 5, q = Math.sin(ta * (a.tenso ? 9 : 5) + id);
    if (n === 0 || a.tenso && n !== 3) { braco(1, -.25, 1.55 + q * .35, .25 + .2 * q, 0); braco(0, .5 + .2 * q, 1 + q * .3, .7); N.rotation.z = .08; } // aponta e grita
    else if (n === 1) { braco(0, .62, -.25, 1.2, -1.2); braco(1, -.62, -.25, 1.2, 1.2); } // mãos na cintura
    else if (n === 2) { braco(0, .32 * Math.abs(q) + .02, 1.25, .95, -.45); braco(1, -.32 * Math.abs(q) - .02, 1.25, .95, .45); } // palmas
    else if (n === 3) { braco(0, .15, .55, 2.1, .9); braco(1, -.15, .55, 2.1, -.9); R.rotation.z = -.05; } // braços cruzados
    else { braco(0, .5, .9 + q * .4, .6); braco(1, -.6, 1.1 - q * .5, .7); } // orienta com as mãos
  },
  banco({ braco, perna, c, R, N, ta, t, id, a }) { // reserva sentado, mãos nos joelhos; pula no gol do time
    c.position.set(0, -QUADRIL + .03, 0); c.rotation.set(0, 0, 0); perna(0, 1.5, -1.5, .12, .05); perna(1, 1.5, -1.5, -.12, .05); const h = a.humor;
    if (h === 'festa') { const q = Math.abs(Math.sin(ta * 6 + id)); c.position.y += q * .06; braco(0, .3, 2.7 + q * .2, .4); braco(1, -.3, 2.7 + q * .2, .4); N.rotation.z = .3; R.rotation.z = .1; return; }
    if (h === 'lamenta') { braco(0, .45, 2.3, 1.8, -.7); braco(1, -.45, 2.3, 1.8, .7); R.rotation.z = -.3; return; }
    R.rotation.z = a.tenso ? -.32 : -.12 + Math.sin(t * .5 + id) * .05; N.rotation.set(0, Math.sin(t * .3 + id * 2) * .3, a.tenso ? .15 : .05); braco(0, .12, .95, .5); braco(1, -.12, .95, .5);
  },
  domina({ braco, perna, c, R, N, ta, b }) { // recebe o passe: o pé vai ao encontro da bola e recua junto com ela (amortece), braços abrem para equilibrar
    const pe = b.pe, o = 1 - pe, s = pe ? 1 : -1, q = Math.sin(Math.PI * lim(ta / .55, 0, 1)), v = lim((ta - .25) / .3, 0, 1); perna(pe, (.55 - .35 * v) * q - .05, -(.45 + .25 * v) * q - .1, s * -.1 * q, -.3 * q); perna(o, -.06, -.28 * q - .08);
    c.position.y = -.04 * q; R.rotation.z = -.12 * q; N.rotation.z = .34 * q; braco(o, -s * -.55 * q, .4, .5); braco(pe, -s * .35 * q, .25, .4);
  },
  arremessa({ braco, perna, c, R, N, ta }) { // lateral: os braços vêm de trás da cabeça para a frente, com os dois pés no chão
    const e = suave(0, .16, ta), f = suave(.26, .5, ta), z = mix(mix(3.15, 1.35, e), .35, f), g = 1 - f; braco(0, .13, z, mix(.75, .12, e), 0); braco(1, -.13, z, mix(.75, .12, e), 0); R.rotation.set(0, 0, mix(.26, -.36, e) * g); N.rotation.set(0, 0, mix(-.1, .22, e) * g); perna(0, .2 * g, -.14 * g - .04); perna(1, -.3 * g, -.2 * g - .04, undefined, -.45 * e * g); c.position.y = -.02 * g;
  },
  // na água: a.alt é a altura da superfície. Com a.vel nada crawl, quase deitado, com as costas e o rosto para fora; com a.vel 0 boia em pé, com a água no peito
  nada({ braco, perna, c, R, N, ta, id, a, b, t }) {
    const dt = lim(t - (b.tNado === undefined ? t : b.tNado), 0, .1), v = a.vel || 0, novo = b.nado === undefined || !dt && !b.tNado || ta < .05; b.tNado = t; b.nado = novo ? (v > .15 ? 1 : 0) : b.nado + ((v > .15 ? 1 : 0) - b.nado) * Math.min(1, dt * 3.2); b.fNado = ((b.fNado === undefined ? id * .37 : b.fNado) + dt * lim(.3 + .28 * v, .3, 1.1)) % 1;
    const w = suave(0, 1, b.nado), p = b.fNado, q = Math.sin(t * 2.3 + id), ch = t * 3.1 + id, deita = 1.46 * w; c.rotation.set(Math.sin(p * 2 * Math.PI + 3.6) * .3 * w, 0, -deita); c.position.set(-QUADRIL * Math.sin(deita), mix(-1.2 + .02 * q, -.17, w), 0);
    R.rotation.set(0, 0, mix(-.06, .16, w)); const vira = suave(.55, .8, p) * (1 - suave(.86, 1, p)); N.rotation.set(0, (.85 * vira) * w, mix(.1, .5 - .15 * vira, w));
    for (const i of [0, 1]) { const s = i ? -1 : 1, u = (p + i * .5) % 1, puxa = u < .55, k = puxa ? u / .55 : (u - .55) / .45, e = k * k * (3 - 2 * k), m = Math.sin(Math.PI * k); // puxa a água por baixo do corpo e volta por cima, com o cotovelo alto
      braco(i, s * mix(1.12 + .3 * q, puxa ? mix(3.0, .12, e) : mix(.12, 3.0, e), w), mix(.5 - .25 * q, puxa ? 1.1 * m : -.5 * m, w), mix(.35 + .2 * q, puxa ? .1 + .5 * m : .1 + 1.15 * m, w), 0);
      const g = Math.sin(p * 6 * Math.PI + i * Math.PI), h = Math.sin(ch + i * Math.PI); perna(i, mix(.4 + .28 * h, .05 + .2 * g, w), mix(-.75 + .3 * h, -.16 + .12 * g, w), s * mix(.16, .03, w), mix(-.5, -1.05, w)); }
  },
  pula({ braco, perna, c, R, N, ta, id }) { // salto na água ou na areia: a altura vem de fora, em a.alt
    const s = suave(0, .24, ta), d = suave(.04, .34, ta) * (1 - .45 * suave(.7, 1.1, ta)), q = Math.sin(ta * 9 + id) * .12 * s; braco(0, .12 - .5 * s, 2.6 * s + q, .3, 0); braco(1, .5 * s - .12, 2.6 * s - q, .3, 0); perna(0, 1.15 * d, -1.75 * d - .06, .12 * d, -.35 * d); perna(1, .85 * d, -1.5 * d - .06, -.12 * d, -.35 * d); R.rotation.set(0, 0, -.16 * d); N.rotation.set(0, 0, .2 * s); c.position.set(0, 0, 0);
  },
  orienta({ braco, ta, id }) { const q = Math.sin(ta * 2.6 + id); braco(0, .5, .9 + q * .4, .6); braco(1, -.6, 1.1 - q * .5, .7); }
};
L3.POSES = POSES;
const PEDE_BRACO = { pe: [-.25, 2.7, .25], frente: [-.1, 2.05, .05], lanca: [-.12, 2.95, .05], cruza: [-.3, 2.6, .3], tabela: [-.15, 1.55, .05] }; // braço direito de quem pede a bola

// ---------- arbitragem dentro de campo ----------
const ROUPA = { camisa: '#f4d03a', detalhe: '#15181d', calcao: '#15181d', meia: '#15181d', gol: '#f4d03a' }, ROUPAS = [ROUPA, { ...ROUPA, camisa: '#23b5c4' }, { ...ROUPA, camisa: '#1c2026', detalhe: '#e8e8e8' }, { ...ROUPA, camisa: '#e0476b' }];
const corLonge = (a, b) => { const p = new T.Color(a), q = new T.Color(b); return Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b); };
L3.roupaJuiz = function () { return this.roupaJ = this.roupaJ || ROUPAS.map(r => [Math.min(...['CASA', 'FORA'].flatMap(l => [corLonge(r.camisa, this.kit[l].camisa), corLonge(r.camisa, this.kit[l].gol) * 1.4])), r]).sort((a, b) => b[0] - a[0])[0][1]; };
L3.trio = function () { const n = [...String((this.cfg.arbitro || {}).nome || 'Juiz')].reduce((s, c) => s + c.charCodeAt(0), 0); return ['juiz', 'auxiliar', 'auxiliar'].map((papel, i) => ({ id: 'arb' + i, papel, lado: 'CASA', kit: this.roupaJuiz(), slot: ['MEI'], j: { nome: 'Juiz', num: '', pele: (n + i * 3) % 5, cabelo: (n + i) % 4 }, x: 52.5, y: 34, vel: 0, dir: 0, passo: 0, acao: null, ta: 0, lado_m: 1 })); };
L3.arbitragem = function (co, dt) { // o juiz acompanha a jogada na diagonal e os auxiliares seguem a linha da defesa
  const e = co.evento || {}, mostra = !this.semJuiz && co.P.size > 13 && e.tipo !== 'ENTRADA' && this.camera !== 'penalti' && this.camera !== 'livre'; if (!this.juizes) { if (!mostra) return; this.juizes = this.trio(); this.juizes[0].x = 45; this.juizes[0].y = 40; this.juizes[1].y = 69.1; this.juizes[2].y = -1.1; this.bJuizes = this.juizes.map(a => this.boneco(a)); }
  this.bJuizes.forEach(b => b.raiz.visible = mostra); if (!mostra) return; const B = co.bola, J = this.juizes, vai = (a, x, y, v) => { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), q = Math.min(v, d * 1.5), p = q < .35 ? 0 : Math.min(d, q * dt); if (p) { a.x += dx / d * p; a.y += dy / d * p; } const al = p && q > 1.6 ? Math.atan2(dy, dx) : Math.atan2(B.y - a.y, B.x - a.x); a.dir += volta(al - a.dir) * Math.min(1, dt * 7); a.vel = dt ? p / dt : 0; a.ta += dt; };
  if (e !== this.evJ) { this.evJ = e; const a = J[0]; a.acao = e.tipo === 'CARTAO' ? 'cartao' : e.tipo === 'FALTA' || e.tipo === 'CONFUSAO' ? 'apita' : e.tipo === 'GOL' || e.tipo === 'PENALTI' ? 'aponta' : null; a.ta = 0; if (a.acao === 'cartao' && this.mCard) this.mCard.color.set(e.resultado === 'VERMELHO' ? 0xd3202a : 0xf2d21b); for (const i of [1, 2]) { J[i].acao = e.tipo === 'IMPEDIMENTO' && (i === 1) === (B.x < 52.5) ? 'bandeira' : null; J[i].ta = 0; } } if (J[0].acao && J[0].ta > 2.4) J[0].acao = null; if (J[1].ta > 3) J[1].acao = null; if (J[2].ta > 3) J[2].acao = null;
  const s = co.posse === 'FORA' ? -1 : 1, k = (B.x - 52.5) / 52.5; let x = lim(B.x - s * 9, 12, 93), y = lim(B.y + (B.y > 34 ? -9 : 9) + k * 4, 8, 60); for (const a of co.P.values()) { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d < 2.2 && d > .01) { x += dx / d * (2.2 - d); y += dy / d * (2.2 - d); } } vai(J[0], x, y, 7.2);
  const linha = L => { const v = []; for (const a of co.P.values()) if (a.lado === L) v.push(a.x); v.sort((p, q) => L === 'CASA' ? p - q : q - p); return v[1] === undefined ? 52.5 : v[1]; }; vai(J[1], lim(Math.min(linha('CASA'), B.x), .5, 52), 69.1, 7.6); vai(J[2], lim(Math.max(linha('FORA'), B.x), 53, 104.5), -1.1, 7.6);
  J.forEach((a, i) => this.posar(this.bJuizes[i], a, this.t || 0));
};
// ---------- comemoração do artilheiro e abraço em grupo ----------
L3.festaGol = function (a, b, sp, ta, { braco, perna, c, R, N }) { // devolve false para usar a comemoração de sempre
  const A = this.autorGolId; if (!A) return false; const t = this.t || 0;
  if (a.id !== A) { // companheiros: correm até o artilheiro e se abraçam, pulando juntos
    const P = this.ultCo && this.ultCo.P && this.ultCo.P.get(A); if (!P || sp > 1.4 || ta < .8 || Math.hypot(a.x - P.x, a.y - P.y) > 3.4) return false;
    const q = Math.abs(Math.sin(t * 6.5)); c.position.y = q * .13; R.rotation.z = -.2; N.rotation.z = .05; braco(0, .55, 1.4, 1.2); braco(1, -.55, 1.4, 1.2); perna(0, .25 * q, -.5 * q - .08); perna(1, .25 * q, -.5 * q - .08); return true;
  }
  const est = this.estiloGol(a, b), q = Math.abs(Math.sin(ta * 5.6));
  const joelhos = () => { c.position.y = -QUADRIL + .5; perna(0, .15, -1.6, undefined, -1); perna(1, .15, -1.6, undefined, -1); };
  if (sp > 1.6) { // correndo para a torcida
    if (est === 0 && ta > .9) { joelhos(); R.rotation.z = .38; N.rotation.z = .5; braco(0, 1.25, 1.1, .2, 0); braco(1, -1.25, 1.1, .2, 0); } // desliza de joelhos
    else if (est === 1) { braco(0, 1.5, .1, .05, 0); braco(1, -1.5, .1, .05, 0); c.rotation.x = Math.sin(ta * 2.4) * .26; N.rotation.z = .25; } // aviãozinho
    else if (est === 3) { braco(1, -.2, 2.9, .1, 0); N.rotation.z = .3; } // aponta para o céu correndo
    else { braco(0, .35, 2.6 + q * .3, .5); braco(1, -.35, 2.6 + q * .3, .5); N.rotation.z = .25; } // punhos para cima
    return true;
  }
  if (est === 0) { joelhos(); R.rotation.z = .3; N.rotation.z = .45; braco(0, .9, 2.45, .3); braco(1, -.9, 2.45, .3); } // de joelhos, braços para o alto
  else if (est === 1) { c.position.y = -.03; R.rotation.z = .16; N.rotation.z = .3; braco(0, 1.45, .25, .12, 0); braco(1, -1.45, .25, .12, 0); } // braços abertos para a torcida
  else if (est === 2) { const d = Math.sin(ta * 5); c.position.y = Math.abs(d) * .13 - .03; c.rotation.y = Math.sin(ta * 2.5) * .5; R.rotation.set(d * .2, d * .25, -.05); braco(0, 1.9 + d * .6, .3, .6); braco(1, -1.9 + d * .6, .3, .6); perna(0, .35 * Math.max(0, d), -.7 * Math.max(0, d) - .1); perna(1, .35 * Math.max(0, -d), -.7 * Math.max(0, -d) - .1); } // dancinha
  else if (est === 3) { braco(0, .16, 2.95, .05, 0); braco(1, -.16, 2.95, .05, 0); N.rotation.z = .5; R.rotation.z = .08; } // aponta para o céu
  else if (est === 4) { braco(0, .3, 2.5, 1.95, 0); braco(1, -.3, 2.5, 1.95, 0); N.rotation.z = .2; } // coração para a torcida
  else if (est === 5) { braco(1, -.32, 1.2, 2.45, 0); braco(0, .12, .25, .3); N.rotation.z = -.05; } // pede silêncio
  else if (est === 7) { const g = Math.sin(ta * 1.7) * .35; braco(1, -.12, 2.05, 2.35, .6); braco(0, .4, .55, .35); N.rotation.set(0, .35 + g * .3, .12); R.rotation.set(0, -.2 + g * .4, -.04); c.rotation.y = g; } // mão no ouvido: "não estou ouvindo!"
  else if (est === 8) { const s = Math.min(1, ta * 3), v = Math.abs(Math.sin(ta * 3.2)); braco(0, .25, 2.4 + .25 * v, 1.2 - .9 * v); braco(1, -.6, .6, 1.5); R.rotation.z = .12 + .1 * v * s; N.rotation.z = .3; c.position.y = -.05 * s; perna(0, .3 * s, -.35 * s); } // soco no ar, um atrás do outro
  else { if (b.mortal !== this.nGol) { b.mortal = this.nGol; b.tMortal = t; } const k = (t - b.tMortal) / .85; if (k < 1) { const s = Math.sin(Math.PI * k); c.position.y = s * 1.05; c.rotation.z = Math.PI * 2 * k; perna(0, 1.4 * s, -2.1 * s); perna(1, 1.4 * s, -2.1 * s); braco(0, .4, 1.8 * s + .4, .5); braco(1, -.4, 1.8 * s + .4, .5); } else { braco(0, .35, 2.7, .3); braco(1, -.35, 2.7, .3); N.rotation.z = .3; } } // mortal para trás
  return true;
};
L3.estiloGol = function (a, b) { // 0 de joelhos, 1 aviãozinho, 2 dancinha, 3 céu, 4 coração, 5 silêncio, 6 mortal, 7 mão no ouvido, 8 soco no ar
  const nome = (this.cfg.comemora || {})[a.id] || ''; return /avi/i.test(nome) ? 1 : /dan/i.test(nome) ? 2 : /cora/i.test(nome) ? 4 : /sil/i.test(nome) ? 5 : /mortal/i.test(nome) ? 6 : /ouv/i.test(nome) ? 7 : [0, 1, 2, 3, 7, 8][(b.h + (this.nGol || 0)) % 6];
};
// ---------- banco: técnico na área técnica e reservas sentados, reagindo ao jogo ----------
L3.banco = function (co, dt) {
  const e = co.evento || {}, mostra = !this.semBanco && this.op.camera !== 'livre' && co.P.size > 13 && e.tipo !== 'ENTRADA' && this.camera !== 'penalti' && !this.trofeu;
  if (!this.reservas) { if (!mostra) return; this.reservas = []; for (const L of ['CASA', 'FORA']) { const l = L === 'CASA' ? -1 : 1, time = this.cfg[L.toLowerCase()].time || {}, h = [...String(time.nome || L)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 3);
      this.reservas.push({ id: 'tec' + L, papel: 'tecnico', lado: L, kit: { camisa: h % 3 ? '#1f242c' : '#e8ebee', detalhe: this.kit[L].camisa, calcao: '#1a2129', meia: '#1a2129' }, slot: ['MEI'], j: { nome: 'Técnico', num: '', pele: h % 5, cabelo: h % 4 }, x: 52.5 + l * 6.5, y: 70.1, base: 52.5 + l * 6.5, vel: 0, dir: -Math.PI / 2, passo: 0, acao: 'tecnico', ta: h % 7 });
      for (let i = 0; i < 3; i++) this.reservas.push({ id: 'res' + L + i, papel: 'reserva', lado: L, slot: ['MEI'], j: { nome: 'Reserva', num: '', pele: (h + i * 3) % 5, cabelo: (h + i) % 4 }, x: 52.5 + l * (11.5 + i * 2.6), y: 72.3, alt: .55, vel: 0, dir: -Math.PI / 2, passo: 0, acao: 'banco', ta: i * 1.7 }); }
    this.bReservas = this.reservas.map(a => { const b = this.boneco(a); if (a.papel === 'reserva') b.raiz.traverse(o => { o.castShadow = false; }); return b; }); } // reservas ficam sob a cobertura: sem sombra, que pesa
  if (!mostra) { this.bReservas.forEach(b => b.raiz.visible = false); return; }
  const t = this.t || 0, B = co.bola, tor = co.torcida || {}, olho = this.olho; this.olho = B;
  this.reservas.forEach((a, i) => { const L = a.lado, festa = this.tGol !== undefined && t - this.tGol < 9, lt = this.lamT && this.lamT[L];
    a.humor = festa ? (this.golLado === L ? 'festa' : 'lamenta') : lt !== undefined && t > lt && t - lt < 2.4 ? 'lamenta' : null; a.tenso = (tor[L] || 0) > .62; a.ta += dt;
    if (a.papel === 'tecnico') { const alvo = a.base + lim((B.x - 52.5) * .1, -2.6, 2.6), d = alvo - a.x; if (Math.abs(d) > .5) a.x += Math.sign(d) * Math.min(Math.abs(d), dt * 1.3); }
    this.posar(this.bReservas[i], a, t); });
  this.olho = olho;
};
const desenhar = L3.desenhar;
L3.desenhar = function (co, dt) { // a cabeça dos bonecos procura a bola
  this.dtp = dt; this.bolaJogo = co.bola; this.olho = co.olho === null ? null : co.olho || co.bola; this.ultCo = co; this.arbitragem(co, dt); this.banco(co, dt); this.extras(co); if (this.fogos) this.fogos.anda(dt); return desenhar.call(this, co, dt);
};
L3.extras = function (co) { // bolas a mais no aquecimento
  const v = co.bolas || []; this.maisBolas = this.maisBolas || []; while (this.maisBolas.length < v.length) { const m = new T.Mesh(this.bola.geometry, this.bola.material); m.castShadow = true; this.s.add(m); this.maisBolas.push(m); } this.maisBolas.forEach((m, i) => { const b = v[i]; m.visible = !!b; if (b) { m.position.set(b.x - 52.5, .155 + (b.z || 0), b.y - 34); m.rotation.z = -b.x / .155; m.rotation.x = b.y / .155; } });
};
})(window);
