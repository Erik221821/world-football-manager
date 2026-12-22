// Converte o personagem base da Quaternius (CC0) para js/boneco-dados.js: malha com pesos, ossos na pose de referência
// do boneco do jogo (braços para baixo, de frente para +x) e as regiões do uniforme em cada vértice.
// Uso: node conv_boneco.js <pasta do pacote> <saida.js> <pasta das texturas em base64>
const fs = require('fs'), path = require('path');
const RAIZ = process.argv[2], SAIDA = process.argv[3], TEX = process.argv[4];
const dir = path.join(RAIZ, 'Base Characters', 'Godot - UE'), dirCab = path.join(RAIZ, 'Hairstyles', 'Rigged to Head Bone', 'glTF (Godot -Unreal)');
const ler = f => { const g = JSON.parse(fs.readFileSync(f)); g.bin = fs.readFileSync(path.join(path.dirname(f), g.buffers[0].uri)); return g; };
const N = { 5126: Float32Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }, C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function acc(g, i) { const a = g.accessors[i], bv = g.bufferViews[a.bufferView], T = N[a.componentType], n = C[a.type], el = T.BYTES_PER_ELEMENT, passo = bv.byteStride || n * el, out = new T(a.count * n), base = (bv.byteOffset || 0) + (a.byteOffset || 0);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = g.bin['read' + ({ 5126: 'FloatLE', 5121: 'UInt8', 5123: 'UInt16LE', 5125: 'UInt32LE' })[a.componentType]](base + k * passo + c * el); return out; }
// ---------- matemática mínima ----------
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qinv = q => [-q[0], -q[1], -q[2], q[3]], qrot = (q, v) => { const p = qmul(qmul(q, [v[0], v[1], v[2], 0]), qinv(q)); return [p[0], p[1], p[2]]; };
const qnorm = q => { const l = Math.hypot(...q); return q.map(x => x / l); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], esc = (a, s) => a.map(x => x * s), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => esc(a, 1 / Math.hypot(...a));
const deAte = (a, b) => { a = unit(a); b = unit(b); const d = dot(a, b); if (d > .99999) return [0, 0, 0, 1]; if (d < -.99999) return [1, 0, 0, 0]; const c = cross(a, b); return qnorm([c[0], c[1], c[2], 1 + d]); };
// matriz 4x4 (coluna principal, como no glTF) -> rotação e posição (a escala dos ossos é 1)
function mat2qp(m) { const p = [m[12], m[13], m[14]], sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
  const r = [m[0] / sx, m[1] / sx, m[2] / sx, m[4] / sy, m[5] / sy, m[6] / sy, m[8] / sz, m[9] / sz, m[10] / sz], [m00, m10, m20, m01, m11, m21, m02, m12, m22] = r, tr = m00 + m11 + m22; let q;
  if (tr > 0) { const s = .5 / Math.sqrt(tr + 1); q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, .25 / s]; } else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); q = [.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; } else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); q = [(m01 + m10) / s, .25 * s, (m12 + m21) / s, (m02 - m20) / s]; } else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); q = [(m02 + m20) / s, (m12 + m21) / s, .25 * s, (m10 - m01) / s]; }
  return { q: qnorm(q), p }; }
function inv4(m) { const r = new Array(16), [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32, d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  r[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; r[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; r[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; r[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d; r[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; r[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; r[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; r[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d; r[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; r[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; r[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; r[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d; r[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; r[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; r[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; r[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d; return r; }

// ---------- corpo ----------
const g = ler(path.join(dir, 'Superhero_Male_FullBody.gltf')), skin = g.skins[0], nomes = skin.joints.map(j => g.nodes[j].name), J = nomes.length, idxOsso = n => nomes.indexOf(n);
const pai = skin.joints.map(j => { const p = g.nodes.findIndex(n => (n.children || []).includes(j)); return skin.joints.indexOf(p); });
const ibm = acc(g, skin.inverseBindMatrices), bindM = []; for (let j = 0; j < J; j++) bindM.push(mat2qp(inv4(Array.from(ibm.slice(j * 16, j * 16 + 16)))));
// escala: a perna do modelo (coxa + canela) fica do tamanho da perna do boneco do jogo (0,44 + 0,385)
const P = n => bindM[idxOsso(n)].p, pernaM = Math.hypot(...sub(P('calf_l'), P('thigh_l'))) + Math.hypot(...sub(P('foot_l'), P('calf_l'))), S = (.44 + .385) / pernaM;
// do espaço do modelo (de frente para +z) para o do boneco (de frente para +x): giro de 90° no eixo y e escala S
const QY = [0, Math.SQRT1_2, 0, Math.SQRT1_2], paraJogo = v => esc(qrot(QY, v), S);
const W = bindM.map(({ q, p }) => ({ q: qmul(QY, q), p: paraJogo(p) })); // pose de ligação no espaço do jogo
const inversas = []; for (let j = 0; j < J; j++) { const { q, p } = W[j], qi = qinv(q), t = esc(qrot(qi, p), -1), x = qrot(qi, [1, 0, 0]), y = qrot(qi, [0, 1, 0]), z = qrot(qi, [0, 0, 1]); inversas.push(x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, t[0], t[1], t[2], 1); }
// pose de referência = pose parada do boneco do jogo: braços e pernas retos para baixo
const L = W.map(({ q, p }, j) => { const k = pai[j]; if (k < 0) return { q, p }; const pq = qinv(W[k].q); return { q: qmul(pq, q), p: qrot(pq, sub(p, W[k].p)) }; });
const R = W.map(x => ({ q: x.q.slice(), p: x.p.slice() })), filhos = j => nomes.map((_, i) => i).filter(i => pai[i] === j);
const refazer = j => { for (const c of filhos(j)) { R[c].q = qnorm(qmul(R[j].q, L[c].q)); R[c].p = add(R[j].p, qrot(R[j].q, L[c].p)); refazer(c); } };
const apontar = (n, filho, alvo) => { const j = idxOsso(n), d = sub(R[idxOsso(filho)].p, R[j].p), dq = deAte(d, alvo); R[j].q = qnorm(qmul(dq, R[j].q)); L[j].q = pai[j] < 0 ? R[j].q : qnorm(qmul(qinv(R[pai[j]].q), R[j].q)); refazer(j); };
for (const l of ['l', 'r']) { const lado = l === 'l' ? -1 : 1; apontar('upperarm_' + l, 'lowerarm_' + l, [0, -1, lado * .06]); apontar('lowerarm_' + l, 'hand_' + l, [.06, -1, lado * .02]); apontar('thigh_' + l, 'calf_' + l, [0, -1, 0]); apontar('calf_' + l, 'foot_' + l, [0, -1, 0]); }
// dedos um pouco fechados: mão relaxada
for (const l of ['l', 'r']) for (const d of ['index', 'middle', 'ring', 'pinky']) for (const k of ['01', '02', '03']) { const j = idxOsso(`${d}_${k}_${l}`); if (j < 0) continue; const eixo = qrot(R[idxOsso('hand_' + l)].q, [1, 0, 0]), a = k === '01' ? .25 : .45, dq = [eixo[0] * Math.sin(a / 2), eixo[1] * Math.sin(a / 2), eixo[2] * Math.sin(a / 2), Math.cos(a / 2)]; L[j].q = qnorm(qmul(qmul(qinv(R[pai[j]].q), dq), R[j].q)); refazer(pai[j]); }
const bolaX = qrot(QY, P('ball_l'))[0] * S; // onde começam os dedos, no espaço do jogo
const quadril = add(esc(add(R[idxOsso('thigh_l')].p, R[idxOsso('thigh_r')].p), .5), [0, 0, 0]);

// ---------- malhas ----------
const prim = (gg, mi) => gg.meshes[mi].primitives[0];
function malha(gg, pr, mapaOssos, regiao) {
  const pos = acc(gg, pr.attributes.POSITION), nor = acc(gg, pr.attributes.NORMAL), uv = acc(gg, pr.attributes.TEXCOORD_0), ji = acc(gg, pr.attributes.JOINTS_0), jw = acc(gg, pr.attributes.WEIGHTS_0), idx = acc(gg, pr.indices), n = pos.length / 3;
  const P2 = new Float32Array(n * 3), N2 = new Int8Array(n * 3), J2 = new Uint8Array(n * 4), W2 = new Uint8Array(n * 4), REG = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], q = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]; const js = [0, 1, 2, 3].map(k => mapaOssos[ji[i * 4 + k]]), ws = [0, 1, 2, 3].map(k => jw[i * 4 + k]);
    let r = 0, infla = 0; if (regiao) { [r, infla] = regiao(p, nomes[js[ws.indexOf(Math.max(...ws))]], js.map((j, k) => [nomes[j], ws[k]])); p = add(p, esc(q, infla)); }
    REG[i] = r; const a = paraJogo(p), b = qrot(QY, q); P2.set(a, i * 3); N2.set(b.map(x => Math.round(x * 127)), i * 3);
    const tot = ws.reduce((s, x) => s + x, 0) || 1; let soma = 0; for (let k = 0; k < 4; k++) { J2[i * 4 + k] = js[k]; const w = k < 3 ? Math.round(ws[k] / tot * 255) : 255 - soma; W2[i * 4 + k] = Math.max(0, w); soma += W2[i * 4 + k]; }
  }
  if (regiao) { // chuteira: os dedos do pé descalço viram um bico liso (suavização de Laplace só nos vértices dos dedos)
    const chave = i => P2.slice(i * 3, i * 3 + 3).map(v => v.toFixed(4)).join(','), grupo = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) { const k = chave(i); if (!grupo.has(k)) grupo.set(k, grupo.size); id[i] = grupo.get(k); }
    const G = grupo.size, viz = Array.from({ length: G }, () => new Set()), pos = new Float64Array(G * 3), dedo = new Uint8Array(G);
    for (let i = 0; i < n; i++) { pos.set(P2.slice(i * 3, i * 3 + 3), id[i] * 3); const js = [0, 1, 2, 3].map(k => mapaOssos[ji[i * 4 + k]]), ws = [0, 1, 2, 3].map(k => jw[i * 4 + k]), dom = nomes[js[ws.indexOf(Math.max(...ws))]]; if (/^ball/.test(dom) || /^foot/.test(dom) && P2[i * 3] > bolaX - .085) dedo[id[i]] = 1; }
    for (let t = 0; t < idx.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) viz[id[idx[t + a]]].add(id[idx[t + b]]);
    for (let it = 0; it < 24; it++) { const nv = Float64Array.from(pos); for (let g = 0; g < G; g++) { if (!dedo[g]) continue; const m = [0, 0, 0]; for (const v of viz[g]) for (let e = 0; e < 3; e++) m[e] += pos[v * 3 + e] / viz[g].size; for (let e = 0; e < 3; e++) nv[g * 3 + e] = pos[g * 3 + e] + (m[e] - pos[g * 3 + e]) * .6; if (pos[g * 3 + 1] < .012) nv[g * 3 + 1] = pos[g * 3 + 1]; } pos.set(nv); }
    for (let i = 0; i < n; i++) if (dedo[id[i]]) P2.set(pos.slice(id[i] * 3, id[i] * 3 + 3), i * 3);
  }
  const U2 = new Uint16Array(uv.length); for (let i = 0; i < uv.length; i++) U2[i] = Math.round(Math.min(1, Math.max(0, uv[i])) * 65535);
  const I2 = n < 65536 ? Uint16Array.from(idx) : Uint32Array.from(idx), b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
  return { n, pos: b64(P2), nor: b64(N2), uv: b64(U2), ji: b64(J2), jw: b64(W2), idx: b64(I2), i32: !(I2 instanceof Uint16Array) };
}
// regiões do uniforme (espaço do modelo, pose em T, y para cima, braços em x)
const Y = n => bindM[idxOsso(n)].p[1], X = n => Math.abs(bindM[idxOsso(n)].p[0]);
const pescoco = Y('neck_01'), ombroX = X('upperarm_l'), cotoveloX = X('lowerarm_l'), joelho = Y('calf_l'), tornozelo = Y('foot_l'), cintura = Y('pelvis') + .06;
console.log({ S, pescoco, ombroX, cotoveloX, joelho, tornozelo, cintura, quadril });
const RG = { PELE: 0, CAM: 1, DET: 2, CAL: 3, MEIA: 4, BORDA: 5, CHUT: 6, SOLA: 7, ANTE: 8, COXA: 9, MAO: 10, GOLA: 11 };
function regiao(p, dom, pesos) {
  const [x, y] = p, ax = Math.abs(x), peso = n => pesos.filter(([m]) => m.startsWith(n)).reduce((s, [, w]) => s + w, 0);
  if (/^(Head)/.test(dom)) return [RG.PELE, 0];
  if (/^neck/.test(dom)) return y < pescoco + .035 ? [RG.GOLA, .006] : [RG.PELE, 0];
  if (/^(index|middle|ring|pinky|thumb|hand)/.test(dom)) return [RG.MAO, 0];
  if (/^lowerarm/.test(dom)) return [RG.ANTE, 0];
  if (/^upperarm/.test(dom)) { const fim = ombroX + (cotoveloX - ombroX) * .5; return ax < fim - .025 ? [RG.CAM, .01] : ax < fim ? [RG.DET, .012] : [RG.ANTE, 0]; }
  if (/^(spine|clavicle)/.test(dom)) return [RG.CAM, .011];
  if (/^pelvis/.test(dom)) return y > cintura ? [RG.CAM, .013] : [RG.CAL, .036];
  if (/^thigh/.test(dom)) { const barra = joelho + (Y('thigh_l') - joelho) * .48; return y > barra ? [RG.CAL, .038 + .03 * Math.max(0, 1 - (y - barra) / .25)] : [RG.COXA, 0]; }
  if (/^calf/.test(dom)) { const topo = joelho - .07; return y > topo ? [RG.COXA, 0] : y > topo - .03 ? [RG.BORDA, .009] : [RG.MEIA, .007]; }
  if (/^(foot|ball)/.test(dom)) return y > tornozelo + .02 && peso('calf') > .2 ? [RG.MEIA, .007] : y < .022 ? [RG.SOLA, .006] : [RG.CHUT, .006];
  return [RG.PELE, 0];
}
const corpo = malha(g, prim(g, 2), skin.joints.map((_, i) => i), regiao), olhos = malha(g, prim(g, 1), skin.joints.map((_, i) => i)), sobr = malha(g, prim(g, 0), skin.joints.map((_, i) => i));
const cabelos = {}; for (const c of ['Hair_Buzzed', 'Hair_SimpleParted', 'Hair_Long', 'Hair_Buns', 'Hair_Beard']) { const h = ler(path.join(dirCab, c + '.gltf')), hs = h.skins[0], mapa = hs.joints.map(j => idxOsso(h.nodes[j].name)); cabelos[c.replace('Hair_', '').toLowerCase()] = malha(h, prim(h, 0), mapa); }
const tex = n => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(TEX, n + '.jpg')).toString('base64'), media = JSON.parse(fs.readFileSync(path.join(TEX, 'media.json')));
const ossos = nomes.map((n, j) => ({ n, p: pai[j], lq: L[j].q.map(v => +v.toFixed(6)), lp: L[j].p.map(v => +v.toFixed(5)), rq: R[j].q.map(v => +v.toFixed(6)), rp: R[j].p.map(v => +v.toFixed(5)) }));
const dados = { versao: 1, fonte: 'Universal Base Characters, Quaternius (CC0 1.0)', S, quadril, ossos, inversas: Buffer.from(new Float32Array(inversas).buffer).toString('base64'), regioes: RG, corpo, olhos, sobr, cabelos, tex: { pele: tex('pele'), olho: tex('olho'), cabelo: tex('cabelo') }, media };
fs.writeFileSync(SAIDA, '/* Personagem base "Universal Base Characters" de Quaternius, licença CC0 1.0 (domínio público). Convertido para este jogo: malha com pesos,\n   ossos na pose parada do boneco e as regiões do uniforme em cada vértice. Gerado por conv_boneco.js; não editar à mão. */\n(function(r){(r.WFM=r.WFM||{}).MODELO=' + JSON.stringify(dados) + ';})(typeof window!==\'undefined\'?window:globalThis);\n');
console.log('ok', (fs.statSync(SAIDA).size / 1024).toFixed(0) + ' KB', 'vértices', corpo.n, Object.keys(cabelos).map(k => k + ':' + cabelos[k].n).join(' '));
