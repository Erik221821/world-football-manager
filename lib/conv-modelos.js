// Converte os .glb feitos no Blender (lib/modelos-blender.py) para lib/modelos-dados.js: cada parte (um material) vira
// posições em Int16 (dentro da caixa do modelo), normais em Int8 e índices em Uint16, tudo em base64 dentro de um .js,
// para o jogo funcionar também abrindo o index.html direto do computador (file://), sem carregar arquivo nenhum.
// Uso: node lib/conv-modelos.js <pasta com os .glb> lib/modelos-dados.js
const fs = require('fs'), path = require('path');
const [, , DIR, SAIDA] = process.argv; if (!DIR || !SAIDA) { console.log('uso: node conv-modelos.js <pasta dos .glb> <saida.js>'); process.exit(1); }
const N = { 5126: Float32Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }, C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function lerGlb(f) {
  const b = fs.readFileSync(f); if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('não é glb: ' + f); let o = 12, json = null, bin = null;
  while (o < b.length) { const n = b.readUInt32LE(o), t = b.readUInt32LE(o + 4), d = b.subarray(o + 8, o + 8 + n); if (t === 0x4e4f534a) json = JSON.parse(d.toString('utf8')); else if (t === 0x004e4942) bin = d; o += 8 + n; }
  return { g: json, bin };
}
function acc({ g, bin }, i) { const a = g.accessors[i], bv = g.bufferViews[a.bufferView], T = N[a.componentType], n = C[a.type], el = T.BYTES_PER_ELEMENT, passo = bv.byteStride || n * el, out = new T(a.count * n), base = (bv.byteOffset || 0) + (a.byteOffset || 0), dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const ler = { 5126: (p) => dv.getFloat32(p, true), 5121: p => dv.getUint8(p), 5123: p => dv.getUint16(p, true), 5125: p => dv.getUint32(p, true) }[a.componentType];
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = ler(base + k * passo + c * el); return out; }
const b64 = ta => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');
const hex = c => '#' + c.slice(0, 3).map(v => Math.round(Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2) * 255).toString(16).padStart(2, '0')).join('');
const saida = {}; let total = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.glb')).sort()) {
  const G = lerGlb(path.join(DIR, f)), g = G.g, nome = path.basename(f, '.glb'), partes = {};
  for (const no of g.nodes || []) { if (no.mesh === undefined) continue; if (no.rotation || no.scale || no.matrix) console.warn('aviso: transformação ignorada em', nome, no.name); const tr = no.translation || [0, 0, 0];
    for (const pr of g.meshes[no.mesh].primitives) { const p = acc(G, pr.attributes.POSITION), n = acc(G, pr.attributes.NORMAL), ix = pr.indices !== undefined ? acc(G, pr.indices) : Uint32Array.from({ length: p.length / 3 }, (_, i) => i), m = g.materials[pr.material] || { name: 'padrao' };
      const P = partes[m.name] = partes[m.name] || { cor: hex((m.pbrMetallicRoughness || {}).baseColorFactor || [.8, .8, .8]), p: [], n: [], i: [] }, b = P.p.length / 3;
      for (let k = 0; k < p.length; k += 3) P.p.push(p[k] + tr[0], p[k + 1] + tr[1], p[k + 2] + tr[2]); for (const v of n) P.n.push(v); for (const v of ix) P.i.push(v + b); } }
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (const P of Object.values(partes)) for (let k = 0; k < P.p.length; k++) { min[k % 3] = Math.min(min[k % 3], P.p[k]); max[k % 3] = Math.max(max[k % 3], P.p[k]); }
  const M = { min: min.map(v => +v.toFixed(4)), max: max.map(v => +v.toFixed(4)), partes: [] }; let tri = 0;
  for (const [nm, P] of Object.entries(partes)) { if (P.p.length / 3 > 65535) throw new Error('parte grande demais: ' + nome + '/' + nm);
    const q = Int16Array.from(P.p, (v, k) => Math.round(((v - M.min[k % 3]) / ((M.max[k % 3] - M.min[k % 3]) || 1)) * 65534 - 32767)), nn = Int8Array.from(P.n, v => Math.round(Math.max(-1, Math.min(1, v)) * 127)), ii = Uint16Array.from(P.i);
    M.partes.push({ m: nm, cor: P.cor, pos: b64(q), nor: b64(nn), idx: b64(ii) }); tri += ii.length / 3; }
  saida[nome] = M; const tam = JSON.stringify(M).length; total += tam; console.log(nome.padEnd(10), String(tri).padStart(6), 'triângulos', (tam / 1024).toFixed(0).padStart(5), 'KB', Object.keys(partes).join(','));
}
fs.writeFileSync(SAIDA, '/* Modelos 3D feitos no Blender para o jogo (lib/modelos-blender.py), convertidos pelo lib/conv-modelos.js. Licença: CC0 (feitos para este jogo). */\n(function(r){(r.WFM=r.WFM||{}).MODELOS=' + JSON.stringify(saida) + ';})(window);\n');
console.log('total', (total / 1024).toFixed(0), 'KB ->', SAIDA);
