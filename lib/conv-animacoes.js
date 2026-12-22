// Converte animações da "Universal Animation Library" 1 e 2 da Quaternius (CC0) para lib/animacoes-dados.js.
// As animações são copiadas para o esqueleto do personagem do jogo (lib/boneco-dados.js) pela diferença de giro de cada osso
// em relação à pose em T: giro_novo = (giro_animado * inverso(giro_pose_T_da_animação)) * giro_pose_T_do_personagem.
// Guarda só os ossos grandes (quadril, coluna, cabeça, braços, mãos, pernas e pés), 30 quadros por segundo, em números de 16 bits.
// Uso: node conv-animacoes.js <UAL1.glb> <UAL2.glb> <saida.js>
const fs = require('fs'), path = require('path'), vm = require('vm');
const [UAL1, UAL2, SAIDA] = process.argv.slice(2);
// ---------- matemática mínima (quatérnios [x, y, z, w]) ----------
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qinv = q => [-q[0], -q[1], -q[2], q[3]], qrot = (q, v) => { const p = qmul(qmul(q, [v[0], v[1], v[2], 0]), qinv(q)); return [p[0], p[1], p[2]]; };
const qnorm = q => { const l = Math.hypot(...q); return q.map(x => x / l); }, add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], esc = (a, s) => a.map(x => x * s);
const qslerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const bb = d < 0 ? b.map(x => -x) : b; return qnorm(a.map((x, i) => x + (bb[i] - x) * t)); };
const QY = [0, Math.SQRT1_2, 0, Math.SQRT1_2]; // do espaço do modelo (de frente para +z) para o do jogo (de frente para +x)
// ---------- personagem do jogo ----------
const ctx = { globalThis: {} }; ctx.window = undefined; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, 'boneco-dados.js'), 'utf8'), ctx); const MOD = ctx.globalThis.WFM.MODELO;
const O = MOD.ossos, nomes = O.map(o => o.n), pai = O.map(o => o.p), J = O.length, inv = new Float32Array(new Uint8Array(Buffer.from(MOD.inversas, 'base64')).buffer);
function mat2qp(m) { const p = [m[12], m[13], m[14]], [m00, m10, m20, m01, m11, m21, m02, m12, m22] = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]], tr = m00 + m11 + m22; let q;
  if (tr > 0) { const s = .5 / Math.sqrt(tr + 1); q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, .25 / s]; } else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); q = [.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; } else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); q = [(m01 + m10) / s, .25 * s, (m12 + m21) / s, (m02 - m20) / s]; } else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); q = [(m02 + m20) / s, (m12 + m21) / s, .25 * s, (m10 - m01) / s]; }
  return { q: qnorm(q), p }; }
// pose de ligação (pose em T) no espaço do jogo: inverte a matriz inversa de cada osso (só giro e posição)
const TB = []; for (let j = 0; j < J; j++) { const m = Array.from(inv.slice(j * 16, j * 16 + 16)), { q } = mat2qp(m), qi = q, t = [m[12], m[13], m[14]]; const qw = qinv(qi); TB.push({ q: qw, p: esc(qrot(qw, t), -1) }); }
const ANIM = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
const DE1 = { root: 'root', pelvis: 'DEF-hips', spine_01: 'DEF-spine.001', spine_02: 'DEF-spine.002', spine_03: 'DEF-spine.003', neck_01: 'DEF-neck', Head: 'DEF-head' }; // nomes da biblioteca 1 (esqueleto do Blender)
for (const [l, L] of [['l', 'L'], ['r', 'R']]) Object.assign(DE1, { ['clavicle_' + l]: 'DEF-shoulder.' + L, ['upperarm_' + l]: 'DEF-upper_arm.' + L, ['lowerarm_' + l]: 'DEF-forearm.' + L, ['hand_' + l]: 'DEF-hand.' + L, ['thigh_' + l]: 'DEF-thigh.' + L, ['calf_' + l]: 'DEF-shin.' + L, ['foot_' + l]: 'DEF-foot.' + L, ['ball_' + l]: 'DEF-toe.' + L });
// ---------- leitor de .glb ----------
const N = { 5126: Float32Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }, C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function lerGlb(f) { const b = fs.readFileSync(f), jl = b.readUInt32LE(12), g = JSON.parse(b.slice(20, 20 + jl)); g.bin = b.slice(20 + jl + 8); return g; }
function acc(g, i) { const a = g.accessors[i], bv = g.bufferViews[a.bufferView], n = C[a.type], el = N[a.componentType].BYTES_PER_ELEMENT, passo = bv.byteStride || n * el, out = new Float64Array(a.count * n), base = (bv.byteOffset || 0) + (a.byteOffset || 0), rd = { 5126: 'readFloatLE', 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE' }[a.componentType];
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = g.bin[rd](base + k * passo + c * el); return out; }
function biblioteca(f, mapa) {
  const g = lerGlb(f), nos = g.nodes, paiN = nos.map((_, i) => nos.findIndex(n => (n.children || []).includes(i))), porNome = {}; nos.forEach((n, i) => { porNome[n.name] = i; });
  const fonte = ANIM.map(n => porNome[mapa ? mapa[n] : n]); if (fonte.some(x => x === undefined)) throw new Error('osso sem par em ' + f);
  const clipes = {}; for (const a of g.animations) { const tr = {}; let dur = 0; for (const c of a.channels) { const s = a.samplers[c.sampler], t = acc(g, s.input), v = acc(g, s.output); dur = Math.max(dur, t[t.length - 1]); (tr[c.target.node] = tr[c.target.node] || {})[c.target.path] = { t, v, n: c.target.path === 'rotation' ? 4 : 3 }; } clipes[a.name] = { tr, dur }; }
  const amostra = (k, tempo) => { const { t, v, n } = k; let i = 0; while (i < t.length - 2 && t[i + 1] <= tempo) i++; const t0 = t[i], t1 = t[Math.min(i + 1, t.length - 1)], u = t1 > t0 ? Math.max(0, Math.min(1, (tempo - t0) / (t1 - t0))) : 0, a = Array.from(v.slice(i * n, i * n + n)), b = Array.from(v.slice(Math.min(i + 1, t.length - 1) * n, Math.min(i + 1, t.length - 1) * n + n)); return n === 4 ? qslerp(a, b, u) : a.map((x, e) => x + (b[e] - x) * u); };
  function pose(nome, tempo) { // giro e posição de cada nó no mundo da animação
    const cl = clipes[nome], W = [];
    const mundo = i => { if (W[i]) return W[i]; const n = nos[i], k = cl.tr[i] || {}, r = k.rotation ? amostra(k.rotation, tempo) : n.rotation || [0, 0, 0, 1], t = k.translation ? amostra(k.translation, tempo) : n.translation || [0, 0, 0], s = k.scale ? amostra(k.scale, tempo) : n.scale || [1, 1, 1], p = paiN[i];
      if (p < 0) return W[i] = { q: qnorm(r), p: t, s }; const P = mundo(p); return W[i] = { q: qnorm(qmul(P.q, r)), p: add(P.p, qrot(P.q, t.map((x, e) => x * P.s[e]))), s: P.s.map((x, e) => x * s[e]) }; };
    return fonte.map(i => mundo(i)); }
  return { clipes, pose, ref: pose('A_TPose', 0) };
}
const B1 = biblioteca(UAL1, DE1), B2 = biblioteca(UAL2, null);
// confere se a pose em T das duas bibliotecas bate com a do personagem (direção de cada osso até o filho)
if (process.env.DEPURA) { const L = ['pelvis', 'thigh_l', 'calf_l', 'foot_l', 'upperarm_l', 'lowerarm_l']; console.log('alvo', L.map(n => n + ' ' + TB[nomes.indexOf(n)].p.map(x => x.toFixed(2))).join(' | ')); console.log('fonte', L.map(n => n + ' ' + B2.ref[ANIM.indexOf(n)].p.map(x => x.toFixed(2))).join(' | ')); }
const ix = n => nomes.indexOf(n), filhoDe = { pelvis: 'spine_01', spine_03: 'neck_01', upperarm_l: 'lowerarm_l', lowerarm_l: 'hand_l', thigh_l: 'calf_l', calf_l: 'foot_l', upperarm_r: 'lowerarm_r', thigh_r: 'calf_r' };
for (const [nm, B] of [['UAL1', B1], ['UAL2', B2]]) { const r = []; for (const [a, b] of Object.entries(filhoDe)) { const ia = ANIM.indexOf(a), ib = ANIM.indexOf(b), ds = qrot(QY, sub(B.ref[ib].p, B.ref[ia].p)), dt = sub(TB[ix(b)].p, TB[ix(a)].p), cos = (ds[0] * dt[0] + ds[1] * dt[1] + ds[2] * dt[2]) / Math.hypot(...ds) / Math.hypot(...dt); r.push(a + ' ' + (Math.acos(Math.min(1, cos)) * 57.3).toFixed(1) + '°'); } console.log(nm, 'diferença da pose em T:', r.join(', ')); }
// ---------- copia uma animação para o personagem ----------
const iPel = ANIM.indexOf('pelvis'), alturaJogo = TB[ix('pelvis')].p[1];
function copiar(B, nome, de, ate, fps) {
  const cl = B.clipes[nome]; if (!cl) throw new Error('não achei ' + nome); de = de || 0; ate = Math.min(ate || cl.dur, cl.dur); const n = Math.max(2, Math.round((ate - de) * fps) + 1), alturaFonte = B.ref[iPel].p[1], k = alturaJogo / alturaFonte;
  const quadros = []; let ant = null;
  for (let f = 0; f < n; f++) { const P = B.pose(nome, de + (ate - de) * f / (n - 1)), Wn = {};
    ANIM.forEach((a, i) => { const d = qmul(P[i].q, qinv(B.ref[i].q)), dg = qmul(qmul(QY, d), qinv(QY)); Wn[a] = qnorm(qmul(dg, TB[ix(a)].q)); });
    const loc = ANIM.map(a => { const j = ix(a), p = pai[j]; return p < 0 ? Wn[a] : qnorm(qmul(qinv(Wn[O[p].n]), Wn[a])); });
    const pp = add(TB[ix('pelvis')].p, esc(qrot(QY, sub(P[iPel].p, B.ref[iPel].p)), k)), pl = qrot(qinv(Wn.root), sub(pp, TB[ix('root')].p)); // posição do quadril em relação à raiz
    if (ant) loc.forEach((q, i) => { if (q[0] * ant[i][0] + q[1] * ant[i][1] + q[2] * ant[i][2] + q[3] * ant[i][3] < 0) loc[i] = q.map(x => -x); }); ant = loc;
    const Pw = [], Ww = []; ANIM.forEach((a, i) => { const j = ix(a), p = ANIM.indexOf(pai[j] < 0 ? '' : O[pai[j]].n); if (p < 0) { Ww[i] = loc[i]; Pw[i] = TB[j].p; } else { Ww[i] = qmul(Ww[p], loc[i]); Pw[i] = add(Pw[p], qrot(Ww[p], i === iPel ? pl : O[j].lp)); } }); // posição de cada osso, para achar os pés
    quadros.push({ loc, pl, pe: [Pw[ANIM.indexOf('foot_l')], Pw[ANIM.indexOf('foot_r')]] });
  }
  return { n, dur: ate - de, quadros };
}
// ---------- quais animações e para que ----------
const LISTA = [ // [nome no jogo, biblioteca, nome original, de, até, laço]
  ['parado', B1, 'Idle_Loop', 0, 0, 1], ['anda', B1, 'Walk_Loop', 0, 0, 1], ['trota', B1, 'Jog_Fwd_Loop', 0, 0, 1], ['corre', B1, 'Sprint_Loop', 0, 0, 1],
  ['danca', B1, 'Dance_Loop', 0, 0, 1], ['fala', B1, 'Idle_Talking_Loop', 0, 0, 1], ['empurra', B1, 'Push_Loop', 0, 0, 1], ['dirige', B1, 'Driving_Loop', 0, 0, 1], ['sentado', B1, 'Sitting_Idle_Loop', 0, 0, 1],
  ['ajoelha', B1, 'Fixing_Kneeling', 0, 0, 1], ['cai', B1, 'Death01', 0, 0, 0], ['pulo', B1, 'Jump_Start', 0, 0, 0], ['soco', B1, 'Punch_Cross', 0, 0, 0], ['agacha', B1, 'Crouch_Idle_Loop', 0, 0, 1],
  ['cruza', B2, 'Idle_FoldArms_Loop', 0, 0, 1], ['nao', B2, 'Idle_No_Loop', 0, 0, 1], ['chama', B2, 'Idle_Rail_Call', 0, 0, 1], ['sim', B2, 'Yes', 0, 0, 1], ['levanta', B2, 'LayToIdle', 0, 0, 0],
  ['desliza', B2, 'Slide_Start', 0, 0, 0], ['deslizando', B2, 'Slide_Loop', 0, 0, 1], ['sai', B2, 'Slide_Exit', 0, 0, 0], ['arremessa', B2, 'OverhandThrow', 0, 0, 0], ['tranco', B2, 'Hit_Knockback', 0, 0, 0], ['pulo2', B2, 'NinjaJump_Start', 0, 0, 0]
];
const FPS = 30, q16 = x => Math.max(-32767, Math.min(32767, Math.round(x * 32767))), saida = { versao: 1, fonte: 'Universal Animation Library 1 e 2, Quaternius (CC0 1.0)', fps: FPS, ossos: ANIM, clipes: {} };
for (const [nome, B, orig, de, ate, laco] of LISTA) {
  const c = copiar(B, orig, de, ate, FPS), q = new Int16Array(c.n * ANIM.length * 4), p = new Int16Array(c.n * 3);
  c.quadros.forEach((f, i) => { f.loc.forEach((r, b) => r.forEach((x, e) => { q[(i * ANIM.length + b) * 4 + e] = q16(x); })); f.pl.forEach((x, e) => { p[i * 3 + e] = Math.round(x * 10000); }); });
  const info = { n: c.n, dur: +c.dur.toFixed(4), laco, q: Buffer.from(q.buffer).toString('base64'), p: Buffer.from(p.buffer).toString('base64') };
  if (['anda', 'trota', 'corre'].includes(nome)) { // fase em que o pé esquerdo pisa lá na frente e o tamanho da passada (para os pés não escorregarem)
    const xs = c.quadros.map(f => f.pe[0][0]), ys = c.quadros.map(f => f.pe[0][1]), xr = c.quadros.map(f => f.pe[1][0]); let mx = 0; for (let i = 1; i < xs.length; i++) if (xs[i] > xs[mx]) mx = i;
    const amp = Math.max(...xs) - Math.min(...xs), ampR = Math.max(...xr) - Math.min(...xr); info.fase = +(mx / (c.n - 1)).toFixed(3); info.passada = +((amp + ampR)).toFixed(3); // um ciclo = dois passos; cada pé anda "amp" para trás no apoio
    console.log(nome, 'fase', info.fase, 'passada', info.passada, 'altura do pé', Math.min(...ys).toFixed(3), Math.max(...ys).toFixed(3));
  }
  info.chao = +(Math.min(...c.quadros.map(f => Math.min(f.pe[0][1], f.pe[1][1]))) - TB[ix('foot_l')].p[1]).toFixed(3); // quanto o pé mais baixo fica acima do chão: o jogo desce o corpo isso
  saida.clipes[nome] = info;
}
fs.writeFileSync(SAIDA, '/* Animações da "Universal Animation Library" 1 e 2 de Quaternius, licença CC0 1.0 (domínio público), copiadas para o esqueleto\n   do personagem do jogo. Gerado por lib/conv-animacoes.js; não editar à mão. */\n(function(r){(r.WFM=r.WFM||{}).ANIMACOES=' + JSON.stringify(saida) + ';})(typeof window!==\'undefined\'?window:globalThis);\n');
console.log('ok', (fs.statSync(SAIDA).size / 1024).toFixed(0) + ' KB', Object.keys(saida.clipes).length, 'animações');
