/* GRÁFICOS 3D: céu de verdade (fotos CC0 de lib/texturas-dados.js), gramado com textura fotográfica e faixas de corte
   que clareiam ou escurecem conforme o lado da câmera, clima que muda aos poucos durante o jogo (o fim de tarde vira
   crepúsculo e os refletores acendem, a chuva aperta e alivia, garoa que chega no meio do jogo, neblina, relâmpago) e
   qualidade automática: o jogo mede a fluidez (FPS) e baixa resolução, sombras e torcida se o aparelho não acompanhar.
   Apagar este arquivo volta ao visual anterior, sem quebrar nada. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM; if (!T || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype, TX = () => WF.TEXTURAS || null, NIVEL = { baixa: 0, media: 1, alta: 2, ultra: 2 }, NOME = ['baixa', 'média', 'alta'];
const fracao = n => [.42, .72, 1][n], suave = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const celular = () => !!(raiz.matchMedia && matchMedia('(pointer: coarse)').matches) || Math.min(screen.width || 999, screen.height || 999) < 560;
const Graficos = WF.Graficos = {
  pref: () => (WF.Transmissao ? WF.Transmissao.qualidade() : 'auto'),
  inicial() { const p = this.pref(); return p in NIVEL ? NIVEL[p] : celular() ? 1 : 2; } // no automático, celular começa na média
};
const imgs = {}; // a mesma imagem serve para todas as partidas (cada partida cria as suas texturas)
function imagem(src, cb) { let i = imgs[src]; if (!i) { i = imgs[src] = new Image(); i.src = src; } if (i.complete && i.naturalWidth) cb(i); else i.addEventListener('load', () => cb(i), { once: true }); }
function texFoto(L, src, srgb, pronto) { const t = L.guardar(new T.Texture()); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; imagem(src, i => { if (!L.lixo.length) return; t.image = i; t.needsUpdate = true; if (pronto) pronto(t); }); return t; }
{ const C = T.ShaderChunk, a = 'color = ACESOutputMat * color;'; // depois da curva ACES, tira um pouco da saturação: cores de TV, não de desenho animado
  if (C && C.tonemapping_pars_fragment && C.tonemapping_pars_fragment.includes(a) && !C.tonemapping_pars_fragment.includes('wfmSat')) C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(a, a + '\n\tfloat wfmSat = .84; color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, wfmSat );'); }
const COR = { solTarde: new T.Color(0xff8a45), hemiTarde: new T.Color(0x8e98c8), ceuTarde: new T.Color(0x7d6f86), solMeio: new T.Color(0xffb46e) };

// o sol do pôr do sol já vem na foto do céu: o disco desenhado ficaria repetido
const disco0 = L3.discoSol; L3.discoSol = function (p) { if (TX() && TX().ceu_entardecer) return; return disco0.call(this, p); };

L3.melhorar = function () { // chamado no fim do construtor do Leitor3D, antes do primeiro quadro
  this.nivel = Graficos.inicial(); this.qAuto = Graficos.pref() === 'auto'; this.escala = 1; this.bom = 0;
  this.r.shadowMap.type = this.nivel >= 2 ? T.PCFSoftShadowMap : T.PCFShadowMap;
  const cl = this.cfg.clima, sd = this.cfg.seed >>> 0; this.neblina = cl === 'neblina' || ['nublado', 'chuva', 'noite'].includes(cl) && sd % 4 === 1;
  this.garoa = cl === 'nublado' && !this.neblina && sd % 3 === 0; this.raios = this.molhado && (this.noite || sd % 3 === 0);
  this.ceuFoto(); this.gramaFoto(); this.climaBase(); this.tonsCinema(); this.aplicarQualidade();
};
L3.tonsCinema = function () { // curva de cor de cinema (ACES): realces suaves, cores menos chapadas; telas, LED e brilhos ficam de fora
  const r = this.r, X = raiz.WFM_TONS || {}; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = X.exp || (this.noite ? 1.12 : this.molhado ? 1.12 : 1.06);
  this.s.traverse(o => { const m = o.material; if (!m || Array.isArray(m)) return; if (o.isSprite || m.blending === T.AdditiveBlending) m.toneMapped = false; });
};
L3.ceuFoto = function () { // panorama CC0 só da metade de cima, girado para o sol da foto bater com a luz da cena
  const X = TX(); if (!X) return; const cl = this.cfg.clima, h = this.hora;
  const k = this.neblina ? 'neblina' : this.noite ? 'noite' : cl === 'chuva' || cl === 'neve' || cl === 'nublado' ? 'nublado' : h === 'fim de tarde' ? 'entardecer' : h === 'tarde' ? 'tarde' : 'dia', src = X['ceu_' + k]; if (!src) return; this.chaveCeu = k;
  const tint = k === 'noite' ? (this.neblina ? 0x6a7690 : 0x8a9cc8) : k === 'nublado' ? (cl === 'chuva' ? 0x8c959e : cl === 'neve' ? 0xdfe5ea : 0xd2d9df) : k === 'neblina' ? (this.noite ? 0x46505e : 0xeceef0) : cl === 'calor' ? 0xfff0dc : 0xffffff;
  const m = this.mCeu = this.guardar(new T.MeshBasicMaterial({ color: tint, side: T.BackSide, fog: false, depthWrite: false })), d = this.domoFoto = new T.Mesh(this.guardar(new T.SphereGeometry(450, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2)), m);
  m.map = texFoto(this, src, true, () => { d.visible = true; }); m.map.anisotropy = 4; this.ceuCor0 = m.color.clone();
  const sp = this.sol.position; d.rotation.y = Math.PI - .59 * Math.PI * 2 - Math.atan2(sp.z, sp.x); d.renderOrder = -1.5; d.visible = false; this.s.add(d);
};
L3.gramaFoto = function () { // grama de verdade (CC0) multiplicada sobre o desenho do campo: as linhas e as faixas continuam nítidas
  const X = TX(), mg = this.mGrama; if (!X || !X.grama || !mg || this.cfg.clima === 'terra') return;
  const cinza = this.guardar(new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)); cinza.needsUpdate = true;
  const U = this.uGrama = { tFoto: { value: cinza }, tDet: { value: this.texGrama() }, uCamX: { value: 0 }, uFaixa: { value: this.molhado ? .05 : .085 } };
  const W = raiz.WFM_TONS || {}, SAT = W.sat || .92, TINT = W.tint || (this.noite ? '.67, .79, .63' : '.78, .84, .72'), BORDA = this.noite ? .2 : 0;
  const tex = texFoto(this, X.grama, false, t => { U.tFoto.value = t; }); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.anisotropy = this.nivel >= 2 ? 8 : 4;
  mg.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.fragmentShader = 'uniform sampler2D tDet, tFoto; uniform float uCamX, uFaixa;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 { vec2 q = vMapUv * vec2(76.0, 53.0); vec3 f = texture2D(tFoto, q * .5).rgb * 2.0, f2 = texture2D(tFoto, q * .071 + .37).rgb * 2.0; float d = texture2D(tDet, q * 1.6).r;
   diffuseColor.rgb *= clamp(mix(vec3(1.0), f * .62 + f2 * .38, .78) * (.86 + d * .28), .3, 1.9);
   float xm = vMapUv.x * 121.0 - 60.5, fx = mod(floor((xm + 52.5) / 7.5), 2.0) * 2.0 - 1.0;
   diffuseColor.rgb *= 1.0 + uFaixa * fx * clamp((uCamX - xm) / 28.0, -1.0, 1.0) * step(abs(xm), 52.5);
   { vec2 pm = vec2(xm, vMapUv.y * 84.0 - 42.0), ap = abs(pm); float man = texture2D(tFoto, q * .023 + .11).g + texture2D(tDet, q * .13).r * .6; // desgaste: boca do gol, marca do pênalti, meio e a corrida dos bandeirinhas
     float dg = max(max(1.0 - length((ap - vec2(50.6, 0.0)) / vec2(3.4, 5.2)), .7 - length((ap - vec2(41.5, 0.0)) / 3.0)), max(.55 - length(pm / 5.5), .4 - abs(ap.y - 35.2) * .5 - step(52.0, ap.x)));
     dg = smoothstep(.05, .75, dg * (.55 + man * .75)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.28, 1.02, .74), dg * .8); }
   float lu = dot(diffuseColor.rgb, vec3(.299, .587, .114)); diffuseColor.rgb = mix(vec3(lu), diffuseColor.rgb, ${SAT.toFixed(2)}) * vec3(${TINT});
   diffuseColor.rgb *= 1.0 - ${BORDA.toFixed(2)} * smoothstep(.5, 1.2, length(vec2(xm / 60.0, (vMapUv.y * 84.0 - 42.0) / 40.0))); }`); }; // faixas de corte: a grama deitada muda de tom conforme o lado de onde a câmera olha; o verde fica menos de desenho
  mg.needsUpdate = true;
};
L3.climaBase = function () { // guarda a luz do começo do jogo; daqui ela muda aos poucos
  const f = this.s.fog; if (this.neblina) { const c = this.noite ? 0x161d29 : this.molhado ? 0x8f989f : 0xbcc3c8; f.color.set(c); this.s.background.set(c); f.near = this.noite ? 22 : 30; f.far = this.noite ? 175 : 215; }
  this.cb = { sc: this.sol.color.clone(), si: this.sol.intensity, hc: this.hemi.color.clone(), hi: this.hemi0, p: 0, raio: 0, tRaio: 20 + (this.cfg.seed >>> 0) % 30 };
  this.entardecer = this.hora === 'fim de tarde' ? 1 : this.hora === 'tarde' ? .4 : 0;
  if (this.entardecer === 1 && this.holofotes.length) { // fim de tarde: os refletores acendem quando escurece
    const tex = this.textura(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.16, 'rgba(255,248,225,.75)'); r.addColorStop(.45, 'rgba(255,236,190,.16)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const m = this.mHaloTarde = this.guardar(new T.SpriteMaterial({ map: tex, color: 0xfff4da, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    for (const [x, y, z, s] of this.holofotes) { const p = new T.Sprite(m); p.position.set(x, y + .3, z); p.scale.setScalar(s * 1.4); this.s.add(p); }
    if (this.nivel > 0) this.luzesTarde = [[38, 34], [38, -34], [-38, -34], [-38, 34]].map(([x, z]) => { const q = new T.DirectionalLight(0xe3ecff, 0); q.position.set(x, 62, z); this.s.add(q); return q; });
  }
  if (this.garoa) { // nublado que vira garoa no meio do segundo tempo
    const N = 1300, p = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 140, y = Math.random() * 40, z = (Math.random() - .5) * 105; p.set([x, y, z, x + .08, y + .6, z + .04], i * 6); }
    const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); this.mGaroa = this.guardar(new T.LineBasicMaterial({ color: 0xd4e2ee, transparent: true, opacity: 0, depthWrite: false }));
    this.gGaroa = new T.LineSegments(g, this.mGaroa); this.gGaroa.frustumCulled = false; this.gGaroa.visible = false; this.s.add(this.gGaroa);
  }
};
L3.climaVivo = function (co, dt) { // a cada quadro: luz do entardecer, intensidade da chuva, garoa e relâmpago
  const C = this.cb; if (!C || !(dt >= 0)) return; const t = this.t || 0, min = co && co.painel ? parseInt(co.painel.t, 10) : NaN; if (min >= 0 && min < 140) C.p = Math.max(C.p, Math.min(1, min / 95));
  const e = this.entardecer; let hemi = C.hi;
  if (e) { const k = suave(C.p) * e, s = this.sol; s.color.copy(C.sc).lerp(e === 1 ? COR.solTarde : COR.solMeio, k * .9); s.intensity = C.si * (1 - .5 * k); this.hemi.color.copy(C.hc).lerp(COR.hemiTarde, k * .75); hemi = C.hi * (1 - .38 * k);
    if (this.mCeu && this.ceuCor0) this.mCeu.color.copy(this.ceuCor0).lerp(COR.ceuTarde, k * .8);
    const acesa = suave((C.p - .35) / .45) * (e === 1 ? 1 : 0); if (this.mHaloTarde) this.mHaloTarde.opacity = acesa; if (this.luzesTarde) for (const q of this.luzesTarde) q.intensity = .62 * acesa; }
  if (this.molhado && this.chuva) { // a chuva aperta e alivia devagar
    const k = .5 + .5 * (.5 + .5 * Math.sin(t * .045 + 1.3)) * (.75 + .25 * Math.sin(t * .17)), n = this.chuva.geometry.attributes.position.count; this.chuva.geometry.setDrawRange(0, Math.floor(n / 2 * k * fracao(this.nivel)) * 2); this.chuva.material.opacity = .3 + .16 * k; }
  if (this.gGaroa) { const k = suave((C.p - .5) / .15) * (1 - suave((C.p - .85) / .12)); this.gGaroa.visible = k > .02; if (this.gGaroa.visible) { this.mGaroa.opacity = .34 * k; const a = this.gGaroa.geometry.attributes.position, p = a.array, d = dt * 26; for (let i = 0; i < p.length; i += 6) { p[i + 1] -= d; p[i + 4] -= d; if (p[i + 1] < 0) { p[i + 1] += 40; p[i + 4] += 40; } } a.needsUpdate = true; this.gGaroa.geometry.setDrawRange(0, Math.floor(a.count / 2 * fracao(this.nivel)) * 2); } }
  if (this.raios) { C.tRaio -= dt; if (C.tRaio <= 0) { C.raio = 1; C.tRaio = 28 + Math.random() * 45; } if (C.raio > 0) { C.raio = Math.max(0, C.raio - dt * 3.2); hemi *= 1 + (C.raio > .55 && C.raio < .75 ? .4 : C.raio) * 2.6; } } // relâmpago: dois clarões rápidos
  this.hemi0 = this.hemi.intensity = hemi; // os fogos de artifício partem de hemi0
};
L3.aplicarQualidade = function () { // nível 0 baixa, 1 média, 2 alta; "escala" afina a resolução dentro do nível
  const n = this.nivel, r = this.r, base = [.8, 1.25, 2][n], pr = Math.max(.5, Math.min(raiz.devicePixelRatio || 1, base) * this.escala);
  if (Math.abs(r.getPixelRatio() - pr) > .01) { r.setPixelRatio(pr); this.medir(); }
  const s = this.sol, tam = n >= 2 ? 2048 : 1024; s.castShadow = n > 0; if (s.shadow.mapSize.x !== tam) { s.shadow.mapSize.set(tam, tam); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } }
  const f = fracao(n); for (const x of this.torcida || []) { if (x.userData.n0 === undefined) x.userData.n0 = x.count; x.count = Math.max(1, Math.floor(x.userData.n0 * f)); }
  if (this.chuva && !this.molhado) this.chuva.geometry.setDrawRange(0, Math.floor(this.chuva.geometry.attributes.position.count * f));
  this.rotuloFps();
};
L3.aliviar = function () { // mede a fluidez a cada 1 s; na automática, baixa a resolução e depois o nível assim que o FPS cai
  const t = performance.now(), d = t - (this.tq || t); this.tq = t; if (!(d > 0) || d > 250 || document.hidden) return;
  this.soma = (this.soma || 0) + d; this.nq = (this.nq || 0) + 1; if (d > (this.piorQ || 0)) this.piorQ = d; if (d > 50) this.trancos = (this.trancos || 0) + 1; if (this.soma < 1000) return;
  const fps = this.fps = 1000 * this.nq / this.soma; this.pior = this.piorQ; this.soma = this.nq = this.piorQ = 0; this.rotuloFps(); if (!this.qAuto || (this.t || 0) < 2) return;
  // muitos trancos seguidos também contam como lento (o FPS médio esconde engasgos)
  const tr = this.trancos || 0; this.trancos = 0; const lento = fps < 48 || tr >= 4, muito = fps < 34;
  if (lento) { this.bom = 0; this.ruim = (this.ruim || 0) + 1; if (!muito && this.ruim < 2) return; this.ruim = 0; // duas medidas seguidas (ou uma muito ruim) para não reagir a um soluço só
    if (muito && this.nivel > 0 && this.escala <= .85) { this.nivel--; this.escala = .9; } else if (this.escala > .72) this.escala = Math.max(.7, this.escala - .15); else if (this.nivel > 0) { this.nivel--; this.escala = .9; } else return; this.aplicarQualidade(); }
  else { this.ruim = 0; if (fps > 56.5 && this.escala < 1 && ++this.bom >= 4) { this.bom = 0; this.escala = Math.min(1, this.escala + .1); this.aplicarQualidade(); } }
};
L3.rotuloFps = function () { // "Mostrar a fluidez (FPS)" nas opções: FPS, pior quadro do último segundo e o peso da cena
  if (!(WF.Transmissao && WF.Transmissao.mostrarFps())) return; if (!this.elFps) { this.elFps = document.createElement('div'); this.elFps.className = 'fps-3d'; this.elFps.style.whiteSpace = 'pre-line'; this.caixa.appendChild(this.elFps); }
  const i = this.r.info, r = i.render, m = i.memory, k = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' mi' : n >= 1e3 ? Math.round(n / 1e3) + ' mil' : n;
  this.elFps.textContent = `${this.fps ? Math.round(this.fps) : '…'} FPS · pior quadro ${this.pior ? Math.round(this.pior) : '…'} ms · gráficos ${NOME[this.nivel]}${this.qAuto ? ' (auto)' : ''}\n${r.calls} chamadas · ${k(r.triangles)} triângulos · ${m.geometries} malhas · ${m.textures} texturas · resolução ${this.r.getPixelRatio().toFixed(2)}`;
};
// Antes do primeiro lance: compila os shaders de tudo que existe na cena, até do que ainda está escondido (rastro da bola,
// papel picado, flashes, garoa...). Sem isso cada efeito compilava na primeira vez que aparecia, travando o jogo por um instante.
L3.aquecerShaders = function () { // (nome próprio: banco3d.js já usa aquecer para o aquecimento dos reservas)
  const r = this.r, s = this.s, escondidos = []; this.aquecido = true;
  s.traverse(o => { if (!o.visible) { escondidos.push(o); o.visible = true; } const m = o.material; if (!m || Array.isArray(m) || !m.transparent || m.side !== T.DoubleSide || m.forceSinglePass || !o.geometry) return;
    // transparente dos dois lados e plano (faixa, bandeira, placa) ou de luz somada: desenhar em uma passada só dá o mesmo resultado e evita
    // recalcular o programa do material duas vezes por quadro
    if (m.blending === T.AdditiveBlending && !m.depthWrite) { m.forceSinglePass = true; return; } // luz somada (fachos dos refletores): a ordem não muda nada
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (b && Math.min(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) < 1e-4) m.forceSinglePass = true; });
  const sc = r.getScissorTest(), v = r.getScissor(new T.Vector4());
  try { r.compile(s, this.cam); r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.render(s, this.cam); } catch (e) { /* segue: compila na hora, como antes */ }
  finally { r.setScissor(v); r.setScissorTest(sc); for (const o of escondidos) o.visible = false; }
};
const desenhar0 = L3.desenhar;
L3.desenhar = function (co, dt) { this.climaVivo(co, dt); if (this.uGrama) this.uGrama.uCamX.value = this.cam.position.x; const q = this.nQuadro = (this.nQuadro || 0) + 1; if (q === 2 && !this.aquecido) this.aquecerShaders(); return desenhar0.call(this, co, dt); }; // no 2º quadro os jogadores já estão em campo
const fechar0 = L3.fechar;
L3.fechar = function () { if (this.elFps) this.elFps.remove(); return fechar0.call(this); };
})(window);
