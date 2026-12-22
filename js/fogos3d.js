/* FOGOS DE ARTIFÍCIO no estádio em 3D: foguetes no céu e chafarizes de faísca na beira do campo. O cálculo de cada faísca roda na placa de vídeo. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM, Som = WF.Som; if (!T || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype, MAX = 11000, R = Math.random;
class Fogos {
  constructor(L) {
    this.L = L; this.t = 0; this.i = 0; this.ate = 0; this.prox = 0; this.fila = []; this.chaf = []; this.luz = 0; const g = this.g = L.guardar(new T.BufferGeometry()); for (const [k, n] of [['position', 3], ['vel', 3], ['cor', 3], ['dados', 4]]) { const a = new T.BufferAttribute(new Float32Array(MAX * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } for (let i = 0; i < MAX; i++) g.attributes.dados.setXYZW(i, -99, 1, 0, 0);
    this.m = L.guardar(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 600 } }, vertexShader: `uniform float uT,uA; attribute vec3 vel,cor; attribute vec4 dados; varying vec3 vC; varying float vO;
void main() { float t = uT - dados.x, k = t / dados.y; vC = cor; vO = 0.; vec3 p = position; if (t > 0. && k < 1.) { float a = dados.z; p += vel * (1. - exp(-a * t)) / a; p.y -= dados.w * t * t * .5; vO = (1. - k) * (k < .08 ? k / .08 : 1.) * (.65 + .35 * sin(uT * 40. + position.x * 9. + vel.y * 5.)); vC = mix(vec3(1.), cor, smoothstep(0., .22, k)); } else p.y = -500.;
 vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uA * 1.5 / -mv.z, 2., 22.) * (.55 + .45 * (1. - k)); }`, fragmentShader: 'varying vec3 vC; varying float vO; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1. || vO <= 0.) discard; gl_FragColor = vec4(mix(vC, vec3(1.), .55 * (1. - smoothstep(0., .45, d))) * 1.5, vO * (1. - d) * 1.25); }' }));
    this.p = new T.Points(g, this.m); this.p.frustumCulled = false; this.p.renderOrder = 4; L.s.add(this.p); this.c = new T.Color();
  }
  ponto(x, y, z, vx, vy, vz, cor, nasce, vida, freio, peso) { const a = this.g.attributes, i = this.i; this.i = (i + 1) % MAX; this.c.set(cor); a.position.setXYZ(i, x, y, z); a.vel.setXYZ(i, vx, vy, vz); a.cor.setXYZ(i, this.c.r, this.c.g, this.c.b); a.dados.setXYZW(i, nasce, vida, freio, peso); this.mudou = true; }
  foguete(x, z, alt, cores) { // sobe riscando e abre no alto
    const t0 = this.t, sobe = .9, cor = cores[Math.floor(R() * cores.length)], cor2 = cores[Math.floor(R() * cores.length)]; for (let i = 0; i < 16; i++) this.ponto(x + (R() - .5) * .4, 14 + (alt - 14) * i / 16, z, (R() - .5) * 2, -3, (R() - .5) * 2, '#ffd9a0', t0 + sobe * i / 16, .5, 1.5, 2);
    const tipo = Math.floor(R() * 4), n = tipo === 3 ? 170 : 130, v0 = 30 + R() * 16; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; let v = v0 * (.92 + R() * .16), vx = Math.cos(a) * r, vy = y, vz = Math.sin(a) * r; if (tipo === 1) { vy *= .12; v *= 1.15; } if (tipo === 2) v *= i % 2 ? .5 : 1; for (let e = 0; e < 3; e++) this.ponto(x, alt, z, vx * v * (1 - e * .05), vy * v * (1 - e * .05), vz * v * (1 - e * .05), tipo === 2 && i % 2 ? cor2 : tipo === 3 ? '#ffcf6b' : cor, t0 + sobe + e * .05, (tipo === 3 ? 2.7 : 1.9 + R() * .5) - e * .25, 1.5, tipo === 3 ? 7 : 4); }
    this.fila.push(t0 + sobe);
  }
  ceu(seg, cores, forte) { this.cores = cores; this.ate = Math.max(this.ate, this.t + seg); this.forte = forte || 1; }
  chafariz(seg, cores, lugares) { this.chaf = lugares.map(l => [l, this.t + seg, cores]); } // faíscas saindo do chão
  estouro() { this.luz = 1; const c = Som.ligado() && Som.contexto && Som.contexto(); if (!c || c.state !== 'running') return; const n = Math.floor(c.sampleRate * .9), b = this.ruido = this.ruido || (() => { const x = c.createBuffer(1, n, c.sampleRate), d = x.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / n * 7); return x; })(), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.playbackRate.value = .55 + R() * .4; f.type = 'lowpass'; f.frequency.value = 340 + R() * 300; g.gain.value = .34; s.connect(f); f.connect(g); g.connect(c.destination); s.start(); s.onended = () => g.disconnect(); }
  anda(dt) {
    this.t += dt; this.m.uniforms.uT.value = this.t; this.m.uniforms.uA.value = this.L.r.domElement.height; if (this.t < this.ate && this.t >= this.prox) { this.prox = this.t + (.22 + R() * .4) / this.forte; this.foguete((R() - .5) * 150, -62 - R() * 40, 42 + R() * 26, this.cores); if (R() < .25) this.foguete((R() < .5 ? -1 : 1) * (90 + R() * 20), (R() - .6) * 70, 40 + R() * 20, this.cores); }
    while (this.fila.length && this.fila[0] <= this.t) { this.fila.shift(); this.estouro(); } this.chaf = this.chaf.filter(c => c[1] > this.t); if (dt) for (const [l, , cores] of this.chaf) for (let i = 0; i < Math.min(5, Math.ceil(dt * 120)); i++) this.ponto(l[0], .2, l[1], (R() - .5) * 2.4, 8.5 + R() * 4.5, (R() - .5) * 2.4, i % 3 ? cores[i % cores.length] : '#ffe3a0', this.t - R() * dt, .85 + R() * .4, .35, 9.5);
    this.luz *= Math.exp(-dt * 5); if (this.L.hemi) this.L.hemi.intensity = this.L.hemi0 * (1 + this.luz * .28); if (this.mudou) { for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true; this.mudou = false; }
  }
}
L3.soltarFogos = function (o) { // { ceu: segundos, chao: segundos, cores, lugares, forte }
  if (raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches) return; const F = this.fogos = this.fogos || new Fogos(this), k = this.kit[o.lado || 'CASA'], claro = c => { const x = new T.Color(c), h = {}; x.getHSL(h); return '#' + x.setHSL(h.h, h.s, Math.max(.55, h.l)).getHexString(); }, cores = (o.cores || [k.camisa, k.detalhe, '#ffd36b']).map(claro); // cor escura não aparece no céu
  if (o.ceu) F.ceu(o.ceu, cores, o.forte); if (o.chao) F.chafariz(o.chao, cores, o.lugares || [[-50, -37], [-50, 37], [50, -37], [50, 37]]);
};
const festejar = L3.festejar;
L3.festejar = function (co, dt) { // gol: faíscas; jogo grande, clássico ou título: fogos no céu também
  const e = co.evento, gol = e.tipo === 'GOL' && e.time; if (gol && this.ultFogo !== e) { this.ultFogo = e; const casa = e.time === 'CASA', grande = (this.cfg.importancia || 0) >= .5 || (this.cfg.quente || 0) >= .8; if (casa || this.cfg.regras && this.cfg.regras.neutro || grande) this.soltarFogos({ lado: e.time, chao: 3.4, ceu: grande ? 7 : casa ? 3 : 0, forte: grande ? 1.5 : 1, lugares: [-1, 1].flatMap(s => [-30, -20, 20, 30].map(z => [s * 56.5, z])) }); }
  if (e.tipo === 'TITULO' && this.ultFogo !== e) { this.ultFogo = e; this.soltarFogos({ lado: e.time || 'CASA', ceu: 40, chao: 9, forte: 1.8, lugares: [[-9, -3], [9, -3], [-12, 2], [12, 2]] }); }
  return festejar.call(this, co, dt);
};
})(window);
