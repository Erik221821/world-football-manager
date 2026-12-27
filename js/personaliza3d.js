/* PERSONALIZAÇÃO EM 3D: o que o visual montado tem a mais no boneco (js/aparencia.js escolhe, aqui se desenha).
   Tatuagens e marcas do rosto entram na pele pelo mesmo material do corpo, sem peça a mais; cabelos novos e o barbão são peças
   presas à cabeça; e aqui ficam as comemorações e os gestos de entrada em campo. Tudo inventado e desenhado por código.
   Quem não usa nada disso não paga nada: o material, as peças e as poses são os de sempre. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM, L3 = WF && WF.Leitor3D && WF.Leitor3D.prototype; if (!T || !L3 || !L3.matKit || !L3.festaGol) return;
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, f) => a + (b - a) * f, suave = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, gau = (v, c, l) => Math.exp(-(v - c) * (v - c) / (l * l));

// ---------- corpo e sobrancelha: a mesma malha, com outra forma ----------
L3.corpoParrudo = (d, refeita) => d.corpos.parrudo || (d.corpos.parrudo = refeita(d, d.corpos.forte || d.corpo, (x, y, z, dom) => {
  const az = Math.abs(z), s = z < 0 ? -1 : 1; if (/arm|hand|index|middle|ring|pinky|thumb/.test(dom)) { const k = 1 + .12 * (1 - suave(.45, .62, az)); return [-.028 + (x + .028) * k, 1.319 + (y - 1.319) * k, z]; }
  if (/Head|neck/.test(dom)) return y < 1.47 ? [-.035 + (x + .035) * 1.1, y, z * 1.1] : [x, y, z * (1 + .05 * gau(y, 1.49, .03))]; if (/calf|thigh/.test(dom) && y < .8) return [-.06 + (x + .06) * 1.08, y, s * (.09 + (az - .09) * 1.08)];
  const b = gau(y, 1.05, .14); return [-.03 + (x + .03) * (1 + (x > -.03 ? .34 : .1) * b), y, z * (1 + .15 * b)]; }));
L3.sobrancelha = (d, n, refeita) => { const S = d.sobrs = d.sobrs || {}; if (n > 2) return d.sobr; if (S[n]) return S[n]; const P = d.sobr.attributes.position; let a = 9, b = -9; for (let i = 0; i < P.count; i++) { a = Math.min(a, P.getY(i)); b = Math.max(b, P.getY(i)); } const m = (a + b) / 2, k = n === 1 ? .55 : 1.45; return S[n] = refeita(d, d.sobr, (x, y, z) => [x + (n === 2 ? .0008 : 0), m + (y - m) * k, z]); };

// ---------- tatuagens: nove desenhos em preto e branco numa imagem só (3 x 3), feitos uma vez ----------
let atlas = null; const TAM = 256;
function desenhaTatu(g, n) { // cada quadro: x = volta do braço (emenda dos dois lados), y = do ombro ao punho
  const S = TAM, H = (y, h) => g.fillRect(0, y, S, h), P = (...p) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.fill(); }, R = i => Math.abs(Math.sin(i * 12.9898 + n * 4.1) * 43758.5453) % 1; g.lineCap = 'round'; g.lineJoin = 'round';
  const estrela = (x, y, r, a) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .42 : r, w = a + i * Math.PI / 5; g[i ? 'lineTo' : 'moveTo'](x + Math.sin(w) * q, y - Math.cos(w) * q); } g.closePath(); g.fill(); };
  if (n === 1) { H(56, 34); H(104, 10); H(128, 10); H(176, 22); } // faixas
  else if (n === 2) { for (let i = 0; i < 8; i++) { const x = i * 32; P([x, 60], [x + 32, 60], [x + 16, 132]); P([x + 16, 196], [x - 16, 196], [x, 128]); P([x + 48, 196], [x + 16, 196], [x + 32, 128]); } H(46, 9); H(202, 9); } // pontas
  else if (n === 3) { [[40, 50, 26, .2], [128, 36, 17, .6], [206, 74, 30, 0], [84, 108, 21, .4], [150, 142, 27, .1], [32, 176, 22, .7], [222, 186, 20, .3], [100, 214, 28, 0]].forEach(q => estrela(...q)); } // estrelas
  else if (n === 4) { g.lineWidth = 11; for (let k = 0; k < 6; k++) { g.beginPath(); for (let x = -8; x <= S + 8; x += 4) g.lineTo(x, 34 + k * 38 + Math.sin(x / S * Math.PI * 8 + k * 1.3) * 12); g.stroke(); } for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(12 + R(i) * 232, 20 + (i * 19) % 220, 4 + R(i + 9) * 4, 0, 7); g.fill(); } } // ondas
  else if (n === 5) { for (const x0 of [64, 192]) { g.lineWidth = 7; g.beginPath(); for (let y = 8; y <= 248; y += 6) g.lineTo(x0 + Math.sin(y / 34) * 18, y); g.stroke(); for (let y = 24, i = 0; y < 240; y += 23, i++) { const l = i % 2 ? 1 : -1, x = x0 + Math.sin(y / 34) * 18; g.save(); g.translate(x + l * 23, y - 8); g.rotate(l * -.55); g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(0, -17, 22, 0); g.quadraticCurveTo(0, 17, -22, 0); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-16, 0); g.lineTo(16, 0); g.stroke(); g.restore(); } } } // folhas
  else if (n === 6) { g.lineWidth = 6; for (let j = -1; j < 10; j++) for (let i = -1; i < 9; i++) { const x = i * 32 + (j % 2 ? 16 : 0), y = j * 27; g.beginPath(); g.arc(x, y, 19, .15, Math.PI - .15); g.stroke(); if ((i + j * 3) % 4 === 0) { g.beginPath(); g.arc(x, y + 5, 10, 0, 7); g.fill(); } } } // escamas
  else if (n === 7) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 32 + i * 64, y = 32 + j * 64; P([x, y - 30], [x + 26, y], [x, y + 30], [x - 26, y]); g.globalCompositeOperation = 'destination-out'; P([x, y - 17], [x + 14, y], [x, y + 17], [x - 14, y]); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.beginPath(); g.arc(x + 32, y + 32, 6, 0, 7); g.fill(); } } // losangos
  else if (n === 8) { for (const [x, y, k] of [[52, 10, 1], [180, 0, 1.12], [116, 118, 1], [236, 128, .9]]) for (const dx of [0, -S]) { const f = (a, b) => [x + dx + a * k, y + b * k]; P(f(14, 0), f(-26, 66), f(0, 60), f(-16, 120), f(34, 42), f(8, 48), f(30, 0)); } } // raios
  else { for (let j = 0; j < 7; j++) { const y = 14 + j * 36; g.lineWidth = 5; g.beginPath(); for (let x = -8; x <= S + 8; x += 4) g.lineTo(x, y + Math.sin(x / S * Math.PI * 4 + j) * 9); g.stroke(); for (let i = 0; i < 6; i++) { const x = (i * 43 + j * 21) % S; if ((i + j) % 3 === 0) estrela(x, y + 18, 13, R(i + j)); else if ((i + j) % 3 === 1) { g.beginPath(); g.arc(x, y + 18, 11, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x + 4, y + 15, 7, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; } else P([x, y + 4], [x + 13, y + 18], [x, y + 32], [x - 13, y + 18]); } } } // fechada: tudo misturado
}
function imagemTatu() { const c = document.createElement('canvas'); c.width = c.height = TAM * 3; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; for (let n = 1; n <= 9; n++) { const q = document.createElement('canvas'); q.width = q.height = TAM; const h = q.getContext('2d'); h.fillStyle = h.strokeStyle = '#fff'; desenhaTatu(h, n); g.drawImage(q, (n - 1) % 3 * TAM, Math.floor((n - 1) / 3) * TAM); } return c; }
const GLSL = `uniform sampler2D uTx; uniform vec4 uTat; uniform float uRos; uniform vec3 uRosC;
float tinta(float n, vec2 q) { if (n < .5 || q.y < .01 || q.y > .99) return 0.0; float i = n - 1.0; vec2 o = vec2(mod(i, 3.0), 2.0 - floor(i / 3.0 + .01)); return textureLod(uTx, (o + clamp(vec2(fract(q.x), 1.0 - q.y), .012, .988)) / 3.0, clamp(log2(max(pxR * 900.0, 1.0)), 0.0, 4.0)).a; }
vec3 marcas(vec3 c, vec3 p) { float az = abs(p.z), y = p.y, x = p.x, k = 0.0;
  if (y > 1.2 && az > .22) k = tinta(p.z < 0.0 ? uTat.x : uTat.y, vec2(atan(y - 1.319, x + .026) / 6.2832 + .5, (az - .3) / .37));
  else if (y < .52 && y > .1) k = tinta(uTat.z * step(0.0, p.z), vec2(atan(az - .093, x + .066) / 6.2832 + .5, (.52 - y) / .4));
  else if (y > 1.385 && y < 1.475 && x < .055) k = tinta(uTat.w, vec2(atan(p.z, x + .02) / 3.1416 + .5, (1.485 - y) / .12));
  c = mix(c, c * .16 + vec3(.012, .022, .03), k * .84);
  if (uRos > .5 && x > .04 && y > 1.48) { float d = pxR;
    if (uRos < 1.5) { vec2 q = vec2(p.z, y) * 210.0, i = floor(q); float r = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), r2 = fract(r * 57.3); float s = step(.5, r) * smoothstep(.36, .12, length(fract(q) - vec2(.35 + .3 * r2, .35 + .3 * fract(r2 * 9.0)))); c = mix(c, c * vec3(.6, .42, .34), s * .75 * smoothstep(.024, .008, abs(y - 1.523)) * smoothstep(.066, .05, az)); }
    else if (uRos < 2.5) { float l = abs((p.z - .046) * .8 - (y - 1.512) * .5), s = smoothstep(.0026 + d, .0008, l) * smoothstep(.026, .02, abs(y - 1.512)) * step(0.0, p.z); float t = smoothstep(.0016 + d, .0004, abs(mod(y, .009) - .0045)) * smoothstep(.0075, .006, l) * smoothstep(.02, .015, abs(y - 1.512)) * step(0.0, p.z); c = mix(c, c * vec3(.86, .5, .46) + vec3(.08, .02, .02), max(s, t * .7) * .85); }
    else { float s = smoothstep(.0068 + d, .0048, abs(y - 1.5265 + (az - .034) * .08)) * smoothstep(.0215 + d, .019, abs(az - .036)); c = mix(c, uRosC, s * .93); } }
  return c; }
`;
const matKit = L3.matKit; L3.matKit = function (k, d) { // o material do corpo ganha tinta na pele só para quem tem tatuagem ou marca no rosto
  const m = matKit.call(this, k, d); if (!k.tat || m.userData.tatu || !d || d.mod !== 'realista') return m; m.userData.tatu = 1; const v = k.tat.split(',').map(Number), tx = this.texTatu = this.texTatu || this.guardar(new T.CanvasTexture(atlas = atlas || imagemTatu())); tx.generateMipmaps = true; tx.minFilter = T.LinearMipmapLinearFilter; tx.anisotropy = 4;
  const u = { uTx: { value: tx }, uTat: { value: new T.Vector4(v[0], v[1], v[2], v[3]) }, uRos: { value: v[4] || 0 }, uRosC: { value: new T.Color(k.rosc || '#14161a') } }, antes = m.onBeforeCompile, ch = m.customProgramCacheKey; m.customProgramCacheKey = () => ch.call(m) + 'tatu';
  m.onBeforeCompile = function (sh, r) { antes.call(this, sh, r); Object.assign(sh.uniforms, u); sh.fragmentShader = sh.fragmentShader.replace('vec3 tecido(vec3 p', GLSL + 'vec3 tecido(vec3 p').replace('if (plR > .5) corR = traco(corR, vRest);', 'if (plR > .5) corR = marcas(traco(corR, vRest), vRest);'); }; return m;
};

// ---------- cabelos novos, barbão e o risco na sobrancelha ----------
const acessorios = L3.acessorios; L3.acessorios = function (b, ap) {
  acessorios.call(this, b, ap); const d = b.dec, x = ap.extra, novo = ['cachos', 'franja', 'coques', 'mullet', 'lateral', 'dreads'].includes(x); if (!novo && !ap.barbao && ap.sob !== 3) return;
  const R = d.mod === 'realista', cab = ap.cab, esc = k => '#' + new T.Color(cab).multiplyScalar(k).getHexString(), v = [], S = R ? 1 : 1.06, H = (a, y, z) => R ? [a, y, z] : [a * 1.04 - .013, (y - 1.546) * 1.06 + 1.579, z * 1.06], add = (g, cor, a, y, z) => { g.scale(S, S, S); v.push([g, cor, ...H(a, y, z)]); }, bola = (r, a, y, z) => new T.SphereGeometry(r, 10, 7).scale(a || 1, y || 1, z || 1);
  const fio = (a, r0, y0, comp, gr, cor, abre, gomos) => { const n = gomos || 1; for (let i = 0; i < n; i++) { const f = (i + .5) / n, q = new T.CylinderGeometry(gr * (1 - .25 * i / n), gr * (1 - .25 * (i + 1) / n) * (n > 1 ? .82 : .6), comp / n * 1.12, 6), ab = abre * (1 + f * .4); q.rotateZ(-Math.cos(a) * ab); q.rotateX(Math.sin(a) * ab); add(q, i % 2 ? esc(.86) : cor, -.012 + Math.cos(a) * (r0 + ab * comp * f), y0 - comp * f, Math.sin(a) * (r0 * .92 + ab * comp * f)); } };
  if (x === 'cachos') for (let i = 0; i < 92; i++) { const a = i * 2.39996, e = Math.acos(1 - (i + .5) / 92 * 1.32), s = Math.sin(e), px = Math.cos(a) * s; if (px > .5 && e > 1.0) continue; add(new T.TorusGeometry(.0115 + i % 3 * .002, .0052, 5, 9).rotateX(i).rotateY(i * 1.7), i % 4 ? cab : esc(1.22), -.014 + px * .101, 1.578 + Math.cos(e) * .094, s * Math.sin(a) * .088); }
  else if (x === 'franja') for (let i = 0; i < 15; i++) { const z = (i - 7) * .0088, q = bola(.0145, .55, 2.25, .66); q.rotateZ(.3); q.rotateX((i - 5) * .035); add(q, i % 3 ? cab : esc(.85), .091 - Math.abs(z) * .36, 1.592 - (i % 2) * .004, z); }
  else if (x === 'coques') for (const s of [1, -1]) { add(bola(.031), cab, -.035, 1.652, s * .056); add(new T.TorusGeometry(.018, .006, 6, 16).rotateX(Math.PI / 2 - s * .6), '#20242c', -.032, 1.632, s * .045); for (let i = 0; i < 6; i++) add(new T.TorusGeometry(.021, .0042, 5, 14).rotateY(i * .52), esc(.8), -.035, 1.652, s * .056); }
  else if (x === 'mullet') for (let k = 0; k < 2; k++) for (let i = 0; i < 20; i++) fio(mix(1.95, 4.33, i / 19), .074 + k * .007, 1.54 - k * .014, .105 + i * 7 % 5 * .007, .0115, k ? esc(.78) : esc(.62), -.2, 2);
  else if (x === 'lateral') for (let i = 0; i < 26; i++) { const f = i / 25, a = mix(.62, 2.5, f), q = bola(.024, 1.15, .72, 2.0); q.rotateX(-.16); q.rotateZ(a - Math.PI / 2); add(q, i % 3 ? cab : esc(.86), Math.cos(a) * .088 - .012, 1.562 + Math.sin(a) * .094, (i % 2 ? .008 : -.008) + .006); }
  else if (x === 'dreads') { for (let i = 0; i < 34; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 34), q = bola(.0135, 1, .8, 1); add(q, i % 3 ? cab : esc(.84), -.018 + Math.cos(a) * r * .083, 1.56 + Math.sqrt(1 - r * r * .86) * .098, Math.sin(a) * r * .074); } for (let i = 0; i < 24; i++) fio(mix(1.72, 4.56, i / 23), .08, 1.592 - i % 2 * .012, .17 + i * 5 % 7 * .008, .0088, i % 4 === 1 ? esc(1.2) : cab, .06, 4); }
  if (ap.barbao) { for (let i = 0; i < 26; i++) { const f = i / 25 * 2 - 1, a = f * 1.35, q = bola(.0155, .8, 1.5, .85); add(q, i % 3 ? esc(.72) : esc(.6), .012 + Math.cos(a) * .072, 1.449 + f * f * .046, Math.sin(a) * .062); } for (let i = 0; i < 9; i++) { const z = (i - 4) * .0085; add(bola(.014, .8, 1.7, .8), i % 2 ? esc(.72) : esc(.62), .086 - Math.abs(z) * .5, 1.434 + Math.abs(z) * .5, z); } }
  if (ap.sob === 3 && R) { const m = b.raiz.children.find(o => o.isSkinnedMesh && o.geometry === d.sobr); if (m) m.material = this.matRisco(cab, d); }
  if (v.length) { const j = d.nome.indexOf('Head'), m = new T.Mesh(this.guardar(this.juntar(v)), this.mPessoa || this.mCorpo); m.applyMatrix4(d.inv[j]); m.castShadow = !ap.leve && this.nivel > 1; b.malhaCorpo.skeleton.bones[j].add(m); }
};

L3.matRisco = function (cab, d) { // a mesma sobrancelha, com uma falha fina de um lado só
  const o = this.matCabelo(cab, d, 'sobr'), R = this.riscos = this.riscos || {}; if (R[cab]) return R[cab]; const m = R[cab] = this.guardar(o.clone()); m.userData.pessoa = true; m.customProgramCacheKey = () => o.customProgramCacheKey() + 'risco';
  m.onBeforeCompile = function (sh, r) { o.onBeforeCompile.call(m, sh, r); sh.vertexShader = 'varying vec3 vRisco;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRisco = position;'); sh.fragmentShader = 'varying vec3 vRisco;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (abs(vRisco.z - .0425 - (vRisco.y - 1.565) * .3) < .0016) discard;'); }; return m;
};

// ---------- comemorações ----------
const NOVAS = [[/rever/i, 10], [/beb/i, 11], [/rob/i, 12], [/guitar/i, 13], [/arqueiro/i, 14], [/est[aá]tua/i, 15], [/joelho/i, 0], [/c[eé]u/i, 3], [/soco/i, 8]];
const estilo = L3.estiloGol; L3.estiloGol = function (a, b) { const n = this.cfg.comemora && this.cfg.comemora[a.id]; if (n) for (const [r, i] of NOVAS) if (r.test(n)) return i; return estilo.call(this, a, b); };
const FESTA = {
  10: ({ ta, braco, perna, c, R, N }) => { const q = suave(.1, .5, ta % 2.6) * (1 - suave(1.5, 2, ta % 2.6)); R.rotation.set(0, 0, -.95 * q); N.rotation.set(0, 0, -.35 * q + .12 * (1 - q)); braco(0, mix(1.1, .3, q), mix(.2, .9, q), mix(.15, 1.5, q), 0); braco(1, mix(-.5, -.95, q), mix(.3, -.5, q), .15, 0); perna(0, .1 * q, -.12 * q - .05); perna(1, -.2 * q, -.18 * q - .05); c.position.y = -.02 * q; }, // reverência
  11: ({ ta, braco, perna, c, R, N }) => { const q = Math.sin(ta * 3.4); R.rotation.set(q * .1, q * .2, -.08); N.rotation.set(q * .08, 0, -.32); braco(0, .22 + q * .12, .95, 1.55, -1.1); braco(1, -.22 + q * .12, .85, 1.55, 1.1); perna(0, .04, -.1, .1 + q * .05); perna(1, .04, -.1, -.1 + q * .05); c.position.y = -.015; }, // embala o bebê
  12: ({ ta, braco, perna, c, R, N }) => { const p = Math.floor(ta * 2.6), f = suave(0, .35, ta * 2.6 - p), v = (a, b) => mix(p % 2 ? a : b, p % 2 ? b : a, f); R.rotation.set(0, v(.45, -.45), 0); N.rotation.set(0, v(-.5, .5), 0); braco(0, .12, v(0, 1.5), 1.55, 0); braco(1, -.12, v(1.5, 0), 1.55, 0); perna(0, v(.55, 0), v(-.9, -.04), .06); perna(1, v(0, .55), v(-.04, -.9), -.06); c.position.y = -.01; }, // robô: anda aos trancos
  13: ({ ta, braco, perna, c, R, N }) => { const q = Math.sin(ta * 13), l = Math.sin(ta * 3.2); R.rotation.set(0, -.25, .16 + l * .08); N.rotation.set(0, .1, -.2 + Math.abs(l) * .35); braco(0, 1.0, .75, .95, -.35 + l * .1); braco(1, -.22, .35 + q * .12, 1.35, .75); perna(0, .5, -.75, .22); perna(1, -.18, -.35, -.2); c.position.y = -.1 + Math.abs(q) * .01; }, // guitarra
  14: ({ ta, braco, perna, c, R, N }) => { const t = ta % 2.4, e = suave(.15, 1.1, t), s = suave(1.25, 1.35, t), k = e * (1 - s); R.rotation.set(0, .95, .06); N.rotation.set(0, -.85, .22); braco(0, 1.45, .75, .06, 0); braco(1, mix(-.4, -.55, k), mix(1.15, .5, k), mix(.8, 2.35, k) * (1 - s * .7), .3); perna(0, .22, -.3, .16); perna(1, -.28, -.4, -.12); c.position.y = -.06; }, // arqueiro: puxa a corda e solta para o alto
  15: ({ ta, braco, perna, c, R, N }) => { const e = suave(0, .35, ta); R.rotation.set(0, 0, .1 * e); N.rotation.set(0, .25 * e, .22 * e); braco(0, .62 * e, -.22 * e, 1.25 * e, -1.25 * e); braco(1, -.62 * e, -.22 * e, 1.25 * e, 1.25 * e); perna(0, .05, -.03, .16 * e); perna(1, .05, -.03, -.16 * e); c.position.y = 0; } // estátua: parado, peito aberto, mãos na cintura
};
const festa = L3.festaGol; L3.festaGol = function (a, b, sp, ta, o) { if (this.autorGolId && a.id === this.autorGolId && sp <= 1.6) { const f = FESTA[this.estiloGol(a, b)]; if (f) { f({ ta, ...o }); return true; } } return festa.call(this, a, b, sp, ta, o); };

// ---------- entrada em campo ----------
const ENTRA = {
  ceu: ({ braco, N, R, ta }) => { const e = suave(0, .4, ta); braco(0, .16, 2.9 * e, .06, 0); braco(1, -.16, 2.9 * e, .06, 0); N.rotation.set(0, 0, .5 * e); R.rotation.set(0, 0, .08 * e); },
  acena: ({ braco, N, ta }) => { const q = Math.sin(ta * 6); braco(1, -.42 + q * .2, 2.75, .35 + q * .15, 0); braco(0, .12, .06, .15); N.rotation.set(0, Math.sin(ta * .9) * .5, .15); },
  pulinhos: ({ braco, perna, c, R, N, ta }) => { const q = Math.abs(Math.sin(ta * 6.4)); c.position.y = q * .2; R.rotation.set(0, 0, -.04); N.rotation.set(0, 0, .05); braco(0, .22, .15, .55); braco(1, -.22, .15, .55); perna(0, .12, -.42 * (1 - q) - .08); perna(1, .12, -.42 * (1 - q) - .08); },
  abre: ({ braco, N, R, ta }) => { const e = suave(0, .6, ta); braco(0, 1.45 * e, .2, .08, 0); braco(1, -1.45 * e, .2, .08, 0); N.rotation.set(0, 0, .42 * e); R.rotation.set(0, 0, .12 * e); },
  escudo: ({ braco, N, R, ta }) => { const e = suave(0, .4, ta); braco(1, -.12 * e, .62 * e, 2.1 * e, 1.1 * e); braco(0, .1, .03, .12); N.rotation.set(0, Math.sin(ta * .7) * .3, .1); R.rotation.set(0, 0, .04); },
  guerra: ({ braco, N, R, c, ta }) => { const q = Math.sin(ta * 5.2) * .5 + .5; braco(0, .5, 1.5 + q * 1.0, .5, 0); braco(1, -.5, 1.5 + q * 1.0, .5, 0); N.rotation.set(0, Math.sin(ta * .8) * .4, .2); R.rotation.set(0, 0, .05); c.position.y = q * .03; }
};
for (const k in ENTRA) L3.POSES['ent_' + k] = ENTRA[k];
const LIVRE = { acena: 1, aplaude: 1 }, desenhar = L3.desenhar, usou = []; L3.desenhar = function (co, dt) { // parado, antes da bola rolar, o seu atleta faz o gesto escolhido; não muda nada da partida: a ação volta ao que era depois de desenhar
  const E = this.cfg && this.cfg.entradas; if (!E || !co.evento || co.evento.tipo !== 'ENTRADA') return desenhar.call(this, co, dt); usou.length = 0; let foco = null; const livre = this.livre;
  if (co.gesto === 1) { co.gesto = 2; for (const id in E) { const a = co.P.get(id); if (a) a.tEnt = 0; } } // sorteio feito, todos nos seus lugares: a câmera mostra o gesto de perto
  for (const id in E) { const a = co.P.get(id); if (!a || !ENTRA[E[id]]) continue; if ((!a.acao || LIVRE[a.acao]) && (a.vel || 0) < .6 && !a.papel) { a.tEnt = (a.tEnt || 0) + (dt || 0); if (a.tEnt < 7) { usou.push(a, a.acao, a.ta); a.acao = 'ent_' + E[id]; a.ta = a.tEnt; if (co.gesto === 2 && !foco && a.tEnt < 2.6) foco = a; } } else a.tEnt = 0; }
  if (foco && livre) { const x = foco.x - 52.5, z = foco.y - 34, d = 5 - foco.tEnt * .35, g = (foco.dir || 0) + .25; this.livre = { de: [x + Math.cos(g) * d, 1.6, z + Math.sin(g) * d], para: [x, 1.45, z], fov: 42, corta: true }; livre.corta = true; }
  const r = desenhar.call(this, co, dt); this.livre = livre; for (let i = 0; i < usou.length; i += 3) { usou[i].acao = usou[i + 1]; usou[i].ta = usou[i + 2]; } return r;
};
WF.Personaliza3D = { ENTRA, FESTA, imagemTatu };
})(window);
