/* ESTÁDIO 3D mais bonito: cobertura com estrutura metálica treliçada, faixa de refletores na borda do teto, camarotes de vidro
   entre os anéis, cadeiras com divisões, torres de refletores treliçadas (estádios pequenos), bancos de reservas com concha de
   acrílico, telões com moldura e placas de LED que brilham de verdade. Os modelos maiores (torre, banco, avião) foram feitos no
   Blender (lib/modelos-blender.py) e vêm embutidos em lib/modelos-dados.js. Apagar este arquivo volta ao estádio anterior. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM; if (!T || !WF || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype, PI = Math.PI;

// ---------- modelos do Blender: Int16/Int8/Uint16 em base64 -> BufferGeometry (feito uma vez e dividido por todas as partidas) ----------
const GEO = {}, bin = s => { const t = raiz.atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
function geoModelo(nome) {
  if (GEO[nome] !== undefined) return GEO[nome]; const M = WF.MODELOS && WF.MODELOS[nome]; if (!M || !raiz.atob) return GEO[nome] = null;
  return GEO[nome] = M.partes.map(p => { const q = new Int16Array(bin(p.pos)), f = new Float32Array(q.length); for (let k = 0; k < q.length; k++) { const e = k % 3; f[k] = M.min[e] + (q[k] + 32767) / 65534 * (M.max[e] - M.min[e]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(f, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin(p.nor)), 3, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin(p.idx)), 1)); g.computeBoundingSphere(); return { m: p.m, cor: p.cor, g }; });
}
WF.Modelos = { geo: geoModelo };
L3.modelo = function (nome, mats) { // mats(nomeDoMaterial, corDoBlender) -> material do jogo (ou null para pular a parte)
  const G = geoModelo(nome); if (!G) return null; const g = new T.Group(); for (const p of G) { const m = mats(p.m, p.cor); if (!m) continue; const o = new T.Mesh(p.g, m); o.name = p.m; g.add(o); } return g;
};

// ---------- contorno do estádio (o mesmo do leitor3d.js), agora com pontos a cada 4 m para as peças acompanharem a curva ----------
function anel(o) { const v = []; [[52, 34], [-52, 34], [-52, -34], [52, -34]].forEach(([x, z], q) => { for (let i = 0; i <= 8; i++) { const a = (q + i / 8) * PI / 2, c = Math.cos(a), s = Math.sin(a); v.push([x + (10 + o) * c, z + (10 + o) * s, c, s, q]); } }); return v; }
const REF = anel(20);
function trilho(o) { // mesma divisão para qualquer distância: o ponto i do anel 5 fica de frente para o ponto i do anel 15
  const a = anel(o), out = []; for (let i = 0; i < a.length; i++) { const k = (i + 1) % a.length, n = Math.max(1, Math.ceil(Math.hypot(REF[k][0] - REF[i][0], REF[k][1] - REF[i][1]) / 4)), A = a[i], B = a[k];
    for (let j = 0; j < n; j++) { const f = j / n; let nx = A[2] + (B[2] - A[2]) * f, nz = A[3] + (B[3] - A[3]) * f; const l = Math.hypot(nx, nz) || 1; out.push({ x: A[0] + (B[0] - A[0]) * f, z: A[1] + (B[1] - A[1]) * f, nx: nx / l, nz: nz / l, perto: A[4] < 2 && B[4] < 2 }); } }
  return out;
}
function medidas(cap) { // as mesmas contas do leitor3d.js (arquibancada): degraus, anéis e altura do topo
  const baixo = cap < 8000 ? 8 : cap < 20000 ? 12 : 14, alto = cap < 20000 ? 0 : cap < 38000 ? 8 : 12, y = 1.45 + (baixo - 1) * .95, oB = baixo * 1.25;
  if (!alto) return { baixo, alto, y, oB, q: oB, topo: y }; const ya = y + 3.6; return { baixo, alto, y, oB, ya, q: oB + alto * 1.25, topo: ya + (alto - 1) * 1.15 };
}

// ---------- texturas desenhadas uma vez por partida ----------
L3.texTeto = function () { // painéis metálicos vistos de baixo, com nervuras e terças
  return this.texTeto_ = this.texTeto_ || (() => { const t = this.textura(256, 256, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#b9c2ca'); d.addColorStop(1, '#d5dbe0'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(70,80,90,.35)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 3; y < h; y += 32) g.fillRect(0, y, w, 1);
    g.fillStyle = '#7d8790'; g.fillRect(0, 0, 7, h); g.fillRect(128, 0, 5, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(7, 0, 2, h); g.fillRect(133, 0, 2, h); }); t.wrapS = T.RepeatWrapping; return t; })();
};
L3.texCamarote = function () { // camarotes: vidro escuro, caixilhos, luz quente no teto e gente lá dentro
  return this.texCam_ = this.texCam_ || (() => { let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const t = this.textura(512, 64, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#5a4a36'); d.addColorStop(.25, '#2a2c30'); d.addColorStop(1, '#10161d'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 128) { const q = g.createLinearGradient(0, 0, 0, h * .7); q.addColorStop(0, 'rgba(255,214,150,.95)'); q.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = q; g.fillRect(x + 10, 4, 108, h * .7); }
    for (let i = 0; i < 26; i++) { const x = r() * w, a = 16 + r() * 8; g.fillStyle = `rgba(${12 + r() * 30 | 0},${14 + r() * 20 | 0},${18 + r() * 20 | 0},.9)`; g.beginPath(); g.arc(x, h - a - 6, 4.5, 0, 7); g.fill(); g.fillRect(x - 6, h - a, 12, a); }
    g.fillStyle = 'rgba(255,255,255,.07)'; for (let x = -60; x < w; x += 128) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 40, 0); g.lineTo(x + 62, 0); g.lineTo(x + 22, h); g.fill(); }
    g.fillStyle = '#39434d'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 7, h); g.fillRect(0, 0, w, 4); g.fillRect(0, h - 5, w, 5); }); t.wrapS = T.RepeatWrapping; return t; })();
};

L3.texTelhado = function () { // cobertura vista de cima (câmera aérea): membrana clara, costuras e faixa translúcida na borda de dentro
  return this.texTelha_ = this.texTelha_ || (() => { const t = this.textura(256, 256, (g, w, h) => { g.fillStyle = '#e6eaee'; g.fillRect(0, 0, w, h); g.fillStyle = '#a9bac8'; g.fillRect(0, 0, w, 46); g.fillStyle = 'rgba(255,255,255,.5)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, 46);
    g.fillStyle = '#c4cdd5'; for (let x = 0; x < w; x += 64) g.fillRect(x, 46, 4, h - 46); g.fillStyle = '#8f9aa4'; g.fillRect(0, 44, w, 4); g.fillRect(0, h - 6, w, 6); g.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 60; y < h; y += 24) g.fillRect(0, y, w, 2); }); t.wrapS = T.RepeatWrapping; return t; })();
};
// fita em volta do estádio, do anel o1 (altura y1) ao anel o2 (altura y2), com u medido em metros ao longo do contorno
L3.fita = function (o1, y1, o2, y2, mat, metrosU, perto) {
  const A = trilho(o1), B = trilho(o2), P = [], U = []; let u = 0;
  for (let i = 0; i < A.length; i++) { const k = (i + 1) % A.length, d = Math.hypot(A[k].x - A[i].x, A[k].z - A[i].z), u2 = u + d / metrosU; if (perto === undefined || A[i].perto === perto) {
      const a = A[i], b = A[k], c = B[i], e = B[k]; P.push(a.x, y1, a.z, b.x, y1, b.z, c.x, y2, c.z, b.x, y1, b.z, e.x, y2, e.z, c.x, y2, c.z); U.push(u, 0, u2, 0, u, 1, u2, 0, u2, 1, u, 1); } u = u2; }
  const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
  const m = new T.Mesh(g, mat); this.s.add(m); return m;
};

// as faixas da arquibancada ganham a marca de cada cadeira nos degraus (só nas faces dos degraus, nada nas paredes)
const faixas0 = L3.faixas;
L3.faixas = function (lista) {
  const m = faixas0.call(this, lista); if (!this.melhorEstadio) return m; const g = m.geometry, n = g.attributes.position.count, flag = new Float32Array(n); let v = 0;
  for (const [a, ya, b, yb, , lado] of lista) for (let i = 0; i < a.length; i++) { const k = (i + 1) % a.length, perto = a[i][4] < 2 && a[k][4] < 2; if (lado !== undefined && lado !== perto) continue; const d = Math.abs(yb - ya), cad = a === b || a[0][0] === b[0][0] ? (Math.abs(d - .95) < .02 || Math.abs(d - 1.15) < .02) : false; for (let q = 0; q < 6; q++) flag[v++] = cad ? 1 : 0; }
  if (v !== n) return m; g.setAttribute('aCad', new T.BufferAttribute(flag, 1)); const M = m.material;
  M.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aCad; varying float vCad; varying vec3 vWp; varying vec3 vNo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCad = aCad; vWp = position; vNo = normal;');
    sh.fragmentShader = 'varying float vCad; varying vec3 vWp; varying vec3 vNo;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 if (vCad > .5) { vec2 tg = normalize(vec2(-vNo.z, vNo.x) + 1e-5); float s = fract(dot(vWp.xz, tg) / .56);
   diffuseColor.rgb *= mix(.58, 1.0, smoothstep(.0, .09, s) * smoothstep(1.0, .91, s)); }`); };
  M.customProgramCacheKey = () => 'wfmCadeiras'; return m;
};

const estadio0 = L3.estadio;
L3.estadio = function () {
  this.melhorEstadio = true; return estadio0.call(this);
};
const formas0 = L3.formas; // as peças novas usam as formas e o material dos bonecos (this.G, this.mCorpo), criados logo depois do estádio
L3.formas = function () { const r = formas0.call(this); if (this.melhorEstadio && !this.feitoPlus) { this.feitoPlus = true; const n0 = this.s.children.length; try { this.estadioPlus(); } catch (e) { console.error('estadio3d', e); } this.pecasPlus = this.s.children.slice(n0); } return r; };
L3.estadioPlus = function () {
  const s = this.s, cap = this.cfg.casa.time.capacidade || 42000, M = medidas(cap), nivel = WF.Graficos ? WF.Graficos.inicial() : 2, cas = new T.Color(WF.Uniforme ? WF.Uniforme.cadeiras(this.cfg.casa.time, this.kit.CASA.camisa) : this.kit.CASA.camisa), perto = [];
  const esconder = teste => s.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && teste(o.geometry.parameters, o)) o.visible = false; });
  const aco = this.material(0x8d98a3), acoEsc = this.material(0x4a535c), lamp = this.guardar(new T.MeshBasicMaterial({ color: 0xfff6e2, toneMapped: false }));
  // ===== placas de LED: brilho próprio, como tela de verdade =====
  s.traverse(o => { const m = o.material; if (m && m.map && m.map === this.led && !m.userData.led) { m.userData.led = true; m.color.set(0x1a1a1a); m.emissive.set(0xffffff); m.emissiveIntensity = 1.05; m.toneMapped = false; } });
  // ===== telões: moldura na cor do clube, estrutura e cor sem lavar =====
  const teloes = []; if (this.tTelao) s.traverse(o => { if (o.isGroup && o.children.length === 2 && o.children[1].material && o.children[1].material.map === this.tTelao) teloes.push(o); });
  for (const o of teloes) {
    o.children[1].material.toneMapped = false; const { caixa } = this.G, k = this.kit.CASA, f = new T.Mesh(this.juntar([[caixa(17.6, .5, 1), k.camisa, 0, 4.75, 0], [caixa(17.6, .5, 1), k.camisa, 0, -4.75, 0], [caixa(.5, 10, 1), k.camisa, 8.8, 0, 0], [caixa(.5, 10, 1), k.camisa, -8.8, 0, 0], [caixa(17.6, .18, 1.04), k.detalhe, 0, -4.4, 0], [caixa(15, 1.2, .2), '#2a3138', 0, 0, -.9]]), this.mCorpo); o.add(f);
    o.updateMatrixWorld(true); const pe = new T.Vector3(); for (const x of [-5.5, 5.5]) { pe.set(x, -5, -.6).applyMatrix4(o.matrixWorld); const h = pe.y; const c = new T.Mesh(this.guardar(new T.BoxGeometry(.6, h, .6)), acoEsc); c.position.set(pe.x, h / 2, pe.z); s.add(c); } }
  // ===== bancos de reservas com concha de acrílico (modelo do Blender) =====
  const banco0 = p => p.width === 11 && (Math.abs(p.height - .16) < .01 || Math.abs(p.height - .62) < .01) || p.width === 11.4 && (p.height === 2 || Math.abs(p.height - .1) < .01);
  const vidro = this.guardar(new T.MeshPhongMaterial({ color: 0xbcd3df, transparent: true, opacity: .32, shininess: 90, specular: 0x667788, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }));
  for (const l of [-1, 1]) { const b = this.modelo('banco', (n, c) => n === 'acrilico' ? vidro : n === 'assento' ? this.material(new T.Color(this.kit[l < 0 ? 'CASA' : 'FORA'].camisa)) : n === 'estrutura' ? acoEsc : this.material(0x5b636b)); if (!b) break; if (l < 0) esconder(banco0); b.position.set(13 * l, 0, 37.9); b.rotation.y = PI; b.traverse(o => { o.castShadow = o.material !== vidro; }); s.add(b); }
  if (M.alto) this.cobertura(M, nivel, aco, acoEsc, lamp, perto, esconder); else this.coberturaPequena(M, nivel, aco, acoEsc, lamp, perto, esconder);
  // ===== camarotes de vidro na faixa entre os dois anéis =====
  if (M.alto) { const mc = this.guardar(new T.MeshLambertMaterial({ map: this.texCamarote(), emissive: 0xffffff, emissiveMap: this.texCamarote(), emissiveIntensity: this.noite ? .85 : .32 })); this.fita(M.oB - .04, M.y + .3, M.oB - .04, M.ya - 1.3, mc, 6); }
  if (this.soPerto) this.soPerto.push(...perto);
  this.brilhos(nivel);
};
// à noite: fachos de luz saindo dos refletores (só nos gráficos altos) e, com a grama molhada, o reflexo comprido de cada refletor no gramado
L3.brilhos = function (nivel) {
  const s = this.s, H = this.holofotes, grad = (w, h, fn) => { const t = this.textura(w, h, fn); t.colorSpace = T.SRGBColorSpace; return t; }; if (!(this.noite || this.molhado) || !H.length) return;
  if (!this.noite) { // chuva de dia: os refletores ficam acesos, como nos estádios de verdade quando o tempo fecha
    const tex = grad(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.16, 'rgba(255,248,225,.75)'); r.addColorStop(.45, 'rgba(255,236,190,.16)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const m = this.guardar(new T.SpriteMaterial({ map: tex, color: 0xfff4da, transparent: true, opacity: .7, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false })); for (const [x, y, z, e] of H) { const p = new T.Sprite(m); p.position.set(x, y + .3, z); p.scale.setScalar(e * 1.3); s.add(p); } }
  if (nivel >= 2) { const tx = grad(8, 128, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,246,225,.9)'); d.addColorStop(.35, 'rgba(255,246,225,.35)'); d.addColorStop(1, 'rgba(255,246,225,0)'); g.fillStyle = d; g.fillRect(0, 0, w, h); }),
      m = this.guardar(new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: this.noite ? .09 : .06, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })), poucos = H.length <= 6, a = new T.Vector3(), b = new T.Vector3();
    this.fachos = []; H.forEach(([x, y, z, e], i) => { if (!poucos && i % 3) return; a.set(x, y, z); b.set(x * .55, 0, z * .5); b.lerp(a, .3); const d = a.distanceTo(b), g = this.guardar(new T.ConeGeometry(poucos ? 12 : 5.5, d, 14, 1, true)); /* o facho some antes de chegar ao gramado: menos pixels para pintar */ g.translate(0, -d / 2, 0); const c = new T.Mesh(g, m); c.position.copy(a); c.lookAt(b); c.rotateX(-PI / 2); c.renderOrder = 2; s.add(c); this.fachos.push(c); }); }
  if (!this.molhado) return; const tr = grad(64, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,248,230,1)'); r.addColorStop(.4, 'rgba(255,240,210,.35)'); r.addColorStop(1, 'rgba(255,240,210,0)'); g.setTransform(1, 0, 0, h / w, 0, 0); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const mr = this.mReflexo = this.guardar(new T.MeshBasicMaterial({ map: tr, transparent: true, opacity: this.noite ? .5 : .32, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })), gr = this.guardar(new T.PlaneGeometry(1, 1).rotateX(-PI / 2));
  this.reflexos = H.filter((_, i) => H.length <= 6 || i % 2 === 0).map(([x, y, z]) => { const m = new T.Mesh(gr, mr); m.position.y = .035; m.renderOrder = 1; m.userData.luz = [x, y, z]; s.add(m); return m; });
};
L3.brilhosVivo = function () { // a cada quadro: o reflexo fica onde o raio da câmera bate no chão, como num espelho embaçado
  if (this.fachos) { const v = this.nivel >= 2; for (const c of this.fachos) c.visible = v; }
  if (!this.reflexos) return; const C = this.cam.position; if (C.y < .3) return;
  for (const m of this.reflexos) { const [x, y, z] = m.userData.luz, k = C.y / (C.y + y), rx = C.x + (x - C.x) * k, rz = C.z + (z - C.z) * k, dx = rx - C.x, dz = rz - C.z, d = Math.hypot(dx, dz);
    m.visible = Math.abs(rx) < 56 && Math.abs(rz) < 37 && d > 3; if (!m.visible) continue; m.position.x = rx; m.position.z = rz; m.rotation.y = Math.atan2(dx, dz); m.scale.set(1.4 + d * .035, 1, Math.min(34, 5 + d * .4)); }
};
const desenhar0 = L3.desenhar;
L3.desenhar = function (co, dt) { if (this.brilhosVivo) this.brilhosVivo(); return desenhar0.call(this, co, dt); };
// cobertura dos estádios grandes: o teto (já desenhado no leitor3d.js) ganha forro com nervuras, treliças embaixo, pilares atrás e a faixa de refletores
L3.cobertura = function (M, nivel, aco, acoEsc, lamp, perto, esconder) {
  const s = this.s, { caixa } = this.G, oF = M.oB + 2, oT = M.q + 1.5, yF = M.topo + 6.5, yT = M.topo + 8.2, D = oT - oF;
  const forro = this.guardar(new T.MeshLambertMaterial({ map: this.texTeto(), side: T.DoubleSide })); for (const p of [false, true]) { const m = this.fita(oF + .05, yF - .07, oT, yT - .07, forro, 6, p); if (p) perto.push(m); }
  const telha = this.guardar(new T.MeshLambertMaterial({ map: this.texTelhado(), side: T.DoubleSide })); for (const p of [false, true]) { const m = this.fita(oF, yF + .05, oT, yT + .05, telha, 6, p); if (p) perto.push(m); } // telhado visto de cima: membrana com costuras e a faixa translúcida da borda
  // treliça: banzo de cima colado no teto, banzo de baixo até o muro de trás, montantes e diagonais (no plano: x para fora, y para cima)
  if (nivel > 0) { const v = [], bar = (x1, y1, x2, y2, e) => { const L = Math.hypot(x2 - x1, y2 - y1); v.push([caixa(L + e, e, e), '#7f8b96', (x1 + x2) / 2, (y1 + y2) / 2, 0, Math.atan2(y2 - y1, x2 - x1)]); };
    const cima = x => yF - .25 + (yT - yF) * x / D, baixo = x => yF - 1.35 + (M.topo + 6 - (yF - 1.35)) * Math.min(1, x / (D - 1.5)); bar(0, cima(0), D, cima(D), .42); bar(0, baixo(0), D - 1.5, baixo(D - 1.5), .34); bar(0, baixo(0), 0, cima(0), .3);
    const n = Math.max(3, Math.round(D / 2.4)); for (let i = 1; i <= n; i++) { const x0 = (i - 1) / n * (D - 1.5), x1 = i / n * (D - 1.5); bar(x1, baixo(x1), x1, cima(x1), .18); bar(x0, cima(x0), x1, baixo(x1), .16); }
    bar(D - 1.5, M.topo + 6, D - 1.5, cima(D - 1.5), .3); const g = this.juntar(v);
    for (const p of [false, true]) { const pts = trilho(oF).filter(q => q.perto === p); let acc = 99, prev = null; const mats = []; const o = new T.Object3D();
      for (const q of pts) { if (prev) acc += Math.hypot(q.x - prev.x, q.z - prev.z); prev = q; if (acc < 4.6) continue; acc = 0; o.position.set(q.x, 0, q.z); o.rotation.set(0, Math.atan2(-q.nz, q.nx), 0); o.updateMatrix(); mats.push(o.matrix.clone()); }
      const im = new T.InstancedMesh(g, this.mCorpo, mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; this.s.add(im); if (p) perto.push(im); } }
  // faixa dos refletores na borda do teto: passarela escura e uma fila de lâmpadas viradas para o campo
  for (const p of [false, true]) { const m = this.fita(oF - .2, yF - 1.05, oF - .2, yF - .3, acoEsc, 6, p); if (p) perto.push(m); }
  esconder(q => q.width === 5 && q.height === .5 && q.depth === .5); this.holofotes.length = 0;
  const gC = this.guardar(new T.BoxGeometry(.9, .6, .5)), gL = this.guardar(new T.PlaneGeometry(.74, .46)), o = new T.Object3D(), y = yF - .72;
  for (const p of [false, true]) { const pts = trilho(oF - .45).filter(q => q.perto === p), A = [], B = []; let acc = 99, prev = null, nh = 0;
    for (const q of pts) { if (prev) acc += Math.hypot(q.x - prev.x, q.z - prev.z); prev = q; if (acc < 2.6) continue; acc = 0; const ry = Math.atan2(-q.nx, -q.nz);
      o.position.set(q.x, y, q.z); o.rotation.set(.42, ry, 0, 'YXZ'); o.updateMatrix(); A.push(o.matrix.clone()); o.translateZ(.26); o.updateMatrix(); B.push(o.matrix.clone());
      if (!p && nh++ % 3 === 0) this.holofotes.push([q.x - q.nx * .4, y - .2, q.z - q.nz * .4, 4.6]); }
    const c = new T.InstancedMesh(gC, acoEsc, A.length), l = new T.InstancedMesh(gL, lamp, B.length); A.forEach((m, i) => c.setMatrixAt(i, m)); B.forEach((m, i) => l.setMatrixAt(i, m)); c.frustumCulled = l.frustumCulled = false; this.s.add(c, l); if (p) perto.push(c, l); }
  // pilares por trás do estádio, segurando o teto (aparecem na câmera aérea e na chegada)
  const pts = trilho(M.q + .9); let acc = 99, prev = null; const mats = []; const ob = new T.Object3D(), gp = this.guardar(new T.BoxGeometry(.9, yT + .2, .9)); gp.translate(0, (yT + .2) / 2, 0);
  for (const q of pts) { if (prev) acc += Math.hypot(q.x - prev.x, q.z - prev.z); prev = q; if (acc < 13) continue; acc = 0; ob.position.set(q.x, 0, q.z); ob.rotation.set(0, Math.atan2(-q.nz, q.nx), 0); ob.updateMatrix(); mats.push(ob.matrix.clone()); }
  const pil = new T.InstancedMesh(gp, aco, mats.length); mats.forEach((m, i) => pil.setMatrixAt(i, m)); pil.frustumCulled = false; this.s.add(pil);
};
// estádio pequeno: cobertura reta nas duas laterais e quatro torres de refletores treliçadas (modelo do Blender)
L3.coberturaPequena = function (M, nivel, aco, acoEsc, lamp, perto, esconder) {
  const s = this.s, { caixa } = this.G, z0 = 44 + M.oB + .3, fundo = Math.min(M.oB * .7, 9.5), yA = M.y + 6.4, yB = M.y + 5.4;
  const forro = this.guardar(new T.MeshLambertMaterial({ map: this.texTeto(), side: T.DoubleSide })), telha = this.material(0xdfe5ea);
  const th = Math.atan2(yA - yB, fundo), comp = Math.hypot(fundo, yA - yB), zm = -(z0 - fundo / 2), ym = (yA + yB) / 2; forro.map.repeat.set(16, 1);
  for (const l of [-1, 1]) { const g = new T.Group(), v = [];
    const teto = new T.Mesh(this.guardar(new T.PlaneGeometry(96, comp)), forro); teto.rotation.x = -PI / 2 + th; teto.position.set(0, ym - .02, zm); g.add(teto); // forro visto de baixo
    const telhado = new T.Mesh(this.guardar(new T.BoxGeometry(96.4, .22, comp + .4)), telha); telhado.rotation.x = th; telhado.position.set(0, ym + .13, zm); telhado.castShadow = true; g.add(telhado); // telhado inclinado: mais alto atrás
    for (let x = -46; x <= 46.1; x += 7.666) v.push([caixa(.45, yA + .1, .45), '#7f8a95', x, (yA + .1) / 2, -z0 - .1], [caixa(.22, .45, comp + .3).rotateX(th), '#98a3ad', x, ym - .3, zm], [caixa(.12, yA - yB + 1.2, .12).rotateX(-.75), '#7f8a95', x, ym - .9, zm - fundo * .22]);
    v.push([caixa(96.4, .7, .3), this.kit.CASA.camisa, 0, yB - .05, -(z0 - fundo) + .1], [caixa(96.4, .35, .35), '#59646f', 0, yB - .35, -(z0 - fundo) + .45]);
    const m = new T.Mesh(this.juntar(v), this.mCorpo); m.castShadow = true; g.add(m);
    if (l > 0) g.rotation.y = PI; s.add(g); if (l > 0) perto.push(g); }
  // refletores na beira das duas coberturas (iluminação de apoio às torres)
  { const gC = this.guardar(new T.BoxGeometry(.9, .6, .5)), gL = this.guardar(new T.PlaneGeometry(.74, .46)), o = new T.Object3D(), A = [], B = [];
    for (const l of [-1, 1]) for (let x = -42; x <= 42; x += 6) { o.position.set(x, yB - .75, l * (z0 - fundo - .5)); o.rotation.set(.45, l < 0 ? 0 : PI, 0, 'YXZ'); o.updateMatrix(); A.push(o.matrix.clone()); o.translateZ(.26); o.updateMatrix(); B.push(o.matrix.clone()); }
    const c = new T.InstancedMesh(gC, acoEsc, A.length), lm = new T.InstancedMesh(gL, lamp, B.length); A.forEach((m, i) => c.setMatrixAt(i, m)); B.forEach((m, i) => lm.setMatrixAt(i, m)); c.frustumCulled = lm.frustumCulled = false; s.add(c, lm); }
  // torres
  esconder(p => p.width === 1 && p.height === 34 || p.width === 9 && p.height === 4); const velhos = this.holofotes.splice(0);
  const lamp2 = lamp, painel = this.material(0x1d2126); const pos = new T.Vector3();
  for (const [x, y, z] of velhos) { const t = this.modelo('torre', n => n === 'lampada' ? lamp2 : n === 'painel' ? painel : aco); if (!t) { this.holofotes.push([x, y, z, 16]); continue; }
    const px = Math.sign(x) * (60 + M.oB * .8) + Math.sign(x) * 1.5, pz = Math.sign(z) * (42 + M.oB * .8) + Math.sign(z) * 1.5; t.position.set(px, 0, pz); t.rotation.y = Math.atan2(pz, -px) ; t.traverse(o => { o.castShadow = o.material === aco; }); s.add(t); t.updateMatrixWorld(true);
    pos.set(1.25, 35.6, 0).applyMatrix4(t.matrixWorld); this.holofotes.push([pos.x, pos.y - .3, pos.z, 15]); }
};
})(window);
