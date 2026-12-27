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

L3.arquibancadaAoSol = function () { // degraus, bandeiras, traves, placas e o que mais recebe sol também entram na sombra da cobertura
  if (!this.uSolT || !this.diaDeSol) return; const feitos = new Set([this.mGrama, this.mGente]), U = this.uSolT;
  this.s.traverse(o => { const m = o.material; if (!m || Array.isArray(m) || feitos.has(m) || !(m.isMeshLambertMaterial || m.isMeshPhongMaterial) || m.userData.solT) return; feitos.add(m); m.userData.solT = 1;
    const antes = m.onBeforeCompile, ch = m.customProgramCacheKey.call(m); m.onBeforeCompile = function (sh, r) { antes.call(this, sh, r); Graficos.sombrear(sh, U); }; m.customProgramCacheKey = () => ch + '|solT'; m.needsUpdate = true; });
};
Graficos.sombrear = function (sh, U) { // põe a sombra da cobertura num material já montado (o ponto no mundo sai da câmera, sem varying novo)
  if (!U || sh.fragmentShader.includes('solTeto(')) return; Object.assign(sh.uniforms, U); sh.fragmentShader = Graficos.GLSL_SOL + sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= solTeto(cameraPosition - vViewPosition * mat3(viewMatrix));');
};
// o sol do pôr do sol já vem na foto do céu: o disco desenhado ficaria repetido
const disco0 = L3.discoSol; L3.discoSol = function (p) { if (TX() && TX().ceu_entardecer) return; return disco0.call(this, p); };

L3.melhorar = function () { // chamado no fim do construtor do Leitor3D, antes do primeiro quadro
  this.nivel = Graficos.inicial(); this.qAuto = Graficos.pref() === 'auto'; this.escala = 1; this.bom = 0;
  this.r.shadowMap.type = this.nivel >= 2 ? T.PCFSoftShadowMap : T.PCFShadowMap;
  const cl = this.cfg.clima, sd = this.cfg.seed >>> 0; this.neblina = cl === 'neblina' || ['nublado', 'chuva', 'noite'].includes(cl) && sd % 4 === 1;
  this.garoa = cl === 'nublado' && !this.neblina && sd % 3 === 0; this.raios = this.molhado && (this.noite || sd % 3 === 0);
  this.prepararSol(); this.ceuFoto(); this.gramaFoto(); this.climaBase(); this.tonsCinema(); this.aplicarQualidade();
};
L3.tonsCinema = function () { // curva de cor de cinema (ACES): realces suaves, cores menos chapadas; telas, LED e brilhos ficam de fora
  const r = this.r, X = raiz.WFM_TONS || {}; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = X.exp || (this.noite ? 1.12 : this.molhado ? 1.12 : 1.06);
  this.arquibancadaAoSol();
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
  const cinza = this.guardar(new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)); cinza.needsUpdate = true; const neve = this.cfg.clima === 'neve', chuva = this.molhado;
  // cada estádio tem o seu corte: faixas em pé, xadrez ou xadrez com faixas largas
  const nomeC = String(this.cfg.casa.time.nome || ''), corte = [...nomeC].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 5) % 3, larg = [5.83, 5.25, 7.5][corte], cruz = [.22, .85, .6][corte];
  const U = this.uGrama = Object.assign({ tFoto: { value: cinza }, tDet: { value: this.texGrama() }, uFaixa: { value: chuva ? .075 : this.noite ? .1 : .12 } }, this.uSolT);
  const W = raiz.WFM_TONS || {}, TINT = W.tint || (neve ? '.9, .95, .95' : chuva ? '1.12, 1.02, .82' : this.noite ? '1.12, .68, .66' : this.cfg.clima === 'calor' ? '.95, .84, .8' : this.hora === 'fim de tarde' ? '1.42, .93, .74' : '1.6, .85, .84'), BORDA = this.noite ? .34 : .06;
  const tex = texFoto(this, X.grama, false, t => { U.tFoto.value = t; }); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.anisotropy = this.nivel >= 2 ? 8 : 4;
  mg.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.fragmentShader = 'uniform sampler2D tDet, tFoto; uniform float uFaixa;\n' + GLSL_SOL + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 vec3 pG = vec3(vMapUv.x * 121.0 - 60.5, 0.0, 42.0 - vMapUv.y * 84.0); vec3 olG = cameraPosition - pG; float dG = length(olG); olG /= dG;
 { vec2 q = vMapUv * vec2(76.0, 53.0), ap = abs(pG.xz); vec3 f = texture2D(tFoto, q * .5).rgb * 2.0, f2 = texture2D(tFoto, q * .071 + .37).rgb * 2.0, m3 = texture2D(tFoto, q * .017 + .11).rgb * 2.0; float d = texture2D(tDet, q * 1.6).r;
   float tinta = ${neve ? 'smoothstep(.2, .4, diffuseColor.r - diffuseColor.b)' : 'smoothstep(.22, .55, diffuseColor.b)'}, l3 = dot(m3, vec3(.333)), l2 = dot(f2, vec3(.333)); // tinta: onde passa a linha de cal
   vec3 fol = clamp(mix(vec3(1.0), f * .6 + f2 * .4, .8) * (.8 + d * .4), .25, 1.9);
   vec3 cg = diffuseColor.rgb * fol * vec3(${TINT});
   cg *= mix(vec3(.86, .92, .9), vec3(1.14, 1.07, 1.02), clamp((l3 - 1.0) * 1.6 + (l2 - 1.0) * .5 + .5, 0.0, 1.0)); // manchas largas: campo de verdade nunca tem um verde só
   vec2 on = sin(3.14159 * vec2(pG.x + 52.5, pG.z + 34.0) / ${larg.toFixed(2)}), fx = clamp(on / (fwidth(on) + .09), -1.0, 1.0); // o cortador deita a folha para um lado e para o outro: a faixa clareia ou escurece conforme de onde se olha
   float dentro = step(ap.x, 52.5) * step(ap.y, 34.0); cg *= 1.0 + dentro * uFaixa * (fx.x * (olG.z * 1.1 + .25) + ${cruz.toFixed(2)} * fx.y * (olG.x * 1.1 + .25));
   { float man = l3 * .5 + d * .4 + l2 * .35, dg = max(max(1.0 - length((ap - vec2(50.4, 0.0)) / vec2(3.6, 5.0)), .72 - length((ap - vec2(41.5, 0.0)) / 2.6)), max(.42 - length(pG.xz / 5.5), .42 - abs(ap.y - 35.2) * .5 - step(52.0, ap.x)));
     dg = smoothstep(.12, .85, dg * man); cg = mix(cg, vec3(.165, .145, .07) * fol * ${this.noite ? '.8' : '1.0'}, dg * ${neve ? '.3' : '.62'}); // desgaste: a terra aparece na boca do gol, na marca do pênalti e no meio
     cg = mix(cg, vec3(.12, .115, .045) * fol, .38 * dentro * smoothstep(1.31, 1.45, l2 * .55 + d * .3 + l3 * .42)); } // tufos arrancados pelas travas
${chuva ? `   { float po = clamp(1.0 - diffuseColor.g / .131, 0.0, 1.0); po = smoothstep(.12, .62, po + (l3 - 1.0) * .5 + (l2 - 1.0) * .25) * step(.02, po); cg = mix(cg * (1.0 + .35 * po), ${this.noite ? 'vec3(.06, .08, .1)' : 'vec3(.2, .25, .26)'}, po * (.1 + .7 * pow(1.0 - olG.y, 2.0))); } // poça: espelho do céu entre as folhas, em vez de mancha escura
` : ''}   cg *= 1.0 + .3 * pow(1.0 - olG.y, 5.0); // rente ao chão a ponta das folhas pega luz
   diffuseColor.rgb = mix(cg, diffuseColor.rgb * (.72 + .28 * d * 2.0) * ${neve ? '1.0' : '.9'}, tinta * (1.0 - .35 * smoothstep(1.15, .75, l2 * .5 + d))); // a cal falha onde a grama está gasta
   diffuseColor.rgb *= 1.0 - ${BORDA.toFixed(2)} * smoothstep(.55, 1.25, length(pG.xz / vec2(60.0, 40.0))); }`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= solTeto(pG);'); };
  mg.needsUpdate = true;
};
// ---------- sol e sombra do estádio ----------
// A cobertura tapa o sol: a sombra dela corta o gramado, os jogadores e a arquibancada, como nos jogos de dia de verdade. É uma conta
// (a abertura do teto é um retângulo de cantos redondos), não um mapa de sombra: vale em todos os níveis e quase não pesa.
const GLSL_SOL = `uniform vec4 uTeto, uSolS;
float solTeto(vec3 p) { vec2 q = abs(p.xz + uSolS.xy * (uTeto.w - p.y)) - uTeto.xy + uTeto.z; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uTeto.z; return 1.0 - uSolS.z * smoothstep(-.7, .7, d) * (1.0 - smoothstep(uSolS.w - .7, uSolS.w + .7, d)) * step(p.y, uTeto.w); }
`;
Graficos.GLSL_SOL = GLSL_SOL;
L3.prepararSol = function () {
  const cap = this.cfg.casa.time.capacidade || 42000, baixo = cap < 8000 ? 8 : cap < 20000 ? 12 : 14, alto = cap < 20000 ? 0 : cap < 38000 ? 8 : 12, y = 1.45 + (baixo - 1) * .95, oB = baixo * 1.25, l = this.sol, h = this.hora; // as mesmas contas da arquibancada
  const tt = alto ? new T.Vector4(62 + oB + 2, 44 + oB + 2, 12 + oB, y + 3.6 + (alto - 1) * 1.15 + 6.5) : new T.Vector4(400, 44.3 + oB - Math.min(oB * .7, 9.5), 0, y + 5.4);
  this.uSolT = { uTeto: { value: tt }, uSolS: { value: new T.Vector4(0, 0, 0, alto ? alto * 1.25 - .5 : Math.min(oB * .7, 9.5)) } }; this.diaDeSol = false;
  if (this.noite) { l.color.set(0xeaf1ff); l.intensity = 1.9; this.hemi.color.set(0xb4c6f0); this.hemi.groundColor.set(0x26382c); this.hemi.intensity = this.hemi0 = .78; return; } // noite: branco frio dos refletores, menos luz de fundo
  if (h !== 'meio-dia' && h !== 'tarde' && h !== 'fim de tarde') return; this.diaDeSol = true;
  // dia: sol mais forte e mais de lado, sombra azulada do céu
  if (h === 'meio-dia') { l.position.set(-44, 54, 48); l.color.set(0xfff1d8); l.intensity = 3.3; } else if (h === 'tarde') { l.position.set(-60, 47, 36); l.color.set(0xffe6c0); l.intensity = 3.4; } else { l.position.set(-68, 35, 31); l.color.set(0xffbd7a); l.intensity = 3.3; }
  this.hemi.color.set(h === 'fim de tarde' ? 0xe3d3dc : 0xdfeaff); this.hemi.groundColor.set(0x46603a); this.hemi.intensity = this.hemi0 = h === 'fim de tarde' ? 1.3 : 1.42;
  l.shadow.bias = -.0005; l.shadow.normalBias = .02;
};
L3.solVivo = function () { // a cada quadro: para onde a sombra cai e quanto ela pesa (some quando os refletores assumem)
  const u = this.uSolT; if (!u) return; const p = this.sol.position, a = this.sol.target.position, dy = p.y - a.y, s = u.uSolS.value; if (!this.diaDeSol || dy < 8) { s.z = 0; return; }
  s.x = (p.x - a.x) / dy; s.y = (p.z - a.z) / dy; s.z = .82 - .45 * (this.acesa || 0); // na sombra ainda chega luz rebatida: a bola tem de aparecer
};
L3.naSombra = function (x, z) { // a mesma conta, para quem está em pé no gramado
  const t = this.uSolT.uTeto.value, s = this.uSolT.uSolS.value; if (!s.z) return 0; const qx = Math.abs(x + s.x * t.w) - t.x + t.z, qz = Math.abs(z + s.y * t.w) - t.y + t.z, d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - t.z; return d > 0 && d < s.w ? s.z : 0;
};
// ---------- pé no chão: sombra de contato e, à noite, as três sombras dos outros refletores ----------
L3.sombrasPe = function () { // duas malhas repetidas, uma chamada cada; nada é criado por quadro
  let S = this.sPe; if (!S) {
    const mk = (tex, n, op, w) => { const g = this.guardar(new T.PlaneGeometry(w, 1)); g.rotateX(-Math.PI / 2); const m = new T.InstancedMesh(g, this.guardar(new T.MeshBasicMaterial({ map: tex, color: 0x04100a, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), n); m.frustumCulled = false; m.renderOrder = 1; m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.s.add(m); return m; };
    const poca = this.textura(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const vulto = this.textura(64, 128, (g, w, h) => { g.filter = 'blur(2.5px)'; g.fillStyle = '#fff'; const e = (x, y, a, b, r) => { g.beginPath(); g.ellipse(x, y, a, b, r || 0, 0, 7); g.fill(); }; e(25, 104, 4.5, 21, .1); e(39, 104, 4.5, 21, -.1); e(32, 78, 10.5, 12); e(32, 52, 12, 22); e(18, 56, 3.6, 21, .16); e(46, 56, 3.6, 21, -.16); e(32, 20, 6.5, 9); g.filter = 'none'; // silhueta de pé (o pé fica embaixo), que some para o lado da cabeça
      const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(0,0,0,.72)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; });
    S = this.sPe = { poca: mk(poca, 48, .5, 1), vulto: mk(vulto, 144, this.noite ? .34 : .5, 1), luz: [[62, 46], [62, -46], [-62, -46]] };
  }
  const A = S.poca.instanceMatrix.array, B = S.vulto.instanceMatrix.array, noite = this.noite || (this.acesa || 0) > .6, semMapa = this.nivel === 0 && !this.noite, sl = this.sol.position; let n = 0, k = 0;
  const poe = (M, i, x, z, larg, comp, sx, sz) => { const o = i * 16; M[o] = -sz * larg; M[o + 1] = 0; M[o + 2] = sx * larg; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = 1; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = -sx * comp; M[o + 9] = 0; M[o + 10] = -sz * comp; M[o + 11] = 0; M[o + 12] = x + sx * comp * .47; M[o + 13] = .022; M[o + 14] = z + sz * comp * .47; M[o + 15] = 1; };
  const um = b => { const r = b.raiz, p = r.position; if (!r.visible || n >= 48 || Math.abs(p.x) > 58 || Math.abs(p.z) > 39) return; const alt = Math.max(0, p.y + (b.corpo.position.y > 0 ? b.corpo.position.y : 0)), e = r.scale.y / 1.34, deit = Math.min(1, Math.abs(b.corpo.rotation.x) + Math.abs(b.corpo.rotation.z)), c = Math.cos(b.raiz.rotation.y), s = -Math.sin(b.raiz.rotation.y), t = (1.05 + deit * .5) * e / (1 + alt * .6);
    const o = n * 16; A[o] = c * t; A[o + 1] = 0; A[o + 2] = s * t; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = 1; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = -s * t * .9; A[o + 9] = 0; A[o + 10] = c * t * .9; A[o + 11] = 0; A[o + 12] = p.x; A[o + 13] = .02; A[o + 14] = p.z; A[o + 15] = 1; n++;
    if (deit > .7) return; const lg = 1.35 * e;
    if (noite) { for (const [lx, lz] of S.luz) { if (k >= 144) return; const dx = p.x - lx, dz = p.z - lz, d = Math.hypot(dx, dz) || 1, comp = Math.min(4.2, 2.35 * e * d / 38); poe(B, k++, p.x + dx / d * alt * 1.2, p.z + dz / d * alt * 1.2, lg, comp, dx / d, dz / d); } }
    if (semMapa && k < 144 && !this.naSombra(p.x, p.z)) { const d = Math.hypot(sl.x, sl.z) || 1, comp = Math.min(5, 2.35 * e * d / Math.max(20, sl.y)); poe(B, k++, p.x, p.z, lg, comp, -sl.x / d, -sl.z / d); } };
  for (const b of this.bonecos.values()) um(b); if (this.bJuizes) for (const b of this.bJuizes) um(b);
  S.poca.count = n; S.vulto.count = k; S.poca.visible = n > 0; S.vulto.visible = k > 0; S.poca.instanceMatrix.needsUpdate = S.vulto.instanceMatrix.needsUpdate = true;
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
  if (this.uSuor) this.uSuor.value = (this.molhado ? 0 : .06 + C.p * .2 + (this.cfg.clima === 'calor' ? .1 : 0)) * (this.nivel > 0 ? 1 : 0); // o suor aparece com o passar do jogo
  const e = this.entardecer; let hemi = C.hi;
  if (e) { const k = suave(C.p) * e, s = this.sol; s.color.copy(C.sc).lerp(e === 1 ? COR.solTarde : COR.solMeio, k * .9); s.intensity = C.si * (1 - .5 * k); this.hemi.color.copy(C.hc).lerp(COR.hemiTarde, k * .75); hemi = C.hi * (1 - .38 * k);
    if (this.mCeu && this.ceuCor0) this.mCeu.color.copy(this.ceuCor0).lerp(COR.ceuTarde, k * .8);
    const acesa = this.acesa = suave((C.p - .35) / .45) * (e === 1 ? 1 : 0); if (this.mHaloTarde) this.mHaloTarde.opacity = acesa; if (this.luzesTarde) for (const q of this.luzesTarde) q.intensity = .62 * acesa; }
  if (this.molhado && this.chuva) { // a chuva aperta e alivia devagar
    const k = .5 + .5 * (.5 + .5 * Math.sin(t * .045 + 1.3)) * (.75 + .25 * Math.sin(t * .17)), n = this.chuva.geometry.attributes.position.count; this.chuva.geometry.setDrawRange(0, Math.floor(n / 2 * k * fracao(this.nivel)) * 2); this.chuva.material.opacity = .3 + .16 * k; }
  if (this.gGaroa) { const k = suave((C.p - .5) / .15) * (1 - suave((C.p - .85) / .12)); this.gGaroa.visible = k > .02; if (this.gGaroa.visible) { this.mGaroa.opacity = .34 * k; const a = this.gGaroa.geometry.attributes.position, p = a.array, d = dt * 26; for (let i = 0; i < p.length; i += 6) { p[i + 1] -= d; p[i + 4] -= d; if (p[i + 1] < 0) { p[i + 1] += 40; p[i + 4] += 40; } } a.needsUpdate = true; this.gGaroa.geometry.setDrawRange(0, Math.floor(a.count / 2 * fracao(this.nivel)) * 2); } }
  if (this.raios) { C.tRaio -= dt; if (C.tRaio <= 0) { C.raio = 1; C.tRaio = 28 + Math.random() * 45; } if (C.raio > 0) { C.raio = Math.max(0, C.raio - dt * 3.2); hemi *= 1 + (C.raio > .55 && C.raio < .75 ? .4 : C.raio) * 2.6; } } // relâmpago: dois clarões rápidos
  this.hemi0 = this.hemi.intensity = hemi; // os fogos de artifício partem de hemi0
};
L3.aplicarQualidade = function () { // nível 0 baixa, 1 média, 2 alta; "escala" afina a resolução dentro do nível
  const n = this.nivel, r = this.r, base = [.8, 1.25, 2][n], pr = Math.max(.5, Math.min(raiz.devicePixelRatio || 1, base) * this.escala);
  if (Math.abs(r.getPixelRatio() - pr) > .01) { r.setPixelRatio(pr); this.medir(); }
  const s = this.sol, tam = n >= 2 ? 2048 : 1024; const quer = n > 0; if (s.castShadow !== quer && this.nQuadro > 3 && WF.Liso) WF.Liso.preparar(r, this.s, this.cam, this.telaG && this.telaG.rt, () => { s.castShadow = quer; }, () => { s.castShadow = !quer; }).then(ok => { if (ok) s.castShadow = this.nivel > 0; }); else s.castShadow = quer; /* ligar ou tirar a sombra troca o programa de tudo: prepara antes, para não parar o jogo */ if (s.shadow.mapSize.x !== tam) { s.shadow.mapSize.set(tam, tam); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } }
  const f = fracao(n); for (const x of this.torcida || []) { if (x.userData.n0 === undefined) x.userData.n0 = x.count; x.count = Math.max(1, Math.floor(x.userData.n0 * f)); }
  if (this.chuva && !this.molhado) this.chuva.geometry.setDrawRange(0, Math.floor(this.chuva.geometry.attributes.position.count * f));
  this.rotuloFps();
};
L3.aliviar = function () { // mede a fluidez a cada 1 s; na automática, baixa a resolução e depois o nível assim que o FPS cai
  if (WF.Liso && WF.Liso.ocupada(this.r)) { this.tq = performance.now(); this.soma = this.nq = this.piorQ = this.trancos = 0; return; } // a placa ainda está montando a cena: não é lentidão do aparelho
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
  try { r.compile(s, this.cam); r.setScissorTest(true); r.setScissor(0, 0, 1, 1); if (r.liso) r.liso.forca = true; r.render(s, this.cam); } catch (e) { /* segue: compila na hora, como antes */ }
  finally { if (r.liso) r.liso.forca = false; r.setScissor(v); r.setScissorTest(sc); for (const o of escondidos) o.visible = false; }
};
const desenhar0 = L3.desenhar;
L3.desenhar = function (co, dt) { this.climaVivo(co, dt); this.solVivo(); const q = this.nQuadro = (this.nQuadro || 0) + 1; if (q > 2 && this.nivel && WF.Liso && WF.Liso.esperando(this.r) && WF.Corpo3D && WF.Corpo3D.alisar && this.bonecos) for (const b of this.bonecos.values()) { const g = b.dec && b.dec.mod === 'realista' && b.malhaCorpo && (b.grossa || b.malhaCorpo.geometry); if (g && !g.userData.lisa) { WF.Corpo3D.alisar(g); break; } } /* enquanto espera a placa, já deixa prontas as malhas lisas (uma por quadro): antes nasciam no meio do jogo */
  if (q === 2 && !this.aquecido) this.aquecerShaders(); else if (q > 2 && (this.aqN || 0) < 2 && WF.Liso && WF.Liso.esperando(this.r) && this.r.liso.cerca) { this.aqN = (this.aqN || 0) + 1; this.aquecerShaders(); } /* de novo, ainda antes de aparecer: descobre e depois manda para a placa o que está escondido */ return desenhar0.call(this, co, dt); };
if (WF.Leitor3D.GANCHOS) WF.Leitor3D.GANCHOS.push(function () { this.sombrasPe(); }); // no 2º quadro os jogadores já estão em campo
const fechar0 = L3.fechar;
L3.fechar = function () { if (this.elFps) this.elFps.remove(); return fechar0.call(this); };
})(window);
