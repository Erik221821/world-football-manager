/* ENTRADA 3D: o que só aparece nas entradas especiais antes do jogo (ver entrada.js).
   Bandeira gigante estendida no meio do campo (da competição, com estilo próprio para cada uma, do clube ou do país),
   mosaico da torcida montado com cartões na arquibancada e papel picado caindo sobre o gramado.
   Os desenhos são inventados: só o nome da competição aparece, sem logotipo de verdade. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM, V = WF.Visual; if (!T || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype;
// estilo da bandeira de cada competição: f = fundo (degradê), t = tinta, d = detalhe, m = desenho do meio
const ESTILO = {
  ucl: { f: ['#06123d', '#1c3d96'], t: '#ffffff', d: '#c7d2ea', m: 'estrelas' }, uel: { f: ['#151515', '#4a2c0c'], t: '#ff8a1f', d: '#ffd2a1', m: 'estrelas' },
  conc: { f: ['#0a2240', '#17487e'], t: '#ffffff', d: '#7cc4ff', m: 'estrelas' }, afc: { f: ['#0c2b4a', '#0f5b78'], t: '#ffffff', d: '#f5c84c', m: 'estrelas' },
  lib: { f: ['#0b0b0b', '#2d2310'], t: '#e3b04b', d: '#f6dc8c', m: 'louros' }, sula: { f: ['#0b2a66', '#1446a8'], t: '#ffd23f', d: '#ffe58a', m: 'louros' },
  cm: { f: ['#5c0a1b', '#a1132e'], t: '#f2d27a', d: '#fff1c4', m: 'globo' }, mdc: { f: ['#062e26', '#0d5a48'], t: '#e9c46a', d: '#ffffff', m: 'globo' },
  inter: { f: ['#1c1c2b', '#3c3c5c'], t: '#e9c46a', d: '#ffffff', m: 'globo' }, mundial: { f: ['#062e26', '#0d5a48'], t: '#e9c46a', d: '#ffffff', m: 'globo' },
  cam: { f: ['#0d3a7a', '#1660c2'], t: '#ffd23f', d: '#ffffff', m: 'louros' }, eur: { f: ['#0b2a6b', '#1d4fbf'], t: '#ffffff', d: '#ffd23f', m: 'estrelas' },
  copa: { f: ['#0f3d22', '#17733d'], t: '#ffdf3a', d: '#ffffff', m: 'anel' }, padrao: { f: ['#0f2233', '#1d3b58'], t: '#ffffff', d: '#f2b705', m: 'anel' }
};
const estrela = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
function letreiro(g, txt, x, y, larg, tam, cor) { g.fillStyle = cor; g.font = `900 ${tam}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(txt).toUpperCase(), x, y, larg); }
function desenhar(g, w, h, E, nome) { // a arte da bandeira da competição
  const fd = g.createLinearGradient(0, 0, w, h); fd.addColorStop(0, E.f[0]); fd.addColorStop(1, E.f[1]); g.fillStyle = fd; g.fillRect(0, 0, w, h);
  const vh = g.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, w * .62); vh.addColorStop(0, 'rgba(255,255,255,.12)'); vh.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = vh; g.fillRect(0, 0, w, h);
  g.strokeStyle = E.d; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48); g.lineWidth = 3; g.strokeRect(42, 42, w - 84, h - 84);
  const cx = w / 2, cy = h * .44; g.fillStyle = E.t; g.strokeStyle = E.t;
  if (E.m === 'estrelas') { // bola com um anel de estrelas em volta
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2; estrela(g, cx + Math.cos(a) * 190, cy + Math.sin(a) * 160, 30); }
    g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, 105, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; g.lineTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); } g.closePath(); g.fill();
    g.lineWidth = 6; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; g.beginPath(); g.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); g.lineTo(cx + Math.cos(a) * 105, cy + Math.sin(a) * 105); g.stroke(); }
  } else if (E.m === 'louros') { // taça entre dois ramos de louro
    const ouro = g.createLinearGradient(cx - 70, 0, cx + 70, 0); ouro.addColorStop(0, E.t); ouro.addColorStop(.5, E.d); ouro.addColorStop(1, E.t); g.fillStyle = ouro;
    g.beginPath(); g.moveTo(cx - 68, cy - 120); g.lineTo(cx + 68, cy - 120); g.quadraticCurveTo(cx + 70, cy - 10, cx + 16, cy + 18); g.lineTo(cx + 12, cy + 70); g.lineTo(cx + 52, cy + 92); g.lineTo(cx + 52, cy + 118); g.lineTo(cx - 52, cy + 118); g.lineTo(cx - 52, cy + 92); g.lineTo(cx - 12, cy + 70); g.lineTo(cx - 16, cy + 18); g.quadraticCurveTo(cx - 70, cy - 10, cx - 68, cy - 120); g.fill();
    g.lineWidth = 10; g.strokeStyle = E.t; for (const l of [-1, 1]) { g.beginPath(); g.arc(cx + l * 70, cy - 70, 34, l < 0 ? Math.PI * .5 : -Math.PI * .5, l < 0 ? Math.PI * 1.5 : Math.PI * .5, l > 0); g.stroke(); }
    g.fillStyle = E.t;
    for (const l of [-1, 1]) for (let i = 0; i < 10; i++) { const a = Math.PI * (.62 + i * .075), x = cx + l * -Math.cos(a) * 175, y = cy + 30 - Math.sin(a) * 150; g.save(); g.translate(x, y); g.rotate(l * (a - Math.PI)); g.beginPath(); g.ellipse(0, 0, 26, 10, 0, 0, 7); g.fill(); g.restore(); }
  } else if (E.m === 'globo') { // globo com meridianos e uma faixa
    g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 150, 0, 7); g.stroke(); g.lineWidth = 4; for (const k of [.35, .7]) { g.beginPath(); g.ellipse(cx, cy, 150 * k, 150, 0, 0, 7); g.stroke(); } for (const k of [-.5, 0, .5]) { const y = cy + k * 150, r = Math.sqrt(1 - k * k) * 150; g.beginPath(); g.moveTo(cx - r, y); g.lineTo(cx + r, y); g.stroke(); }
    g.fillStyle = E.d; g.beginPath(); g.moveTo(cx - 230, cy + 60); g.quadraticCurveTo(cx, cy - 40, cx + 230, cy + 30); g.lineTo(cx + 230, cy + 62); g.quadraticCurveTo(cx, cy - 8, cx - 230, cy + 92); g.fill();
  } else { g.lineWidth = 16; g.beginPath(); g.arc(cx, cy, 150, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 124, 0, 7); g.stroke(); estrela(g, cx, cy, 70); }
  letreiro(g, nome, cx, h * .86, w - 140, 70, E.t);
}
/* bandeira gigante: o = { estilo (id da competição, 'clube' ou 'pais'), nome, lado } */
L3.bandeirona = function (o) {
  if (this.bandeiraG) { this.s.remove(this.bandeiraG.g); } const larg = 30, prof = 18.5, L = o.lado || 'CASA', k = this.kit[L], time = this.cfg[L.toLowerCase()].time, clube = o.estilo === 'clube' || o.estilo === 'pais';
  const tex = this.textura(1024, 632, (g, w, h) => {
    if (clube) { g.fillStyle = k.camisa; g.fillRect(0, 0, w, h); g.fillStyle = k.detalhe; g.beginPath(); g.moveTo(0, h * .62); g.lineTo(w, h * .2); g.lineTo(w, h * .42); g.lineTo(0, h * .84); g.fill(); g.strokeStyle = k.detalhe; g.lineWidth = 12; g.strokeRect(20, 20, w - 40, h - 40); letreiro(g, o.nome || time.nome, w / 2, h * .87, w - 120, 64, V.contraste(k.camisa)); }
    else desenhar(g, w, h, ESTILO[o.estilo] || ESTILO.padrao, o.nome || '');
  });
  if (clube) V.pintarEscudo(time, i => { const g = tex.image.getContext('2d'), w = i.naturalWidth || 44, h = i.naturalHeight || 50, s = Math.min(300 / w, 330 / h); g.drawImage(i, 512 - w * s / 2, 280 - h * s / 2, w * s, h * s); tex.needsUpdate = true; });
  const geo = this.guardar(new T.PlaneGeometry(larg, prof, 48, 30)); geo.rotateX(-Math.PI / 2);
  const U = { uT: this.u.uT, uOnda: { value: 0 }, uAlt: { value: 1.05 }, uMeia: { value: new T.Vector2(larg / 2, prof / 2) } }, mat = this.guardar(new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide }));
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform float uT, uOnda, uAlt; uniform vec2 uMeia;\nfloat panoY(vec2 p) { vec2 e = abs(p) / uMeia; float b = 1. - pow(max(e.x, e.y), 2.5); return uAlt + uOnda * b * (.4 + .5 * sin(p.x * .42 + uT * 1.9) * sin(p.y * .5 - uT * 1.35) + .18 * sin(p.x * .95 - p.y * .3 - uT * 2.7)); }\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec2 pq = position.xz; float h0 = panoY(pq), hx = panoY(pq + vec2(.3, 0.)), hz = panoY(pq + vec2(0., .3)); vec3 objectNormal = normalize(vec3(-(hx - h0) / .3, 1., -(hz - h0) / .3));')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, h0, position.z);'); };
  const m = new T.Mesh(geo, mat); m.frustumCulled = false; const g = new T.Group(); g.add(m); g.visible = false; this.s.add(g);
  return (this.bandeiraG = { g, U, larg, prof });
};
/* mosaico da torcida na arquibancada do outro lado do campo: cartões coloridos que formam o escudo e a frase */
L3.mosaico = function (L, frase) {
  if (this.mosaicoM) return this.mosaicoM; L = L || 'CASA'; const k = this.kit[L], time = this.cfg[L.toLowerCase()].time, C = 192, R = 42, tinta = V.contraste(k.camisa);
  const tex = this.textura(C, R, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? k.detalhe : k.camisa; g.fillRect(i * w / 8, 0, w / 8 + 1, h); }
    g.fillStyle = k.camisa; g.fillRect(34, 3, w - 68, h - 6); g.fillStyle = k.detalhe; g.fillRect(34, 3, w - 68, 3); g.fillRect(34, h - 6, w - 68, 3);
    g.fillStyle = tinta; g.font = '900 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; const p = String(frase || time.nome).toUpperCase().split(' '); let a = p.join(' '), b = ''; if (a.length > 13 && p.length > 1) { let melhor = 99; for (let i = 1; i < p.length; i++) { const x = p.slice(0, i).join(' '), y = p.slice(i).join(' '), m = Math.max(x.length, y.length); if (m < melhor) { melhor = m; a = x; b = y; } } }
    if (b) { g.fillText(a, w / 2, h * .33, w - 84); g.fillText(b, w / 2, h * .7, w - 84); } else { g.font = '900 21px Arial'; g.fillText(a, w / 2, h / 2 + 1, w - 84); }
  });
  tex.magFilter = tex.minFilter = T.NearestFilter; tex.generateMipmaps = false; tex.anisotropy = 1;
  V.pintarEscudo(time, i => { const g = tex.image.getContext('2d'), w = i.naturalWidth || 44, h = i.naturalHeight || 50, s = Math.min(26 / w, 34 / h); for (const x of [17, C - 17]) g.drawImage(i, x - w * s / 2, R / 2 - h * s / 2, w * s, h * s); tex.needsUpdate = true; });
  const cap = this.cfg.casa.time.capacidade || 42000, fil = cap < 8000 ? 8 : cap < 20000 ? 12 : 14, elev = Math.atan2(.95, 1.25), alt = fil * Math.hypot(1.25, .95) - 1.6, larg = cap < 8000 ? 60 : 92;
  const geo = this.guardar(new T.PlaneGeometry(larg, alt)); geo.translate(0, alt / 2, 0); const U = { uT: this.u.uT, uK: { value: 0 } }, mat = this.guardar(new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide }));
  if (this.noite) mat.color.multiplyScalar(.6);
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.fragmentShader = 'uniform float uT, uK;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  vec2 cel = floor(vMapUv * vec2(${C}., ${R}.)), fr = fract(vMapUv * vec2(${C}., ${R}.)); float hs = fract(sin(dot(cel, vec2(12.9898, 78.233))) * 43758.5453);
  if (uK < cel.y / ${R}. * .78 + hs * .2) discard; diffuseColor.rgb *= (.66 + .34 * step(.1, fr.x) * step(.12, fr.y)) * (.9 + .1 * fract(hs * 7.3 + floor(uT * 1.4) * .37));`); };
  const p = new T.Mesh(geo, mat); p.rotation.order = 'YXZ'; p.position.set(0, 4.5, -44.55); p.rotation.x = -(Math.PI / 2 - elev); p.visible = false; this.s.add(p);
  return (this.mosaicoM = { p, U });
};
/* papel picado caindo em cima de quem está em campo */
L3.papelPicado = function (cores) {
  if (this.papelP) { this.papelP.fim = false; this.papelP.pts.visible = true; return this.papelP; }
  const N = 1500, p = new Float32Array(N * 3), c = new Float32Array(N * 3), cor = new T.Color(), R = Math.random;
  for (let i = 0; i < N; i++) { p.set([(R() - .5) * 64, R() * 24, -10 + R() * 34], i * 3); cor.set(cores[i % cores.length]); const l = .75 + R() * .35; c.set([cor.r * l, cor.g * l, cor.b * l], i * 3); }
  const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3));
  const pts = new T.Points(g, this.guardar(new T.PointsMaterial({ size: .17, vertexColors: true, transparent: true, opacity: .95, depthWrite: false }))); pts.frustumCulled = false; this.s.add(pts); let t = 0;
  const P = this.papelP = { pts, fim: false, anda(dt) { if (!pts.visible) return; t += dt; let vivos = 0; for (let i = 0; i < N; i++) { const j = i * 3; if (p[j + 1] < -20) continue; p[j + 1] -= (.9 + i % 7 * .13) * dt; p[j] += Math.sin(t * 2.1 + i) * .55 * dt; p[j + 2] += Math.cos(t * 1.6 + i * 1.3) * .4 * dt; if (p[j + 1] < .02) { if (P.fim) p[j + 1] = -50; else p[j + 1] += 24; } else vivos++; } g.attributes.position.needsUpdate = true; if (P.fim && !vivos) pts.visible = false; } };
  return P;
};
// moeda do sorteio: disco dourado que o juiz joga para o alto (posição em metros do campo 3D)
L3.moeda = function () {
  if (!this.moedaM) { const m = new T.Mesh(this.guardar(new T.CylinderGeometry(.075, .075, .012, 20)), this.guardar(new T.MeshStandardMaterial({ color: '#e8c25a', metalness: .85, roughness: .3, emissive: '#3a2a08' }))); m.visible = false; this.s.add(m); this.moedaM = m; }
  return this.moedaM;
};
})(window);
