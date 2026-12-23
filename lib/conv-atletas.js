// Converte os corpos "Realistas" (MakeHuman/MPFB, CC0) gerados por lib/atletas-blender.py para lib/atletas-dados.js.
// O esqueleto fica com os MESMOS ossos, na mesma ordem e com o mesmo giro de cada osso na pose em T do personagem clássico
// (lib/boneco-dados.js); só as juntas mudam de lugar (as do MakeHuman). Assim as animações de lib/animacoes-dados.js e todas as
// poses de js/corpo3d.js servem para os dois sem conversão nenhuma.
// Uso:
//   node lib/conv-atletas.js direcoes <direcoes_q.json>                 (direções da pose em T do clássico, para o Blender)
//   node lib/conv-atletas.js <pasta de saída do Blender> <lib/atletas-dados.js>
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { globalThis: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, 'boneco-dados.js'), 'utf8'), ctx); const Q = ctx.globalThis.WFM.MODELO;
// ---------- matemática mínima (quatérnios [x, y, z, w]) ----------
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qinv = q => [-q[0], -q[1], -q[2], q[3]], qrot = (q, v) => { const p = qmul(qmul(q, [v[0], v[1], v[2], 0]), qinv(q)); return [p[0], p[1], p[2]]; };
const qnorm = q => { const l = Math.hypot(...q); return q.map(x => x / l); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], esc = (a, s) => a.map(x => x * s), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => esc(a, 1 / Math.hypot(...a));
const deAte = (a, b) => { a = unit(a); b = unit(b); const d = dot(a, b); if (d > .99999) return [0, 0, 0, 1]; if (d < -.99999) return [1, 0, 0, 0]; const c = cross(a, b); return qnorm([c[0], c[1], c[2], 1 + d]); };
function mat2qp(m) { const p = [m[12], m[13], m[14]], [m00, m10, m20, m01, m11, m21, m02, m12, m22] = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]], tr = m00 + m11 + m22; let q;
  if (tr > 0) { const s = .5 / Math.sqrt(tr + 1); q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, .25 / s]; } else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); q = [.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; } else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); q = [(m01 + m10) / s, .25 * s, (m12 + m21) / s, (m02 - m20) / s]; } else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); q = [(m02 + m20) / s, (m12 + m21) / s, .25 * s, (m10 - m01) / s]; }
  return { q: qnorm(q), p }; }
// ---------- esqueleto do clássico: nomes, pais e giro de cada osso na pose em T (espaço do jogo: frente +x, cima +y, esquerda -z) ----------
const O = Q.ossos, nomes = O.map(o => o.n), pai = O.map(o => o.p), J = O.length, ix = n => nomes.indexOf(n);
const invQ = (() => { const b = Buffer.from(Q.inversas, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); })();
const TB = nomes.map((_, j) => { const m = Array.from(invQ.slice(j * 16, j * 16 + 16)), qi = mat2qp(m).q, qw = qinv(qi); return { q: qw, p: esc(qrot(qw, [m[12], m[13], m[14]]), -1) }; });
const doBlender = v => [-v[1], v[2], -v[0]], paraBlender = v => [-v[2], -v[0], v[1]]; // Blender: frente -y, esquerda +x, cima +z

if (process.argv[2] === 'direcoes') { // direção de cada osso até o filho na pose em T do clássico, em coordenadas do Blender
  const d = (a, b) => unit(paraBlender(sub(TB[ix(b)].p, TB[ix(a)].p))).map(x => +x.toFixed(4)), out = {};
  for (const s of ['l', 'r']) Object.assign(out, { ['upperarm_' + s]: d('upperarm_' + s, 'lowerarm_' + s), ['lowerarm_' + s]: d('lowerarm_' + s, 'hand_' + s), ['hand_' + s]: d('hand_' + s, 'middle_01_' + s), ['thigh_' + s]: d('thigh_' + s, 'calf_' + s), ['calf_' + s]: d('calf_' + s, 'foot_' + s) });
  fs.writeFileSync(process.argv[3], JSON.stringify(out)); console.log(out); process.exit(0);
}
const PASTA = process.argv[2], SAIDA = process.argv[3], E = JSON.parse(fs.readFileSync(path.join(PASTA, 'atletas.json'), 'utf8')), JM = E.juntas;
// ---------- juntas do MakeHuman no espaço do jogo ----------
const deMH = n => n === 'root' ? 'Root' : n === 'Head' ? 'head' : n, pontaDe = n => { const m = /^(.*)_04_leaf_(l|r)$/.exec(n); return m ? m[1] + '_03_' + m[2] : /^ball_leaf_/.test(n) ? n.replace('ball_leaf_', 'ball_') : null; };
const cru = n => { const p = pontaDe(n); if (p) return JM[p].cauda; if (!JM[deMH(n)]) throw new Error('sem junta ' + n); return JM[deMH(n)].cabeca; };
const PB = n => doBlender(cru(n)), pernaMH = Math.hypot(...sub(PB('calf_l'), PB('thigh_l'))) + Math.hypot(...sub(PB('foot_l'), PB('calf_l'))), S = (.44 + .385) / pernaMH; // perna do tamanho da do boneco
const DX = TB[ix('pelvis')].p[0] - PB('pelvis')[0] * S; // quadril no mesmo ponto do clássico (frente/trás)
const paraJogo = v => add(esc(doBlender(v), S), [DX, 0, 0]);
const W = nomes.map((n, j) => ({ q: TB[j].q, p: paraJogo(cru(n)) })); // pose de ligação: giro do clássico, junta do MakeHuman
const inversas = []; for (let j = 0; j < J; j++) { const { q, p } = W[j], qi = qinv(q), t = esc(qrot(qi, p), -1), x = qrot(qi, [1, 0, 0]), y = qrot(qi, [0, 1, 0]), z = qrot(qi, [0, 0, 1]); inversas.push(x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, t[0], t[1], t[2], 1); }
// pose de referência = pose parada do boneco do jogo: braços e pernas retos para baixo (igual ao conv-boneco.js)
const L = W.map(({ q, p }, j) => { const k = pai[j]; if (k < 0) return { q, p }; const pq = qinv(W[k].q); return { q: qmul(pq, q), p: qrot(pq, sub(p, W[k].p)) }; });
const R = W.map(x => ({ q: x.q.slice(), p: x.p.slice() })), filhos = j => nomes.map((_, i) => i).filter(i => pai[i] === j);
const refazer = j => { for (const c of filhos(j)) { R[c].q = qnorm(qmul(R[j].q, L[c].q)); R[c].p = add(R[j].p, qrot(R[j].q, L[c].p)); refazer(c); } };
const apontar = (n, filho, alvo) => { const j = ix(n), d = sub(R[ix(filho)].p, R[j].p), dq = deAte(d, alvo); R[j].q = qnorm(qmul(dq, R[j].q)); L[j].q = pai[j] < 0 ? R[j].q : qnorm(qmul(qinv(R[pai[j]].q), R[j].q)); refazer(j); };
for (const l of ['l', 'r']) { const lado = l === 'l' ? -1 : 1; apontar('upperarm_' + l, 'lowerarm_' + l, [0, -1, lado * .06]); apontar('lowerarm_' + l, 'hand_' + l, [.06, -1, lado * .02]); apontar('thigh_' + l, 'calf_' + l, [0, -1, 0]); apontar('calf_' + l, 'foot_' + l, [0, -1, 0]); }
for (const l of ['l', 'r']) for (const d of ['index', 'middle', 'ring', 'pinky']) for (const k of ['01', '02', '03']) { const j = ix(`${d}_${k}_${l}`); if (j < 0) continue; const eixo = qrot(R[ix('hand_' + l)].q, [1, 0, 0]), a = k === '01' ? .25 : .45, dq = [eixo[0] * Math.sin(a / 2), eixo[1] * Math.sin(a / 2), eixo[2] * Math.sin(a / 2), Math.cos(a / 2)]; L[j].q = qnorm(qmul(qmul(qinv(R[pai[j]].q), dq), R[j].q)); refazer(pai[j]); }
const quadril = esc(add(R[ix('thigh_l')].p, R[ix('thigh_r')].p), .5);
// ---------- malhas ----------
const Y = n => W[ix(n)].p[1], AZ = n => Math.abs(W[ix(n)].p[2]);
const pescoco = Y('neck_01'), ombroZ = AZ('upperarm_l'), cotoveloZ = AZ('lowerarm_l'), joelho = Y('calf_l'), tornozelo = Y('foot_l'), cintura = Y('pelvis') + .055, coxa = Y('thigh_l'), barra = joelho + (coxa - joelho) * .47;
console.log({ S: +S.toFixed(4), pescoco, ombroZ, cotoveloZ, joelho, tornozelo, cintura, barra, altura: Math.max(...E.biotipos.atleta.pos.map(p => p[2])) * S });
function roupa(p, dom) { // quanto o pano fica acima da pele (camisa folgada, calção largo que abre na barra, meião sobre a canela)
  const y = p[1], az = Math.abs(p[2]);
  if (/^(Head|neck)/.test(dom)) return 0;
  if (/^(index|middle|ring|pinky|thumb|hand|lowerarm)/.test(dom)) return 0;
  if (/^upperarm/.test(dom)) { const fim = ombroZ + (cotoveloZ - ombroZ) * .55; return az < fim ? .008 : 0; }
  if (/^(spine|clavicle)/.test(dom)) return y > pescoco - .05 ? .004 : .009;
  if (/^pelvis/.test(dom)) return y > cintura ? .009 : .013;
  if (/^thigh/.test(dom)) return y > barra ? .012 + .016 * Math.max(0, 1 - (y - barra) / .18) : 0;
  if (/^calf/.test(dom)) return y < joelho - .06 ? .005 : 0;
  return 0;
}
const mapaOsso = n => { let m = n === 'Root' ? 'root' : n === 'head' ? 'Head' : n; while (ix(m) < 0) { const k = JM[m] && JM[m].pai; if (!k) throw new Error('osso sem par ' + n); m = k === 'Root' ? 'root' : k === 'head' ? 'Head' : k; } return ix(m); };
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
function malha(M, inflar) {
  const n = M.pos.length, P2 = new Float32Array(n * 3), N2 = new Int8Array(n * 3), J2 = new Uint8Array(n * 4), W2 = new Uint8Array(n * 4), U2 = new Uint16Array(n * 2);
  for (let i = 0; i < n; i++) {
    const p = paraJogo(M.pos[i]), q = doBlender(M.nor[i]), ws = M.pesos[i].length ? M.pesos[i] : [['head', 1]], js = ws.map(([b]) => mapaOsso(b)), dom = nomes[js[0]];
    const inf = inflar ? roupa(p, dom) : 0; P2.set(add(p, esc(q, inf)), i * 3); N2.set(q.map(x => Math.round(Math.max(-1, Math.min(1, x)) * 127)), i * 3);
    const tot = ws.reduce((s, [, w]) => s + w, 0) || 1; let soma = 0; for (let k = 0; k < 4; k++) { J2[i * 4 + k] = k < js.length ? js[k] : 0; const w = k < ws.length ? (k < 3 ? Math.round(ws[k][1] / tot * 255) : 255 - soma) : 0; W2[i * 4 + k] = Math.max(0, Math.min(255 - soma, w)); soma += W2[i * 4 + k]; }
    if (soma < 255) W2[i * 4] += 255 - soma;
    U2[i * 2] = Math.round(Math.min(1, Math.max(0, M.uv[i][0])) * 65535); U2[i * 2 + 1] = Math.round(Math.min(1, Math.max(0, M.uv[i][1])) * 65535);
  }
  const I = M.tri.flat(), I2 = n < 65536 ? Uint16Array.from(I) : Uint32Array.from(I);
  return { n, pos: b64(P2), nor: b64(N2), uv: b64(U2), ji: b64(J2), jw: b64(W2), idx: b64(I2), i32: !(I2 instanceof Uint16Array) };
}
const corpo = malha(E.biotipos.atleta, true), variantes = {}; // magro e forte: mesma malha (mesmos pesos, UV e triângulos), só a forma muda
for (const k of ['magro', 'forte']) { const m = malha(E.biotipos[k], true); variantes[k] = { pos: m.pos, nor: m.nor }; }
const X = E.extras, cabelos = {}; for (const k in X) if (k.startsWith('cabelo_')) cabelos[k.slice(7)] = malha(X[k]);
const url = (f, tipo) => `data:image/${tipo};base64,` + fs.readFileSync(path.join(PASTA, f)).toString('base64');
const tex = { pele: url('pele.jpg', 'jpeg'), olho: url('olho.jpg', 'jpeg'), sobr: url('sobrancelha.png', 'png') }; for (const k in cabelos) tex['cab_' + k] = url('cabelo_' + k + '.png', 'png');
const TX = E.texturas, media = { pele: TX.pele, cabelo: {} }; for (const k in cabelos) media.cabelo[k] = +(TX['cabelo_' + k][0]).toFixed(4);
const ossos = nomes.map((n, j) => ({ n, p: pai[j], lq: L[j].q.map(v => +v.toFixed(6)), lp: L[j].p.map(v => +v.toFixed(5)), rq: R[j].q.map(v => +v.toFixed(6)), rp: R[j].p.map(v => +v.toFixed(5)) }));
const dados = { versao: 1, fonte: 'MakeHuman / MPFB 2 (malhas, texturas e esqueleto CC0 1.0)', S, quadril, ossos, inversas: b64(new Float32Array(inversas)), corpo, variantes, olhos: malha(X.olhos), sobr: malha(X.sobrancelha), cabelos, tex, media };
fs.writeFileSync(SAIDA, '/* Corpos "Realistas" dos jogadores: MakeHuman (makehuman_system_assets, licença CC0 1.0), montados com o MPFB 2 no Blender\n   (lib/atletas-blender.py) e convertidos por lib/conv-atletas.js para o esqueleto do personagem clássico. Não editar à mão. */\n(function(r){(r.WFM=r.WFM||{}).ATLETA=' + JSON.stringify(dados) + ';})(typeof window!==\'undefined\'?window:globalThis);\n');
console.log('ok', (fs.statSync(SAIDA).size / 1024).toFixed(0) + ' KB', 'corpo', corpo.n, 'vértices', Object.keys(cabelos).map(k => k + ':' + cabelos[k].n).join(' '));
