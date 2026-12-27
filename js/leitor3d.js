/* LEITOR 3D (opcional): lê a mesma coreografia do 2D. Apagar este arquivo não afeta o resto do jogo. */
(function (raiz) {
'use strict';
const T = raiz.THREE, V = raiz.WFM.Visual, GK = raiz.WFM.Goleiro; if (!T) return;
const RAIO = .155; // a bola tem 22 cm de diâmetro; os jogadores são desenhados um pouco maiores que o real, e ela acompanha
const CAMERAS = { tv: 'Transmissão', gol: 'Atrás do gol', aerea: 'Aérea', perto: 'Perto da bola' };
CAMERAS.controle = 'Jogo'; // câmera mais próxima, usada quando a pessoa controla os jogadores
const HORAS = ['meio-dia', 'tarde', 'fim de tarde']; // jogo de dia: a luz muda com o horário (sorteado pela semente da partida)
const VISTA = { gol: 1, perto: 1, penalti: 1, livre: 1 }; // câmeras que enxergam o lado de cá do estádio por inteiro
function anel(o) { // contorno do estádio a uma distância "o" da borda: retas com cantos redondos
  const v = []; [[52, 34], [-52, 34], [-52, -34], [52, -34]].forEach(([x, z], q) => { for (let i = 0; i <= 8; i++) { const a = (q + i / 8) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); v.push([x + (10 + o) * c, z + (10 + o) * s, c, s, q]); } }); return v;
}
class Particulas { // fumaça, poeira, respingo e faísca: uma malha só, com cor, tamanho e transparência por ponto
  constructor(L, n, aditivo) {
    this.L = L; this.n = n; this.i = 0; this.v = Array.from({ length: n }, () => ({ vida: 0 })); const g = this.g = L.guardar(new T.BufferGeometry()), F = k => new Float32Array(n * k);
    this.pos = F(3); this.cor = F(3); this.al = F(1); this.tam = F(1); g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('cor', new T.BufferAttribute(this.cor, 3)); g.setAttribute('alfa', new T.BufferAttribute(this.al, 1)); g.setAttribute('tam', new T.BufferAttribute(this.tam, 1));
    const tex = L.textura(64, 64, (q, w) => { const r = q.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, w, w); });
    this.m = L.guardar(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: aditivo ? T.AdditiveBlending : T.NormalBlending, uniforms: { mapa: { value: tex }, uA: { value: 600 } },
      vertexShader: 'attribute vec3 cor; attribute float alfa, tam; uniform float uA; varying vec3 vC; varying float vA; void main() { vC = cor; vA = alfa; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = alfa > 0. ? min(170., tam * uA / max(.5, -mv.z)) : 0.; }',
      fragmentShader: 'uniform sampler2D mapa; varying vec3 vC; varying float vA; void main() { float a = texture2D(mapa, gl_PointCoord).a * vA; if (a < .004) discard; gl_FragColor = vec4(vC, a); }' }));
    this.p = new T.Points(g, this.m); this.p.frustumCulled = false; this.p.renderOrder = 3; L.s.add(this.p); this.c = new T.Color(); this.vivas = 0;
  }
  solta(x, y, z, vx, vy, vz, vida, tam, cor, alfa, cresce, ac) { // cresce: quanto o tamanho aumenta até sumir; ac: aceleração vertical
    const k = this.i, p = this.v[k]; this.i = (k + 1) % this.n; Object.assign(p, { x, y, z, vx, vy, vz, t: 0, vida, tam, alfa, cresce: cresce || 0, ac: ac || 0 }); const h = this.c.set(cor).getHex(); this.cor.set([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], k * 3); this.vivas++;
  }
  anda(dt, cam, alt) {
    if (!this.vivas) return; let n = 0; for (let k = 0; k < this.n; k++) { const p = this.v[k]; if (!(p.vida > 0)) continue; p.t += dt; const q = p.t / p.vida; if (q >= 1) { p.vida = 0; this.al[k] = 0; continue; } n++;
      p.vy += p.ac * dt; p.x += p.vx * dt; p.y = Math.max(.02, p.y + p.vy * dt); p.z += p.vz * dt; const am = 1 - Math.min(1, dt * .7); p.vx *= am; p.vz *= am; this.pos[k * 3] = p.x; this.pos[k * 3 + 1] = p.y; this.pos[k * 3 + 2] = p.z;
      this.al[k] = p.alfa * Math.min(1, q * 8) * (1 - q) * (1 - q * .3); this.tam[k] = p.tam * (1 + p.cresce * q); }
    this.vivas = n; const g = this.g.attributes; g.position.needsUpdate = g.cor.needsUpdate = g.alfa.needsUpdate = g.tam.needsUpdate = true; this.m.uniforms.uA.value = alt / (2 * Math.tan(cam.fov * Math.PI / 360));
  }
}
class Leitor3D {
  constructor(caixa, cfg, op) {
    this.caixa = caixa; this.cfg = cfg; this.op = op || {}; this.visita = cfg.visita === undefined ? 1 : Math.max(0, Math.min(1, cfg.visita)); this.kit = V.uniformes(cfg, this.op.daltonico); this.camera = this.op.camera || 'tv'; this.bonecos = new Map(); this.lixo = [];
    const r = this.r = new T.WebGLRenderer({ antialias: !(raiz.WFM.Graficos && raiz.WFM.Graficos.inicial() === 0), powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(1.75, devicePixelRatio || 1)); r.debug.checkShaderErrors = false; /* conferir o log de cada shader segura o jogo esperando a placa de vídeo */ r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.domElement.className = 'tela-campo'; caixa.appendChild(r.domElement);
    const noite = cfg.clima === 'noite', neve = cfg.clima === 'neve', chuva = cfg.clima === 'chuva' || neve, s = this.s = new T.Scene(), dia = !noite && !chuva && cfg.clima !== 'nublado', hora = this.hora = dia ? HORAS[(cfg.seed >>> 0) % 3] : noite ? 'noite' : 'dia', ceu = hora === 'fim de tarde' ? 0xe6b48c : noite ? 0x0a1426 : neve ? 0xb4c0ca : chuva ? 0x6f7d88 : cfg.clima === 'nublado' ? 0x9db0bd : cfg.clima === 'calor' ? 0x9fcbe8 : 0x86bfe6;
    s.background = new T.Color(ceu); s.fog = new T.Fog(ceu, chuva && !neve ? 95 : 130, chuva && !neve ? 260 : 320); this.noite = noite; this.molhado = chuva && !neve; this.holofotes = [];
    this.cam = new T.PerspectiveCamera(34, 1, .5, 600); this.foco = new T.Vector3(); this.cam.position.set(0, 36, 74);
    s.add(this.hemi = new T.HemisphereLight(noite ? 0xc9d8ff : 0xffffff, 0x35523c, noite ? .95 : 1.9)); this.hemi0 = this.hemi.intensity;
    const l = new T.DirectionalLight(noite ? 0xeef4ff : 0xfff3dc, noite ? 2.3 : chuva ? 1.2 : 2.5); l.position.set(-35, 70, 40); if (hora === 'tarde') { l.position.set(-58, 50, 34); l.color.set(0xffecd0); } else if (hora === 'fim de tarde') { l.position.set(-70, 36, 30); l.color.set(0xffc283); l.intensity = 2.35; this.hemi.color.set(0xffe0c2); this.hemi.intensity = this.hemi0 = 1.55; } this.sol = l; l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
    Object.assign(l.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 10, far: 170 }); l.shadow.bias = -.0006; s.add(l);
    if (noite) for (const [x, z] of [[38, 34], [38, -34], [-38, -34]]) { const q = new T.DirectionalLight(0xe3ecff, .62); q.position.set(x, 62, z); s.add(q); } // os outros refletores: à noite o jogador fica claro de todos os lados
    this.ceuDomo(ceu, noite, chuva || cfg.clima === 'nublado'); if (hora === 'fim de tarde') this.discoSol(l.position);
    this.estadio(); this.formas(); this.bandeiroes(); this.mascote(); this.imprensa(); this.beiraCampo(); this.halos();
    if (noite) { const fora = new Set([this.mGrama, this.mPessoa, this.mCorpo]); this.s.traverse(o => { const m = o.material; if (!m || fora.has(m) || m.userData.pessoa || !(m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return; fora.add(m); m.color.multiplyScalar(.3); }); } // à noite só o gramado fica claro: arquibancada e torcida na penumbra
    this.bola = new T.Mesh(this.guardar(new T.SphereGeometry(RAIO, 18, 14)), this.material(0xffffff, { map: this.texBola() })); this.bola.castShadow = true; s.add(this.bola);
    { const N = 14, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 3), 3)); this.rastro = new T.Line(this.guardar(g), new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending })); this.rastro.frustumCulled = false; this.rastro.visible = false; this.rastroP = []; s.add(this.rastro); } // rastro da bola nos chutes fortes
    if (this.molhado) { // chuva em riscos inclinados, que aparecem contra o estádio, e respingos no gramado
      const N = 2600, p = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 140, y = Math.random() * 40, z = (Math.random() - .5) * 105; p.set([x, y, z, x + .1, y + .75, z + .05], i * 6); }
      const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); this.chuva = new T.LineSegments(g, this.guardar(new T.LineBasicMaterial({ color: 0xd4e2ee, transparent: true, opacity: .42, depthWrite: false }))); this.chuva.frustumCulled = false; s.add(this.chuva);
      const q = this.guardar(new T.BufferGeometry()); q.setAttribute('position', new T.BufferAttribute(new Float32Array(420 * 3), 3)); this.respingo = new T.Points(q, this.guardar(new T.PointsMaterial({ color: 0xe8f2fa, size: .16, transparent: true, opacity: .55, depthWrite: false }))); this.respingo.frustumCulled = false; s.add(this.respingo);
    } else if (chuva) { const p = new Float32Array(1500 * 3); for (let i = 0; i < p.length; i += 3) { p[i] = (Math.random() - .5) * 130; p[i + 1] = Math.random() * 40; p[i + 2] = (Math.random() - .5) * 100; } const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); this.chuva = new T.Points(g, this.guardar(new T.PointsMaterial({ color: neve ? 0xffffff : 0xcfe0ee, size: neve ? .2 : .16, transparent: true, opacity: neve ? .9 : .6 }))); s.add(this.chuva); }
    this.obs = new ResizeObserver(() => this.medir()); this.obs.observe(caixa); this.medir();
    if (this.melhorar) this.melhorar(); // céu, grama, clima e qualidade (graficos3d.js)
    if (raiz.WFM.TelaCheia) { raiz.WFM.TelaCheia.jogo(true); this.deitou = true; } // no celular, cena de jogo em paisagem (tela-cheia.js)
  }
  guardar(x) { this.lixo.push(x); return x; }
  material(c, o) { return this.guardar(new T.MeshLambertMaterial(Object.assign({ color: c }, o))); }
  textura(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = this.guardar(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
  texGrama() { // folhinhas de grama em tons de cinza, repetidas pelo campo: dá textura de perto sem pesar
    const t = this.textura(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 6500; i++) { const x = r() * w, y = r() * h, c = 40 + r() * 175 | 0, l = 2 + r() * 5; g.strokeStyle = `rgb(${c},${c},${c})`; g.lineWidth = .8 + r() * .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 1.6, y - l); g.stroke(); } });
    t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  ceuDomo(cor, noite, fechado) { // céu em degradê (e estrelas à noite), visto pelas câmeras baixas
    const R = 460, g = this.guardar(new T.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI * .55)), hor = new T.Color(cor), topo = noite ? new T.Color(0x01040b) : fechado ? hor.clone().multiplyScalar(.82) : new T.Color(0x2f78c4), k = new T.Color(), p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { k.copy(hor).lerp(topo, Math.pow(Math.max(0, p.getY(i) / R), .55)); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const d = new T.Mesh(g, this.guardar(new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }))); d.renderOrder = -2; this.s.add(d);
    if (!noite) return; const N = 700, q = new Float32Array(N * 3); let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { const a = r() * 6.283, e = .12 + r() * 1.3; q.set([Math.cos(a) * Math.cos(e) * 440, Math.sin(e) * 440, Math.sin(a) * Math.cos(e) * 440], i * 3); }
    const sg = this.guardar(new T.BufferGeometry()); sg.setAttribute('position', new T.BufferAttribute(q, 3)); const st = new T.Points(sg, this.guardar(new T.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .8, depthWrite: false }))); st.renderOrder = -1; this.s.add(st);
  }
  halos() { // à noite, o brilho dos refletores
    if (!this.noite || !this.holofotes.length) return; const tex = this.textura(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.16, 'rgba(255,248,225,.75)'); r.addColorStop(.45, 'rgba(255,236,190,.16)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const m = this.guardar(new T.SpriteMaterial({ map: tex, color: 0xfff4da, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    for (const [x, y, z, s] of this.holofotes) { const p = new T.Sprite(m); p.position.set(x, y + .3, z); p.scale.setScalar(s * 1.5); this.s.add(p); }
  }
  beiraCampo() { // fotógrafos atrás das linhas de fundo, garrafas d'água perto dos gols e o monitor do VAR
    const { cil, bola, caixa } = this.G, M = (lista, x, z, ry, e) => { const o = new T.Mesh(this.juntar(lista), this.mCorpo); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(e || 1.3); o.castShadow = true; this.s.add(o); };
    const colete = ['#c6e23a', '#f28c1a', '#3aa0e6'], pele = ['#e2b48f', '#c58a62', '#8a5635', '#5c3823'];
    for (const l of [-1, 1]) for (const [i, z] of [-21, -15.5, -10, 10.5, 16, 22.5].entries()) {
      const f = [[caixa(.5, .42, .38), '#2c3440', 0, .22], [caixa(.34, .58, .42), colete[(i + (l > 0 ? 1 : 0)) % 3], -.06, .72, 0, -.22], [bola(.13, 1, 1.1, 1), pele[(i * 3 + (l > 0 ? 2 : 0)) % 4], .06, 1.15], [bola(.137, 1, .62, 1.02), '#1c2126', .04, 1.23], [caixa(.18, .16, .15), '#14181d', .25, 1.1], [cil(.065, .08, .5, 10), '#262c33', .55, 1.1, 0, Math.PI / 2], [cil(.022, .022, 1.08, 6), '#20262c', .48, .54]];
      M(f, l * (55.6 + (i % 2) * .5), z, l > 0 ? Math.PI : 0);
    }
    for (const l of [-1, 1]) for (const s of [-1, 1]) { const v = []; for (let k = 0; k < 3; k++) v.push([cil(.045, .045, .26, 8), k === 1 ? '#f2f6f8' : '#3aa0e6', k * .11, .13, (k % 2) * .08], [cil(.022, .022, .05, 6), '#14181d', k * .11, .285, (k % 2) * .08]); M(v, l * 53.2, s * 4.4, 0); }
    if (!this.cfg.tv) return; // jogo sem TV não tem VAR na beira do campo
    M([[caixa(.5, .1, .5), '#20262c', 0, .05], [cil(.035, .035, 1.25, 6), '#3a444e', 0, .68], [caixa(1.05, .66, .1), '#0d1218', 0, 1.55]], -3.4, 37.3, 0, 1.25);
    const tela = new T.Mesh(this.guardar(new T.PlaneGeometry(.92, .54)), this.guardar(new T.MeshBasicMaterial({ map: this.textura(256, 150, (g, w, h) => { g.fillStyle = '#0a2a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 74px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VAR', w / 2, h / 2 + 4); g.fillStyle = '#f2b705'; g.fillRect(0, h - 14, w, 14); }) })));
    tela.position.set(-3.4, 1.55 * 1.25, 37.3 - .07 * 1.25); tela.rotation.y = Math.PI; tela.scale.setScalar(1.25); this.s.add(tela);
  }
  rede(x, l) { // rede em malha (teto, fundo inclinado e laterais); os pontos presos nas traves, no travessão e no chão não se mexem
    const Z = 3.66, S2 = Math.hypot(1, 2.44), ss = [0, 1 / 3, 2 / 3, 1], NZ = 20, NV = 5, P = [], N = [], W = [], I = []; for (let k = 1; k <= 9; k++) ss.push(1 + S2 * k / 9); const NS = ss.length;
    const perfil = s => { if (s <= 1) return [x + l * s, 2.44, 0, 1]; const k = (s - 1) / S2; return [x + l * (1 + k), 2.44 * (1 - k), l * 2.44 / S2, 1 / S2]; }; // ponto do perfil e a normal para fora do gol
    const pt = (p, n, w) => { P.push(...p); N.push(...n); W.push(w); return W.length - 1; }, g0 = ss.map((s, i) => { const [px, py, nx, ny] = perfil(s), fs = Math.sin(Math.PI * i / (NS - 1)); return Array.from({ length: NZ + 1 }, (_, j) => pt([px, py, -Z + 2 * Z * j / NZ], [nx, ny, 0], fs * Math.sin(Math.PI * j / NZ))); });
    const UV = [], pano = (a, b, c, d) => I.push(a, b, c, b, d, c); for (let i = 0; i < NS; i++) for (let j = 0; j <= NZ; j++) { const k = g0[i][j]; UV[k * 2] = j / NZ * 2 * Z / .5; UV[k * 2 + 1] = (ss[i]) / .5; if (i < NS - 1 && j < NZ) pano(k, g0[i][j + 1], g0[i + 1][j], g0[i + 1][j + 1]); }
    for (const sz of [-1, 1]) { const g = ss.map((s, i) => { const [px, py] = perfil(s), fu = Math.min(1, Math.abs(px - x) / .7); return Array.from({ length: NV + 1 }, (_, m) => m === NV ? g0[i][sz < 0 ? 0 : NZ] : pt([px, py * m / NV, sz * Z], [0, 0, sz], fu * Math.sin(Math.PI * m / NV))); });
      for (let i = 0; i < NS; i++) for (let m = 0; m <= NV; m++) { if (m < NV) { const k = g[i][m]; UV[k * 2] = (P[k * 3] - x) * l / .5; UV[k * 2 + 1] = P[k * 3 + 1] / .5; } }
      /* a última coluna da lateral é a borda do pano de cima: a textura continua a partir dela, então repete os pontos com o desenho da lateral */
      for (let i = 0; i < NS - 1; i++) for (let m = 0; m < NV; m++) { const b = [g[i][m], g[i][m + 1], g[i + 1][m], g[i + 1][m + 1]].map((k, e) => { if (m + (e & 1) < NV) return k; const o = k * 3, n = pt([P[o], P[o + 1], P[o + 2]], [N[o], N[o + 1], N[o + 2]], W[k]); UV[n * 2] = (P[o] - x) * l / .5; UV[n * 2 + 1] = P[o + 1] / .5; return n; }); pano(...b); } }
    const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(UV), 2)); g.setIndex(I);
    const rd = new T.Mesh(g, this.mRede = this.mRede || this.matRede()); rd.frustumCulled = false; rd.renderOrder = 2; this.s.add(rd);
    (this.redes = this.redes || []).push({ g, base: Float32Array.from(P), n: Float32Array.from(N), w: Float32Array.from(W), l, imp: null, mexeu: false });
  }
  matRede() { // fios trançados: malha de 12,5 cm desenhada numa textura que se repete (de longe vira um véu branco, como na TV)
    const t = this.textura(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) { const p = i * 32 + 16; g.fillStyle = 'rgba(30,40,50,.35)'; g.fillRect(p + 1.2, 0, 1, w); g.fillRect(0, p + 1.2, w, 1); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(p - 1.2, 0, 2.4, w); g.fillRect(0, p - 1.2, w, 2.4); } for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(i * 32 + 16, k * 32 + 16, 2.6, 0, 7); g.fill(); } });
    t.wrapS = t.wrapT = T.RepeatWrapping; return this.guardar(new T.MeshBasicMaterial({ map: t, color: this.noite ? 0xd5deea : 0xf4f6f4, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }));
  }
  balancarRede(bx, by, bz, dx, dz, dt) { // a bola estufa a rede onde bate; a rede ondula uns segundos e volta ao lugar (no replay também)
    if (!this.redes) return; const cy = by + RAIO, l = bx > 0 ? 1 : -1, u = Math.abs(bx) - 52.5, R = this.redes[l > 0 ? 1 : 0], v = dt > 0 ? Math.hypot(dx, dz) / dt : 0, dentro = u > .05 && u < 3.4 && Math.abs(bz) < 3.95 && cy < 2.9;
    if (dentro && !this.naRede && v > .8 && v < 70 && Math.abs(dx) > 1e-4) { // entrou: acha onde vai bater no fundo, na altura da bola
      const ub = Math.max(1, Math.min(2, (4.88 - Math.min(2.4, cy)) / 2.44)), xc = l * (52.5 + ub), zc = Math.max(-3.4, Math.min(3.4, bz + dz / dx * (xc - bx)));
      R.imp = { x: xc, y: Math.min(2.3, Math.max(.2, cy)), z: zc, a: Math.min(.55, .2 + v * .016), t: -Math.min(.6, Math.abs(xc - bx) / Math.max(1, Math.abs(dx) / dt)) };
    }
    this.naRede = dentro; let pen = 0; // bola encostada (ou passando) do pano: a rede cede no ponto da bola
    if (dentro) { const sl = (2.44 * Math.min(u, 3) + cy - 4.88) / Math.hypot(1, 2.44), tp = u < 1 ? cy - 2.44 : -9, sd = Math.abs(bz) - 3.66; pen = Math.min(.7, Math.max(sl, tp, sd) + RAIO); }
    for (const Q of this.redes) {
      const J = Q.imp, push = Q === R && pen > 0 ? pen : 0; if (J) { J.t += dt; if (J.t > 4.5) Q.imp = null; }
      if (!Q.imp && !push) { if (Q.mexeu) { Q.g.attributes.position.array.set(Q.base); Q.g.attributes.position.needsUpdate = true; Q.mexeu = false; } continue; }
      const p = Q.g.attributes.position.array, b = Q.base, n = Q.n, w = Q.w, tt = Q.imp && J.t > 0 ? J.t : 0, amp = tt ? J.a * Math.exp(-tt * 1.15) : 0, est = tt ? J.a * 1.3 * Math.exp(-tt * 3.2) : 0;
      for (let i = 0, k = 0; k < w.length; i += 3, k++) { if (!w[k]) continue; let d = 0;
        if (amp) { const ex = b[i] - J.x, ey = b[i + 1] - J.y, ez = b[i + 2] - J.z, r2 = ex * ex + ey * ey + ez * ez, r = Math.sqrt(r2); d += est * Math.exp(-r2 * 1.1) + amp * Math.exp(-r * .7) * Math.cos(tt * 10 - r * 2.4) * .55; } // o soco no ponto e a onda que corre pela malha
        if (push) { const ex = b[i] - bx, ey = b[i + 1] - cy, ez = b[i + 2] - bz; d += push * Math.exp(-(ex * ex + ey * ey + ez * ez) * 2); }
        d *= w[k]; p[i] = b[i] + n[i] * d; p[i + 1] = b[i + 1] + n[i + 1] * d; p[i + 2] = b[i + 2] + n[i + 2] * d; }
      Q.g.attributes.position.needsUpdate = true; Q.mexeu = true; }
  }
  pouso(B) { // lançamento e cruzamento: um anel mostra onde a bola vai cair
    let t = 0, x = 0, y = 0; if (B.vz !== undefined && B.vx !== undefined && !this.donoBola && B.z > .2 && Math.hypot(B.vx, B.vy) > 3) { t = (B.vz + Math.sqrt(Math.max(0, B.vz * B.vz + 2 * 14.5 * B.z))) / 14.5; x = B.x + B.vx * t; y = B.y + B.vy * t; if (t < .3 || x < 0 || x > 105 || y < 0 || y > 68) t = 0; }
    if (!t) { if (this.anelPouso) this.anelPouso.visible = false; return; }
    if (!this.anelPouso) { const g = this.anelPouso = new T.Group(), m = this.guardar(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthWrite: false })); const a = new T.Mesh(this.guardar(new T.RingGeometry(.5, .66, 36)), m), c = new T.Mesh(this.guardar(new T.CircleGeometry(.14, 16)), m); a.rotation.x = c.rotation.x = -Math.PI / 2; g.add(a, c); g.renderOrder = 4; this.s.add(g); this.mPouso = m; }
    const g = this.anelPouso; g.visible = true; g.position.set(x - 52.5, .05, y - 34); g.children[0].scale.setScalar(1 + Math.min(2.2, t * 1.1)); this.mPouso.opacity = .55 + .35 * Math.abs(Math.sin(this.t * 7));
  }
  texBola() { return this.textura(128, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((i * 43) % w, 8 + (i * 29) % (h - 12), 6, 0, 7); g.fill(); } }); }
  medir() { const b = this.caixa.getBoundingClientRect(); if (!b.width || !b.height) return; this.r.setSize(b.width, b.height, false); this.cam.aspect = b.width / b.height; this.cam.updateProjectionMatrix(); }
  estadio() {
    const s = this.s, m = 8, e = 16, caixa = (w, h, d, mat, x, y, z) => { const o = new T.Mesh(this.guardar(new T.BoxGeometry(w, h, d)), mat); o.position.set(x, y, z); s.add(o); return o; };
    const mapa = this.textura((105 + 2 * m) * e, (68 + 2 * m) * e, g => { const semFaixa = this.gramaFoto && raiz.WFM.TEXTURAS && !['terra', 'neve'].includes(this.cfg.clima); if (semFaixa) g.fillRect = function (x, y, w, h) { if (w !== 7.5 * e) CanvasRenderingContext2D.prototype.fillRect.call(this, x, y, w, h); }; V.campo(g, e, m, this.cfg.clima); if (semFaixa) delete g.fillRect; }), mg = this.guardar(this.molhado ? new T.MeshPhongMaterial({ color: 0xffffff, map: mapa, shininess: 42, specular: 0x34463c }) : new T.MeshLambertMaterial({ color: 0xffffff, map: mapa }));
    if (this.cfg.clima !== 'terra') { const det = this.texGrama(); mg.onBeforeCompile = sh => { sh.uniforms.tDet = { value: det }; sh.fragmentShader = 'uniform sampler2D tDet;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { vec2 q = vMapUv * vec2(76.0, 53.0); float d = texture2D(tDet, q).r * .66 + texture2D(tDet, q * .19 + .37).r * .34; diffuseColor.rgb *= .6 + d * .8; }'); }; } // folhas de grama de perto, sem mudar o desenho do campo
    this.mGrama = mg; const grama = new T.Mesh(this.guardar(new T.PlaneGeometry(105 + 2 * m, 68 + 2 * m)), mg); grama.rotation.x = -Math.PI / 2; grama.receiveShadow = true; s.add(grama);
    const chao = new T.Mesh(this.guardar(new T.PlaneGeometry(600, 600)), this.material(0x2b3a3a)); chao.rotation.x = -Math.PI / 2; chao.position.y = -.1; s.add(chao);
    // gols e redes
    const branco = this.material(0xffffff), ry = (x, y, z, h, rot) => { const c = new T.Mesh(this.guardar(new T.CylinderGeometry(.07, .07, h, 10)), branco); c.position.set(x, y, z); if (rot) c.rotation.x = Math.PI / 2; c.castShadow = true; s.add(c); };
    for (const l of [-1, 1]) {
      const x = 52.5 * l; ry(x, 1.22, -3.66, 2.44); ry(x, 1.22, 3.66, 2.44); ry(x, 2.44, 0, 7.4, true);
      this.rede(x, l); // a rede balança quando a bola bate (ver balancarRede)
    }
    // placas
    const tv = this.cfg.tv, txt = V.placas(this.cfg).slice(0, 4), _tv = tv && tv.canais && tv.canais[0] ? txt.splice(2, 1, (raiz.WFM.Transmissao ? raiz.WFM.Transmissao.escolher(this.cfg).nome : tv.canais[0]).toUpperCase() + ' AO VIVO') : 0, PL = raiz.WFM.Placas3D, placa = this.material(0xffffff, { map: PL ? this.textura(4096, 64, (g, w, h) => PL.pintar(g, w, h, this.cfg)) : this.textura(2048, 48, (g, w, h) => { g.fillStyle = '#0b1c2a'; g.fillRect(0, 0, w, h); g.font = '700 30px Arial'; g.textBaseline = 'middle'; txt.forEach((t, i) => { g.fillStyle = i % 2 ? '#f2b705' : '#fff'; g.fillText(t, 30 + i * 512, h / 2, 470); }); }) });
    this.led = placa.map; this.led.wrapS = T.RepeatWrapping; placa.emissive = new T.Color(0x555555); placa.emissiveMap = placa.map; const preto = this.material(0x0b1c2a);
    const led = (w, x, z, rot) => { const gp = this.guardar(new T.PlaneGeometry(w, 1)), p = new T.Mesh(gp, placa); if (PL) { const uv = gp.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / PL.VOLTA); } /* o anúncio fica na proporção certa em qualquer lado */ p.position.set(x, .55, z); p.rotation.y = rot; s.add(p); };
    caixa(106, 1, .2, preto, 0, .5, -39.5); led(106, 0, -39.38, 0); for (const l of [-1, 1]) { caixa(50, 1, .2, preto, 28 * l, .5, 39.5); led(50, 28 * l, 39.38, Math.PI); /* abertura do túnel */ caixa(.2, 1, 70, preto, 58.5 * l, .5, 0); led(70, 58.38 * l, 0, -l * Math.PI / 2); }
    { const gb = this.guardar(new T.PlaneGeometry(.5, .34, 8, 1)), mb = this.material(new T.Color(this.kit.CASA.camisa), { side: T.DoubleSide }), v = this.cfg.clima === 'vento' ? 1.8 : 1; gb.translate(.25, 0, 0); mb.onBeforeCompile = q => { q.uniforms.uT = this.u.uT; q.vertexShader = 'uniform float uT;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += sin(position.x * 9. - uT * ' + (7 * v).toFixed(1) + ') * ' + (.16 * v).toFixed(2) + ' * position.x; transformed.y -= (1. - ' + Math.min(1, .55 * v).toFixed(2) + ') * position.x * .35;'); }; // a ponta do pano balança e cai um pouco quando o vento é fraco
      for (const x of [-52.5, 52.5]) for (const z of [-34, 34]) { caixa(.07, 1.5, .07, this.material(0xf2f2f2), x, .75, z); const f = new T.Mesh(gb, mb); f.position.set(x, 1.33, z); f.rotation.y = .55; f.castShadow = true; s.add(f); } }
    for (const l of [-1, 1]) { { const mb = this.material(new T.Color(this.kit[l < 0 ? 'CASA' : 'FORA'].camisa)); caixa(11, .16, .72, mb, 13 * l, .46, 38.25); caixa(11, .62, .1, mb, 13 * l, .8, 38.62); } caixa(11.4, 2, .12, this.material(0x9fb6c4, { transparent: true, opacity: .55 }), 13 * l, 1.1, 38.7); caixa(11.4, .1, 1.7, this.material(0xdfe7ec), 13 * l, 2.1, 38); }
    this.arquibancada(caixa);
  }
  faixas(lista) { // lista de [anelA, yA, anelB, yB, cor]: cria uma malha só, com cor por trecho
    const P = [], C = [], c = new T.Color(); for (const [a, ya, b, yb, cor, lado] of lista) for (let i = 0; i < a.length; i++) {
      const k = (i + 1) % a.length, perto = a[i][4] < 2 && a[k][4] < 2; if (lado !== undefined && lado !== perto) continue; const A = a[i], D = a[k], E = b[i], F = b[k];
      P.push(A[0], ya, A[1], D[0], ya, D[1], E[0], yb, E[1], D[0], ya, D[1], F[0], yb, F[1], E[0], yb, E[1]); c.set(cor); for (let n = 0; n < 6; n++) C.push(c.r, c.g, c.b);
    }
    const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, this.material(0xffffff, { vertexColors: true, side: T.DoubleSide })); this.s.add(m); return m;
  }
  arquibancada(caixa) { // estádio fechado, com cantos; o tamanho acompanha a capacidade do clube
    const cap = this.cfg.casa.time.capacidade || 42000, baixo = cap < 8000 ? 8 : cap < 20000 ? 12 : 14, alto = cap < 20000 ? 0 : cap < 38000 ? 8 : 12, cas = new T.Color(raiz.WFM.Uniforme ? raiz.WFM.Uniforme.cadeiras(this.cfg.casa.time, this.kit.CASA.camisa) : this.kit.CASA.camisa), conc = '#56636f', cadeira = cas.clone().lerp(new T.Color(0x1b2631), .62), outra = new T.Color(this.kit.CASA.detalhe).lerp(new T.Color(0x3a4754), .45);
    const L = [], pub = this.cfg.publico === undefined ? .6 : this.cfg.publico, base = [], longe = [], perto = []; let y = 1.45, o = 0, n = 0;
    const gente = (of, yy, esp, alta) => { const a = anel(of + .62); for (let i = 0, s = 0; i < a.length; i++) { const A = a[i], B = a[(i + 1) % a.length], d = Math.hypot(B[0] - A[0], B[1] - A[1]); for (; s < d; s += esp) { n++; const k = s / d, x = A[0] + (B[0] - A[0]) * k, z = A[1] + (B[1] - A[1]) * k, nx = A[2] + (B[2] - A[2]) * k, nz = A[3] + (B[3] - A[3]) * k, esc = Math.abs(nx) > Math.abs(nz) ? z : x; if (((esc % 15) + 15) % 15 < 1.2 || n * 7919 % 1000 / 1000 >= Math.max(.18, pub)) continue; if (this.vaoVisita(x, z) || this.vagaBateria && this.vagaBateria(x, z, yy)) continue; (alta ? z > 30 ? perto : longe : base).push([x, yy + .35, z, Math.atan2(-nx, -nz)]); } s -= d; } }; this.filas = baixo; // cadeiras vazias entre as torcidas e o lugar da bateria
    L.push([anel(0), 0, anel(0), y, conc]);
    for (let i = 0; i < baixo; i++) { if (i) L.push([anel(o), y - .95, anel(o), y, i % 7 === 6 ? outra : cadeira]); L.push([anel(o), y, anel(o + 1.25), y, conc]); gente(o, y, .92); o += 1.25; if (i < baixo - 1) y += .95; }
    const fundo = []; let topo = y;
    if (alto) {
      const ya = y + 3.6; L.push([anel(o), y, anel(o), ya - 1.1, '#27313c']); for (const p of [false, true]) { const U = [[anel(o - 1), ya - 1.2, anel(o - 1), ya, cas, p], [anel(o - 1), ya, anel(o + 1.25), ya, conc, p]]; let yy = ya, q = o; for (let i = 0; i < alto; i++) { if (i) U.push([anel(q), yy - 1.15, anel(q), yy, i % 6 === 5 ? outra : cadeira, p]); U.push([anel(q), yy, anel(q + 1.25), yy, conc, p]); if (!p) gente(q, yy, 1.2, true); q += 1.25; topo = yy; yy += 1.15; }
        U.push([anel(q), topo, anel(q), topo + 6, '#3a4652', p], [anel(q), topo, anel(q), 0, '#3a4652', p], [anel(o + 2), topo + 6.5, anel(q + 1.5), topo + 8.2, '#e6ecef', p], [anel(o + 2), topo + 5.9, anel(o + 2), topo + 6.5, cas, p]); const m = this.faixas(U); if (p) fundo.push(m); if (p) o = q; }
      const luz = this.guardar(new T.MeshBasicMaterial({ color: 0xfffbe8 })); for (const p of anel(o - alto * 1.25 + 2)) if (p[4] > 1) { const m = caixa(5, .5, .5, luz, p[0], topo + 5.6, p[1]); m.rotation.y = Math.atan2(p[2], p[3]); this.holofotes.push([p[0], topo + 5.6, p[1], 7]); }
    } else { L.push([anel(o), y, anel(o), y + 1.4, cas], [anel(o), y, anel(o), 0, '#3a4652']); const aco = this.material(0x8795a3), luz = this.guardar(new T.MeshBasicMaterial({ color: 0xfffbe8 })); for (const x of [-1, 1]) for (const z of [-1, 1]) { const px = x * (60 + o * .8), pz = z * (42 + o * .8); caixa(1, 34, 1, aco, px, 17, pz); caixa(9, 4, .6, luz, px, 35, pz - z * .5).rotation.y = x * z * .6; this.holofotes.push([px, 35, pz - z * .2, 16]); } }
    this.faixas(L);
    // telões nos cantos do fundo, com o placar da partida
    this.pTelao = document.createElement('canvas'); this.pTelao.width = 512; this.pTelao.height = 256; this.tTelao = this.guardar(new T.CanvasTexture(this.pTelao)); this.tTelao.colorSpace = T.SRGBColorSpace; const mt = this.guardar(new T.MeshBasicMaterial({ map: this.tTelao }));
    for (const x of [-1, 1]) { const r = 10 + (alto ? baixo * 1.25 + 3 : o + 2), px = x * (52 + r * .72), pz = -34 - r * .72, yT = alto ? y + 9 : y + 6.5, g = new T.Group(); g.add(new T.Mesh(this.guardar(new T.BoxGeometry(17, 9, .8)), this.material(0x0b141d))); const f = new T.Mesh(this.guardar(new T.PlaneGeometry(16, 8)), mt); f.position.z = .45; g.add(f); g.position.set(px, yT, pz); g.lookAt(0, 4, 4); this.s.add(g); }
    const livre = p => !(p[2] < -38 && Math.abs(p[0]) > 54 && p[1] > y + 2); const mist = v => v.map((p, i) => [i * 7919 % 10007, p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    this.povoar(mist(base), mist(longe.filter(livre)), mist(perto)); this.soPerto = fundo.concat(this.torcidaPerto); this.bandeiras();
  }
  telao(co) {
    const p = co.painel || { g: '0 x 0', t: '' }, festa = co.evento.tipo === 'TITULO', gol = co.evento.tipo === 'GOL' || festa, k = p.g + p.t + gol; if (k === this.kTelao) return; this.kTelao = k; const g = this.pTelao.getContext('2d'), A = this.cfg.casa.time, B = this.cfg.fora.time;
    g.fillStyle = gol ? this.kit[co.evento.time].camisa : '#071420'; g.fillRect(0, 0, 512, 256); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (gol) { g.fillStyle = V.contraste(this.kit[co.evento.time].camisa); g.font = `800 ${festa ? 96 : 150}px Arial`; g.fillText(festa ? 'CAMPEÃO!' : 'GOL!', 256, 138, 490); }
    else { g.fillStyle = this.kit.CASA.camisa; g.fillRect(0, 0, 512, 12); g.fillStyle = this.kit.FORA.camisa; g.fillRect(256, 0, 256, 12); g.fillStyle = '#fff'; g.font = '800 64px Arial'; g.fillText(A.sigla, 96, 80, 170); g.fillText(B.sigla, 416, 80, 170); g.font = '800 92px Arial'; g.fillText(p.g, 256, 150, 250); g.fillStyle = '#f2b705'; g.font = '700 50px Arial'; g.fillText(p.t, 256, 222); }
    this.tTelao.needsUpdate = true;
  }
  povoar(base, longe, perto) { // torcida: o movimento roda na placa de vídeo, sem custo por torcedor
    this.u = { uT: { value: 0 }, uEmo: { value: new T.Vector2(.3, .3) }, uOnda: { value: 9 } }; this.torcida = []; this.multidao(base, false); if (longe.length) this.multidao(longe, true); const k = this.torcida.length; if (perto.length) this.multidao(perto, true); this.torcidaPerto = this.torcida.slice(k);
    const lug = this.lug = base.concat(longe);
    const f = this.guardar(new T.BufferGeometry()); f.setAttribute('position', new T.BufferAttribute(new Float32Array(24 * 3), 3)); this.flash = new T.Points(f, this.guardar(new T.PointsMaterial({ color: 0xffffff, size: 1.5, transparent: true, opacity: .95, depthWrite: false }))); this.flash.frustumCulled = false; this.flash.visible = false; this.s.add(this.flash);
    const NP = 900, pp = new Float32Array(NP * 3), g = this.guardar(new T.BufferGeometry()); for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - .5) * 124; pp[i * 3 + 1] = Math.random() * 26; pp[i * 3 + 2] = (Math.random() - .5) * 92; } g.setAttribute('position', new T.BufferAttribute(pp, 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(NP * 3).fill(1), 3)); this.papel = new T.Points(g, this.guardar(new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.u.uT, uA: { value: 600 } }, // tiras de papel que giram enquanto caem: a conta toda roda na placa de vídeo
      vertexShader: 'attribute vec3 color; uniform float uT, uA; varying vec3 vC; varying vec2 vG; void main() { float f = fract(position.x * 7.13 + position.z * 3.7), t = uT * (.8 + f * .5); vec3 p = position; p.y = mod(position.y - t * 3.1, 26.0); p.x += sin(t * 1.9 + f * 40.0) * .9; p.z += cos(t * 1.4 + f * 70.0) * .7; float g = t * (4.0 + f * 5.0) + f * 60.0; vG = vec2(g * .6, abs(cos(g)) * .42 + .07); vC = color * (.62 + .5 * abs(cos(g + .6))); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(.36 * uA / max(.5, -mv.z), 1.5, 26.0); }',
      fragmentShader: 'varying vec3 vC; varying vec2 vG; void main() { vec2 q = gl_PointCoord - .5; float c = cos(vG.x), s = sin(vG.x); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); if (abs(q.x) > .46 || abs(q.y) > vG.y) discard; gl_FragColor = vec4(vC, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }))); this.papel.frustumCulled = false; this.papel.visible = false; this.s.add(this.papel);
  }
  deFora(p) { // setor da torcida visitante: o canto do fundo à direita, que cresce para os dois lados com o tamanho da torcida
    if (p[4] !== undefined) return p[4]; if (this.visita <= .02) return false; const E = 2 + 26 * this.visita; return p[0] > 52 && p[2] < -34 || p[0] > 58 && p[2] < -34 + E || p[2] < -40 && p[0] > 52 - E;
  }
  vaoVisita(x, z) { if (this.visita <= .02) return false; const E = 2 + 26 * this.visita; return x > 58 && z >= -34 + E && z < -31.4 + E || z < -40 && x <= 52 - E && x > 49.4 - E; } // faixa de cadeiras vazias que isola os visitantes
  canto(k, a) { const r = 10 + 1.25 * k, th = -a * Math.PI / 2, c = Math.cos(th), s = Math.sin(th); return { x: 52 + r * c, z: -34 + r * s, y: 1.45 + .95 * k, ry: Math.atan2(-c, -s) }; } // canto dos visitantes: fileira k, a de 0 (lado do gol) a 1 (lado comprido); ry vira para o campo
  aliviar() { // se o aparelho não acompanhar, diminui a torcida e a resolução aos poucos
    const t = performance.now(), d = t - (this.tq || t); this.tq = t; if (d > 250 || document.hidden) return; this.soma = (this.soma || 0) + d; this.nq = (this.nq || 0) + 1; if (this.nq < 90) return; const m = this.soma / this.nq; this.soma = this.nq = 0; this.corte = this.corte || 0;
    if (m > 27 && this.corte < 4) { this.corte++; for (const x of this.torcida) x.count = Math.floor(x.count * .6); this.r.setPixelRatio(this.corte > 2 ? .75 : 1); this.medir(); if (this.corte > 2) this.r.shadowMap.autoUpdate = this.corte < 4; }
  }
  bandeiras() { // bandeiras e faixas das torcidas organizadas, atrás dos gols
    const vento = this.cfg.clima === 'vento' ? 1.9 : 1, U = this.u, haste = this.material(0xd8d2c0), gh = this.guardar(new T.CylinderGeometry(.05, .05, 4, 5)); gh.translate(0, 2, 0); const gp = this.guardar(new T.PlaneGeometry(3.4, 2, 10, 1)); gp.translate(1.7, 3, 0); this.flags = [];
    for (const l of ['CASA', 'FORA']) {
      const X = this.kit[l], s = l === 'CASA' ? -1 : 1, time = this.cfg[l.toLowerCase()].time, tex = this.textura(64, 40, (g, w, h) => { g.fillStyle = X.camisa; g.fillRect(0, 0, w, h); g.fillStyle = X.detalhe; g.fillRect(0, h * .36, w, h * .28); });
      const m = this.material(0xffffff, { map: tex, side: T.DoubleSide }); m.onBeforeCompile = q => { q.uniforms.uT = U.uT; q.vertexShader = 'uniform float uT;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.z += sin(position.x * 2.2 - uT * ${(7 * vento).toFixed(1)}) * ${(.28 * vento).toFixed(2)} * (position.x / 3.4);`); };
      if (s > 0 && this.visita <= .02) continue; const fil = (this.filas || 14) - 1, faixa0 = s < 0 ? null : this.canto(-1.15, .5); // visitantes: no canto isolado
      for (let i = 0; i < (s < 0 ? 9 : 6); i++) { const g = new T.Group(), k = Math.min(fil, 1 + i * 5 % 11); g.add(new T.Mesh(gh, haste), new T.Mesh(gp, m)); if (s < 0) { g.position.set(s * (62 + k * 1.25), 1.2 + k * .95, (i - 4) * 5); g.rotation.y = -s * Math.PI / 2; } else { const c = this.canto(k, .12 + i * .15); g.position.set(c.x, 1.2 + k * .95, c.z); g.rotation.y = c.ry; } this.s.add(g); this.flags.push([g, l, i]); }
      const fx = new T.Mesh(this.guardar(new T.PlaneGeometry(s < 0 ? 26 : 11, 1.5)), this.guardar(new T.MeshLambertMaterial({ side: T.DoubleSide, map: this.textura(s < 0 ? 1024 : 460, 60, (g, w, h) => { g.fillStyle = X.camisa; g.fillRect(0, 0, w, h); g.fillStyle = V.contraste(X.camisa); g.font = '800 42px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((time.organizada || 'Torcida ' + time.nome).toUpperCase(), w / 2, h / 2 + 2, w - 40); }) }))); if (faixa0) { fx.position.set(faixa0.x, 1.9, faixa0.z); fx.rotation.y = faixa0.ry; } else { fx.position.set(s * 60.6, 1.9, 0); fx.rotation.y = -s * Math.PI / 2; } this.s.add(fx);
    }
    if (this.organizada) this.organizada(); // bateria, faixas, alambrado e bandeirão que passa (torcida-organizada.js)
  }
  bandeiroes() { // bandeirão que sobe por cima da torcida no começo, no gol e nas festas
    this.panos = []; const cap = this.cfg.casa.time.capacidade || 42000, fil = cap < 8000 ? 8 : cap < 20000 ? 12 : 14, elev = Math.atan2(.95, 1.25), L = fil * Math.hypot(1.25, .95) - 1.6, U = this.u;
    const por = (l, larg, longe) => {
      const X = this.kit[l], time = this.cfg[l.toLowerCase()].time, m = time.mascote, tinta = V.contraste(X.camisa), frase = (time.bandeirao || time.nome).toUpperCase(), tex = this.textura(1024, 384, (g, w, h) => {
        g.fillStyle = X.camisa; g.fillRect(0, 0, w, h); g.fillStyle = X.detalhe; g.fillRect(0, 0, w, 34); g.fillRect(0, h - 34, w, 34); g.save(); g.beginPath(); g.arc(170, h / 2, 128, 0, 7); g.fillStyle = X.detalhe; g.fill(); g.lineWidth = 10; g.strokeStyle = tinta; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '150px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",Arial'; g.fillStyle = V.contraste(X.detalhe); g.fillText(m ? m.ico : time.sigla[0], 170, h / 2 + 10); g.restore();
        g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; const p = frase.split(' '); let a = '', b = ''; for (const x of p) (a.length < frase.length / 2 - 2 ? a += (a ? ' ' : '') + x : b += (b ? ' ' : '') + x); if (!b) { g.font = '800 130px Arial'; g.fillText(a, 660, h / 2 + 6, 660); } else { g.font = '800 112px Arial'; g.fillText(a, 660, h / 2 - 58, 660); g.fillText(b, 660, h / 2 + 68, 660); }
      });
      const LL = l === 'FORA' && !longe ? L * .45 : L, geo = this.guardar(new T.PlaneGeometry(larg, LL, 22, 10)); geo.translate(0, LL / 2, 0); /* o dos visitantes é menor: o canto é estreito */ const mat = this.material(0xffffff, { map: tex, side: T.DoubleSide }); mat.onBeforeCompile = q => { q.uniforms.uT = U.uT; q.vertexShader = 'uniform float uT;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += .28 * sin(position.x * .42 + uT * 2.3) + .2 * sin(position.y * .6 - uT * 3.1);'); };
      const p = new T.Mesh(geo, mat); p.rotation.order = 'YXZ'; const s = l === 'CASA' ? -1 : 1; if (longe) p.position.set(0, 4.5, -44.8); else if (s > 0) { const c = this.canto(.64, .5); p.position.set(c.x, 5.2, c.z); p.rotation.y = c.ry; } /* visitantes: no canto deles */ else { p.position.set(s * 62.8, 4.5, 0); p.rotation.y = -s * Math.PI / 2; } p.rotation.x = -(Math.PI / 2 - elev); p.visible = false; this.s.add(p); this.panos.push({ p, l, longe, k: 0 });
    }; por('CASA', 37, false); if (this.visita > .45) por('FORA', 16, false); if (this.cfg.mosaico || this.cfg.casa.time.selecao) por('CASA', 52, true);
  }
  mascote() { // boneco fantasiado na beira do campo; dança e comemora os gols do time
    const m = this.cfg.casa.time.mascote; if (!m) return; const a = this.mas = { id: 'mascote', lado: 'CASA', slot: ['MEI'], j: { num: '', nome: m.nome, pele: 0, cabelo: 0 }, x: 52.5 - 22, y: 34 + 36.6, vel: 0, dir: -Math.PI / 2, passo: 0, acao: 'danca', ta: 0 }, b = this.masB = this.boneco(a), cor = new T.Color(m.cor), M1 = this.material(cor), esc = this.material(cor.clone().multiplyScalar(.7)), claro = this.material(cor.clone().lerp(new T.Color(0xffffff), .55)), preto = this.material(0x14171c), branco = this.material(0xffffff);
    const por = (geo, mat, x, y, z, s, rz) => { const o = new T.Mesh(this.guardar(geo), mat); o.position.set(x, y, z); if (s) o.scale.set(...s); if (rz) o.rotation.x = rz; o.castShadow = true; b.rosto.add(o); }, bola = r => new T.SphereGeometry(r, 18, 14);
    por(bola(.34), M1, 0, 1.86, 0, [1, 1, 1.02]); por(bola(.17), claro, .26, 1.77, 0, [1, .75, 1.1]); por(bola(.05), preto, .42, 1.82, 0, [1, .8, 1.2]); for (const z of [-.12, .12]) { por(bola(.075), branco, .29, 1.95, z, [.6, 1, .9]); por(bola(.035), preto, .335, 1.95, z); }
    for (const l of [-1, 1]) if (m.orelha === 'r') por(bola(.12), esc, -.02, 2.13, l * .24, [.5, 1, 1]); else if (m.orelha === 'p') por(new T.ConeGeometry(.1, .3, 10), esc, -.02, 2.22, l * .19, null, l * .22); else if (m.orelha === 'h') por(new T.ConeGeometry(.06, .3, 8), branco, 0, 2.2, l * .2, null, l * .6);
    if (m.orelha === 'c') for (let i = 0; i < 4; i++) por(bola(.085), esc, .14 - i * .11, 2.2 - Math.abs(i - 1.2) * .03, 0, [.8, 1.5, .5]); b.raiz.scale.multiplyScalar(1.12);
  }
  festejar(co, dt) {
    const tipo = co.evento.tipo, gol = (tipo === 'GOL' || tipo === 'TITULO') && co.evento.time; if (gol && this.ultGol !== co.evento) { this.ultGol = co.evento; this.tPano = this.t + 8; this.donoPano = gol; this.autorGolId = co.evento.autor; this.tGol = this.t; this.golLado = gol; this.nGol = (this.nGol || 0) + 1; if (this.t > 1) this.tremor = tipo === 'GOL' ? 1 : .5; } const inicio = this.t < 15 || tipo === 'ENTRADA' || this.camera === 'penalti';
    for (const q of this.panos) { const alvo = inicio || q.l === this.donoPano && this.t < (this.tPano || 0) ? 1 : 0; q.k += (alvo - q.k) * Math.min(1, dt * 1.7); q.p.visible = q.k > .02; q.p.scale.y = Math.max(.02, q.k); } if (this.flags) for (const [g, l] of this.flags) { let v = true; for (const q of this.panos) if (q.l === l && !q.longe && q.k > .25) v = false; g.visible = v; } // o mastro não fura o bandeirão: as bandeiras baixam enquanto ele está aberto
    if (this.mas) { const a = this.mas; a.ta += dt; a.acao = gol === 'CASA' ? 'comemora' : gol ? 'lamenta' : 'danca'; a.x = 30.5 + Math.sin(this.t * .22) * 7; this.posar(this.masB, a, this.t); }
  }
  animarTorcida(co) {
    const E = co.torcida || { CASA: .3, FORA: .3 }, t = this.t, U = this.u, tipo = co.evento.tipo, gol = tipo === 'GOL' || tipo === 'TITULO'; U.uT.value = t; U.uEmo.value.set(E.CASA, E.FORA); if (U.uVaia) U.uVaia.value.set(co.vaia ? co.vaia.CASA : 0, co.vaia ? co.vaia.FORA : 0); const o = (t % 26) / 9; U.uOnda.value = o < 1.2 && Math.max(E.CASA, E.FORA) < .6 ? o : 9;
    for (const [g, l, i] of this.flags) g.rotation.x = Math.sin(t * (1.8 + E[l] * 2.6) + i) * (.12 + E[l] * .42);
    const lance = gol || tipo === 'PENALTI' || tipo === 'FINALIZACAO'; this.flash.visible = lance || this.noite; if (this.flash.visible && Math.random() < (lance ? .35 : .22) && this.lug.length) { const p = this.flash.geometry.attributes.position, n = gol ? 24 : lance ? 8 : 3; for (let i = 0; i < 24; i++) { const q = this.lug[Math.floor(Math.random() * this.lug.length)]; p.setXYZ(i, q[0], i < n ? q[1] + .6 : -50, q[2]); } p.needsUpdate = true; } // à noite, celulares piscam na arquibancada o jogo todo
    if (U.uLam) { const lm = L => { const d = t - ((this.lamT || {})[L] ?? -99); return d < 0 ? 0 : Math.min(1, d / .25) * (1 - Math.min(1, Math.max(0, d - 1.8) / .6)); }; U.uLam.value.set(lm('CASA'), lm('FORA')); }
    if (gol !== this.papel.visible) { this.papel.visible = gol; if (gol) { const X = this.kit[co.evento.time], festa = tipo === 'TITULO', cs = [X.camisa, X.detalhe, festa ? '#f2c230' : X.camisa, festa ? '#ffffff' : X.detalhe].map(c => new T.Color(c)), a = this.papel.geometry.attributes.color; for (let i = 0; i < a.count; i++) { const c = cs[i % 4]; a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; } } if (gol) this.papel.material.uniforms.uA.value = this.r.domElement.height / (2 * Math.tan(this.cam.fov * Math.PI / 360));
  }
  formas() { // medidas do corpo em metros; as partes de cada articulação viram uma malha só, com a cor em cada face
    this.corpos = {}; this.textos = {}; this.mCorpo = this.guardar(new T.MeshLambertMaterial({ vertexColors: true }));
    this.mPessoa = this.guardar(new T.MeshLambertMaterial({ vertexColors: true })); this.mPessoa.onBeforeCompile = sh => { // luz de contorno: o boneco se destaca do gramado, como nas transmissões
      const k = sh.fragmentShader.includes('#include <opaque_fragment>') ? '#include <opaque_fragment>' : '#include <output_fragment>'; sh.fragmentShader = sh.fragmentShader.replace(k, 'float rimW = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0); outgoingLight += vec3(1.0, .96, .88) * pow(rimW, 2.6) * ' + (this.molhado ? '.46' : '.26') + ' + diffuseColor.rgb * .06;\n' + k); }; // na chuva o contorno brilha mais: jogador molhado
    const cil = (a, b, h, n, aberto) => new T.CylinderGeometry(a, b, h, n || 10, 1, !!aberto), bola = (r, x, y, z) => new T.SphereGeometry(r, 12, 9).scale(x, y, z), tampa = (r, ang) => new T.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, ang), torno = p => new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), 20);
    this.G = { cil, bola, tampa, torno, caixa: (w, h, d) => new T.BoxGeometry(w, h, d) };
  }
  juntar(lista) { // [geometria, cor ou função da posição, x, y, z, giro em z]
    const P = [], N = [], C = [], c = new T.Color(), m = new T.Matrix4(), o = new T.Object3D(); for (const [g0, cor, x, y, z, rz, par] of lista) {
      o.position.set(x || 0, y || 0, z || 0); o.rotation.set(0, 0, rz || 0); o.updateMatrix(); m.copy(o.matrix); const g = g0.index ? g0.toNonIndexed() : g0; g.applyMatrix4(m); const p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i += 9) { if (par) { const q = Math.floor(i / 18) * 18, md = e => { let s = 0; for (let k = 0; k < 6; k++) s += p[q + k * 3 + e]; return s / 6; }; c.set(typeof cor === 'function' ? cor(md(0), md(1), md(2)) : cor); } /* dois triângulos do mesmo quadrado: listra reta */ else c.set(typeof cor === 'function' ? cor((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3) : cor); for (let k = 0; k < 9; k++) { P.push(p[i + k]); N.push(n[i + k]); } for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); } g.dispose(); if (g !== g0) g0.dispose();
    }
    const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  faixaCorpo(ch, w, h, fn, frente) { // texto curvado sobre a camisa: nome e número atrás, patrocínio na frente
    if (!this.textos[ch]) { const ang = frente ? 1.5 : 1.9; this.textos[ch] = { g: this.guardar(new T.CylinderGeometry(.213, .193, frente ? .12 : .34, 10, 1, true, (frente ? Math.PI / 2 : Math.PI * 1.5) - ang / 2, ang).scale(.75, 1, 1.15)), m: this.guardar(new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: this.textura(w, h, fn) })) }; } return new T.Mesh(this.textos[ch].g, this.textos[ch].m);
  }
  rastrear(dx, dz) { // guarda as últimas posições da bola e desenha um rastro que some quando a bola é forte (chute, lançamento)
    const R = this.rastro; if (!R) return; const agora = performance.now(), dt = Math.max(.008, Math.min(.1, (agora - (this.rastroT || agora - 16)) / 1000)); this.rastroT = agora; const v = Math.hypot(dx, dz) / dt, P = this.rastroP, b = this.bola.position;
    if (v > 60) { P.length = 0; R.visible = false; return; } // salto (reposição, replay): não liga os pontos
    this.rastroF = v > 19 ? 1 : Math.max(0, (this.rastroF || 0) - dt * 2.2); P.unshift([b.x, b.y, b.z]); if (P.length > 14) P.pop();
    R.visible = this.rastroF > .02 && P.length > 2; if (!R.visible) return; const pos = R.geometry.attributes.position, cor = R.geometry.attributes.color;
    for (let i = 0; i < 14; i++) { const p = P[Math.min(i, P.length - 1)], k = (1 - i / 13) * this.rastroF; pos.setXYZ(i, p[0], p[1], p[2]); cor.setXYZ(i, k, k, .9 * k); }
    pos.needsUpdate = cor.needsUpdate = true; R.material.opacity = .8 * this.rastroF;
  }
  mirar(m) { // alvo no gol durante o pênalti: m = { x, y, z } em metros do campo
    if (!m) { if (this.alvo) this.alvo.visible = false; return; } if (!this.alvo) { const g = this.alvo = new T.Group(), k = this.guardar(new T.MeshBasicMaterial({ color: 0xf2b705, side: T.DoubleSide, depthTest: false, transparent: true })); g.add(new T.Mesh(this.guardar(new T.RingGeometry(.24, .33, 28)), k), new T.Mesh(this.guardar(new T.CircleGeometry(.07, 16)), k)); g.rotation.y = Math.PI / 2; g.renderOrder = 5; this.s.add(g); }
    this.alvo.visible = true; this.alvo.position.set(m.x - 52.5, m.z, m.y - 34); this.alvo.scale.setScalar(1 + Math.sin(this.t * 6) * .08);
  }
  mirarChao(m) { // alvo no gramado do escanteio e do cruzamento de falta: m = { x, y } em metros do campo
    if (!m) { if (this.alvoChao) this.alvoChao.visible = false; return; } if (!this.alvoChao) { const g = this.alvoChao = new T.Group(), k = this.guardar(new T.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: .95, depthWrite: false, depthTest: false })), k2 = this.guardar(new T.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: .3, depthWrite: false, depthTest: false })); g.add(new T.Mesh(this.guardar(new T.RingGeometry(1.35, 1.75, 40)), k), new T.Mesh(this.guardar(new T.CircleGeometry(1.35, 40)), k2), new T.Mesh(this.guardar(new T.CircleGeometry(.28, 16)), k)); g.rotation.x = -Math.PI / 2; g.children.forEach(m => { m.renderOrder = 6; }); this.s.add(g); }
    this.alvoChao.visible = true; this.alvoChao.position.set(m.x - 52.5, .06, m.y - 34); this.alvoChao.scale.setScalar(1 + Math.sin(this.t * 5) * .1);
  }
  projetar(x, y, z) { const p = new T.Vector3(x - 52.5, z, y - 34).project(this.cam); return [(p.x + 1) / 2, (1 - p.y) / 2]; } // ponto do campo em fração da tela
  chao(fx, fy) { const o = this.cam.position, d = new T.Vector3(fx * 2 - 1, 1 - fy * 2, .5).unproject(this.cam).sub(o); if (d.y > -1e-4) return null; const k = -o.y / d.y; return { x: o.x + d.x * k + 52.5, y: o.z + d.z * k + 34 }; } // ponto da tela (em fração) no gramado: o contrário de projetar
  marcar(a, i) { // anel e seta do jogador controlado
    const cor = [0xf2b705, 0x35c7ff, 0xffffff, 0xff7ac8, 0x7dff6b, 0xff8a3c, 0xb58bff, 0x58f0e0][i % 8]; this.mk = this.mk || []; if (!this.mk[i]) { const g = new T.Group(), m = this.guardar(new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: i === 2 ? .6 : .95 })), r = new T.Mesh(this.guardar(new T.RingGeometry(.8, 1.02, 32)), m), c = new T.Mesh(this.guardar(new T.ConeGeometry(.32, .55, 4)), m); r.rotation.x = -Math.PI / 2; r.position.y = .04; c.position.y = 3.15; c.scale.set(1.25, .9, 1.25); c.rotation.x = Math.PI; g.add(r); if (i !== 2) g.add(c); /* sem seta: companheiro que recebe o passe */ this.s.add(g); this.mk[i] = g; }
    this.mk[i].visible = true; this.mk[i].position.set(a.x - 52.5, 0, a.y - 34);
  }
  imprensa() { // câmeras de TV na beira do campo: quanto maior o jogo e o clube, mais câmeras
    const tv = this.cfg.tv; if (!tv) return; const { cil, bola, caixa } = this.G, lug = [[56.3, 9], [-56.3, -9], [0, -37.6], [-56.3, 9], [56.3, -9], [-32, -37.6], [32, -37.6], [40, 37.2], [-42, 37.2], [56.3, 20], [-56.3, 20], [18, -37.6], [-18, -37.6], [56.3, -20], [-56.3, -20], [0, 37.2]].slice(0, tv.cameras);
    const g = this.juntar([[cil(.03, .05, 1.25, 6), '#20262c', 0, .62], [cil(.04, .3, .5, 3), '#20262c', 0, .25], [caixa(.62, .3, .28), '#14181d', 0, 1.42], [cil(.1, .12, .24, 12), '#2b3138', .4, 1.42, 0, Math.PI / 2], [caixa(.12, .06, .06), '#e23b30', .1, 1.61], [caixa(.1, .75, .12), '#26303a', -.62, .42, .1], [caixa(.1, .75, .12), '#26303a', -.62, .42, -.1], [caixa(.24, .62, .42), '#f28c1a', -.62, 1.08], [caixa(.46, .1, .1), '#f28c1a', -.38, 1.24, .2], [caixa(.46, .1, .1), '#f28c1a', -.38, 1.24, -.2], [bola(.12, 1, 1.15, 1), '#c58a62', -.6, 1.56], [bola(.13, 1, .8, 1.02), '#1c2126', -.63, 1.62]]);
    for (const [x, z] of lug) { const m = new T.Mesh(g, this.mCorpo); m.position.set(x, 0, z); m.rotation.y = Math.atan2(z, -x); m.scale.setScalar(1.3); m.castShadow = true; this.s.add(m); }
    if (tv.f >= 4) { const h = this.juntar([[caixa(1.6, .5, 1.6), '#1b2229', 0, .25], [cil(.12, .16, 2.6, 8), '#3a444e', 0, 1.6], [caixa(11, .16, .16), '#59646f', 3.6, 4.2, 0, .28], [caixa(.8, .7, .7), '#14181d', -1.5, 2.6], [caixa(.5, .35, .35), '#14181d', 8.8, 5.4]]); for (const l of [-1, 1]) { const m = new T.Mesh(h, this.mCorpo); m.position.set(55.8 * l, 0, -31); m.rotation.y = l < 0 ? -.5 : Math.PI + .5; this.s.add(m); this.gruas = (this.gruas || []).concat([[m, m.rotation.y]]); } }
  }
  escudoMat(L) { // o escudo do clube como textura: camisa, ônibus e pódio
    this.mEsc = this.mEsc || {}; if (this.mEsc[L]) return this.mEsc[L]; const t = this.cfg[L.toLowerCase()].time, tex = this.textura(128, 146, () => {}), m = this.mEsc[L] = this.guardar(new T.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); V.pintarEscudo(t, i => { const g = tex.image.getContext('2d'), w = i.naturalWidth || 44, h = i.naturalHeight || 50, k = Math.min(124 / w, 142 / h); g.drawImage(i, 64 - w * k / 2, 73 - h * k / 2, w * k, h * k); tex.needsUpdate = true; }); return m;
  }
  podio(trofeu) { // palco da entrega da taça, no meio do campo
    const { caixa, cil } = this.G, k = this.kit.CASA, v = [[caixa(15, .5, 6), '#1a222b', 0, .25], [caixa(15.1, .12, 6.1), k.camisa, 0, .5], [caixa(13, .4, 2.6), '#e9edf0', 0, .7, -1], [cil(.16, .16, 7.2, 10), '#d7dde2', -7.2, 4, -2.6], [cil(.16, .16, 7.2, 10), '#d7dde2', 7.2, 4, -2.6], [caixa(14.8, 2, .2), k.camisa, 0, 6.6, -2.7]]; this.s.add(new T.Mesh(this.juntar(v), this.mCorpo));
    const f = new T.Mesh(this.guardar(new T.PlaneGeometry(10, 1.7)), this.guardar(new T.MeshLambertMaterial({ transparent: true, map: this.textura(1024, 174, (g, w, h) => { g.fillStyle = V.contraste(k.camisa); g.font = '800 130px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CAMPEÃO', w / 2, h / 2 + 6, w - 30); }) }))); f.position.set(0, 6.6, -2.58); this.s.add(f); const g = this.gFx = this.guardar(new T.PointLight(0xffe2a0, 60, 18)); g.position.set(0, 4.5, 5); this.s.add(g); this.trofeu = trofeu; trofeu.traverse(o => { if (o.geometry) { this.guardar(o.geometry); this.guardar(o.material); o.castShadow = true; } });
  }
  desenhar(co, dt) {
    this.dtp = dt; if (this.gruas) for (const [m, r] of this.gruas) m.rotation.y = r + Math.sin((this.t || 0) * .25) * .22;
    this.t = (this.t || 0) + dt; const vistos = new Set(); this.aliviar(); (this.mk || []).forEach(m => m && (m.visible = false)); this.led.offset.x = this.t * .02 % 1; this.soPerto.forEach(m => m.visible = !!VISTA[this.camera]); this.telao(co);
    this.donoBola = co.com || null; this.relJogo = co.relogio;
    for (const a of co.P.values()) { vistos.add(a.id); let b = this.bonecos.get(a.id); if (b && b.gol !== (a.slot[0] === 'GOL')) { this.s.remove(b.raiz); b = null; } if (!b) this.bonecos.set(a.id, b = this.boneco(a)); this.posar(b, a, this.t); const pen = this.camera === 'penalti'; b.raiz.visible = !(a.alt < -9) && !pen || pen && Math.hypot(a.x - 52.5 - this.cam.position.x, a.y - 34 - this.cam.position.z) > 4.6; if (a.marca && !pen && !(this.camera === 'livre' && this.livre && (this.livre.bp || this.livre.fk) && Math.hypot(a.x - 52.5 - this.cam.position.x, a.y - 34 - this.cam.position.z) < 11)) this.marcar(a, a.marca - 1); } // atrás de quem cobra, a seta dele taparia a vista
    for (const [id, b] of this.bonecos) if (!vistos.has(id)) { this.s.remove(b.raiz); this.bonecos.delete(id); }
    const B = co.bola; let x = B.x - 52.5, z = B.y - 34; const dx = x - this.bola.position.x, dz = z - this.bola.position.z; this.bola.position.set(x, RAIO + B.z, z); if (this.bolaViva) this.bolaViva(B, dt); /* curva e sombra: bola3d.js */ this.bola.rotation.z -= dx / RAIO; this.bola.rotation.x += dz / RAIO; this.rastrear(dx, dz); this.mirar(co.mira); this.mirarChao(co.miraChao); this.balancarRede(x, B.z, z, dx, dz, dt); this.pouso(B);
    const gol = co.evento.tipo === 'GOL'; this.chances(co); this.animarTorcida(co); this.festejar(co, dt); this.vivo(co, dt);
    if (co.foco) { x = co.foco.x - 52.5; z = co.foco.y - 34; }
    // câmeras
    const k = 1 - Math.exp(-dt * 2.6), lado = co.posse === 'CASA' ? 1 : -1, chute = co.evento.tipo === 'FINALIZACAO' || co.evento.tipo === 'PENALTI' || gol, P = this.cam.position, f = this.foco, vai = (a, b, c, d, e, g, fov) => { P.x += (a - P.x) * k; P.y += (b - P.y) * k; P.z += (c - P.z) * k; f.x += (d - f.x) * k * 1.5; f.y += (e - f.y) * k; f.z += (g - f.z) * k * 1.5; if (Math.abs(this.cam.fov - fov) > .05) { this.cam.fov += (fov - this.cam.fov) * k; this.cam.updateProjectionMatrix(); } };
    if (this.camera === 'tv') { const perto = Math.min(1, Math.max(0, (Math.abs(x) - 22) / 20)); vai(x * .66, 21.5 - perto * 2, 56 - perto * 4, x * .92, 1, z * .45 - 4, chute ? 23 : 29.5 - perto * 2.5); } // fecha um pouco quando a jogada chega perto da área
    else if (this.camera === 'controle') { const V2 = this.ava = this.ava || { x: 0, z: 0 }, n = Math.min(1, dt * 1.4), q = dt > 0 && Math.hypot(dx, dz) < 3 ? 1 : 0, l = v => Math.max(-11, Math.min(11, v)); V2.x += (l(q * dx / (dt || 1)) - V2.x) * n; V2.z += (l(q * dz / (dt || 1)) - V2.z) * n; let e = this.cam.aspect < 1 ? 1.25 : 1, X = x + V2.x * .42, Z = z + V2.z * .2; const g = this.segue; if (g) { const gx = g.x - 52.5 - X, gz = g.y - 34 - Z, d = Math.hypot(gx, gz * 1.5), f = Math.min(.5, d / 60); X += gx * f; Z += gz * f; e *= 1 + Math.min(.75, Math.max(0, d - 20) / 44); }
      /* câmera de lado com ângulo fixo: só anda junto com a jogada, nunca gira */
      const p3 = this.trilho = this.trilho || { x: X, z: Z, e }, kk = 1 - Math.exp(-dt * 4.2); if (Math.hypot(X - p3.x, Z - p3.z) > 45) { p3.x = X; p3.z = Z; } p3.x += (Math.max(-44, Math.min(44, X)) - p3.x) * kk; p3.z += (Math.max(-27, Math.min(24, Z)) - p3.z) * kk; p3.e += (e - p3.e) * Math.min(1, dt * 1.8);
      P.set(p3.x, 16.6 * p3.e, p3.z + 28 * p3.e); f.set(p3.x, 0, p3.z - .8); if (Math.abs(this.cam.fov - 36) > .05) { this.cam.fov = 36; this.cam.updateProjectionMatrix(); } } // olha um pouco à frente da jogada
    else if (this.camera === 'gol') vai(lado * 66, 12, z * .12, x * .7 + lado * 10, 0, z * .5, 42);
    else if (this.camera === 'penalti') { // atrás de quem cobra, olhando para o gol
      const s = B.x > 52.5 ? 1 : -1, e = this.cam.aspect < 1 ? 1.5 : 1; if (!this.foiPen) { this.foiPen = true; P.set(s * 36, 3, s * 2.2); f.set(s * 52.5, 1.1, 0); } vai(s * (52.5 - 18.5 * e), 2.25, s * 1.7, s * 52.5, 1, 0, this.cam.aspect < 1 ? 34 : 27);
    } else if (this.camera === 'livre' && this.livre) { const L = this.livre; if (L.corta) { L.corta = false; P.set(...L.de); f.set(...L.para); } vai(...L.de, ...L.para, (L.fov || 38) * (this.cam.aspect < 1 ? 1.35 : 1)); }
    else if (this.camera === 'aerea') vai(x * .25, 82, 30, x * .25, 0, 1, 46);
    else if (this.camera === 'perto' && co.evento.tipo === 'REPLAY') this.cinema(B, x, z, dt);
    else vai(x - lado * 13, 6.5, z + 13, x + lado * 4, 1, z, 46);
    if (this.camera !== 'penalti') this.foiPen = false; if (co.evento.tipo !== 'REPLAY') this.rep = null; this.cam.lookAt(f);
    if (this.tremor > 0) { const q = this.tremor * this.tremor * .011, w = this.t * 47; this.cam.rotateX(Math.sin(w) * q); this.cam.rotateY(Math.sin(w * 1.37 + 1) * q * .8); this.tremor = co.evento.tipo === 'REPLAY' ? 0 : this.tremor - dt * 1.1; } // a câmera treme com o estádio no gol
    if (this.molhado) { const p = this.chuva.geometry.attributes.position.array, d = dt * 30; for (let i = 0; i < p.length; i += 6) { p[i + 1] -= d; p[i + 4] -= d; if (p[i + 1] < 0) { p[i + 1] += 40; p[i + 4] += 40; } } this.chuva.geometry.attributes.position.needsUpdate = true;
      const r = this.respingo.geometry.attributes.position; for (let i = 0; i < r.count; i++) if (Math.random() < .3) r.setXYZ(i, (Math.random() - .5) * 112, .04, (Math.random() - .5) * 74); r.needsUpdate = true; }
    else if (this.chuva) { const p = this.chuva.geometry.attributes.position; for (let i = 1; i < p.array.length; i += 3) { p.array[i] -= dt * (this.cfg.clima === 'neve' ? 4.5 : 32); if (p.array[i] < 0) p.array[i] += 40; } p.needsUpdate = true; }
    for (const f of Leitor3D.GANCHOS) try { f.call(this, co, dt); } catch (e) { if (!f.falhou) { f.falhou = true; console.error('3D (beira do campo):', e); } } // banco, gandulas, organizada: arquivos opcionais
    if (this.pintar) this.pintar(); else this.r.render(this.s, this.cam); if (this.rep) this.faixasCinema();
  }
  fechar() { if (this.deitou) { this.deitou = false; raiz.WFM.TelaCheia.jogo(false); } this.obs.disconnect(); this.lixo.forEach(x => x.dispose()); this.torcida.forEach(x => x.dispose()); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); }
}
Object.assign(Leitor3D.prototype, { // o que deixa o jogo mais vivo: festa nas arquibancadas, reação aos lances, replay de cinema
  discoSol(pos) { // fim de tarde: o sol baixo aparece no céu, na direção da luz
    const tex = this.textura(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,250,235,1)'); r.addColorStop(.12, 'rgba(255,232,190,.9)'); r.addColorStop(.35, 'rgba(255,190,120,.25)'); r.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    const d = pos.clone().normalize(), m = this.guardar(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); for (const [e, op] of [[70, 1], [210, .45]]) { const p = new T.Sprite(m.clone()); this.guardar(p.material); p.material.opacity = op; p.position.copy(d).multiplyScalar(420); p.scale.setScalar(e); p.renderOrder = -1; this.s.add(p); }
  },
  chances(co) { // chance perdida: o atacante põe as mãos na cabeça e a torcida dele também; bola na trave faz barulho
    const novos = []; if (co.eventos) { const v = co.eventos; if (this.iEv === undefined || this.iEv > v.length) this.iEv = v.length; for (; this.iEv < v.length; this.iEv++) novos.push(v[this.iEv]); } else if (co.evento !== this.evCh) { this.evCh = co.evento; novos.push(co.evento); }
    const Som = raiz.WFM.Som; this.lamT = this.lamT || {};
    for (const e of novos) {
      if (!e || e.tipo !== 'FINALIZACAO' && e.tipo !== 'PENALTI' || !['FORA', 'TRAVE', 'DEFENDIDO'].includes(e.resultado) || co.evento && co.evento.tipo === 'REPLAY') continue;
      const atraso = co.eventos ? .2 : .7, trave = e.resultado === 'TRAVE'; if (trave) { setTimeout(() => { if (this.lixo.length && Som && Som.trave) Som.trave(); }, atraso * 1000); this.tremor = Math.max(this.tremor || 0, .4); if (co.eventos && Som && Som.uuh) setTimeout(Som.uuh, 300); }
      if (!trave && (e.xg || 0) < .1 && e.tipo !== 'PENALTI') continue; this.perdeu = { id: e.autor, de: this.t + atraso, ate: this.t + atraso + 2.6 }; this.lamT[e.time] = this.t + atraso;
    }
  },
  cinema(B, x, z, dt) { // replay do gol: planos baixos e fechados, trocados a cada 2,4 s, com faixas pretas em cima e embaixo
    const R = this.rep = this.rep || { t: 0, n: (this.nGol || 0) % 3 }, P = this.cam.position, f = this.foco; R.t += dt; const plano = Math.floor(R.t / 2.4), k = (R.n + plano) % 3, by = .3 + (B.z || 0), lado = x > 0 ? 1 : -1, lz = z > 18 ? -1 : 1; let de, fov; // lz: lance colado na lateral é filmado do lado do campo, senão a câmera entrava na arquibancada
    if (k === 0) { const a = R.t * .25 + plano * 1.3; de = [x - lado * 11 * Math.cos(a), 1.9, z + lz * (11 * Math.abs(Math.sin(a)) + 2)]; fov = 30; } // baixo, girando em volta da jogada
    else if (k === 1) { de = [lado * 63, 2.8, z * .35]; fov = 21; } // atrás do gol, lente fechada
    else { de = [x - lado * 5, 2.2, z + lz * 12]; fov = 25; } // de lado, acompanhando a bola
    if (plano !== R.p) { R.p = plano; P.set(...de); f.set(x, by, z); this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    const q = 1 - Math.exp(-dt * 3), q2 = 1 - Math.exp(-dt * 8); P.x += (de[0] - P.x) * q; P.y += (de[1] - P.y) * q; P.z += (de[2] - P.z) * q; f.x += (x - f.x) * q2; f.y += (by - f.y) * q2; f.z += (z - f.z) * q2;
  },
  faixasCinema() { const r = this.r, v = r.getSize(this.vTam = this.vTam || new T.Vector2()), b = Math.round(v.y * .085); const c0 = r.getClearColor(this.cFundo = this.cFundo || new T.Color()), a0 = r.getClearAlpha(); r.setClearColor(0x000000, 1); r.setScissorTest(true); r.setScissor(0, 0, v.x, b); r.clear(); r.setScissor(0, v.y - b, v.x, b); r.clear(); r.setScissorTest(false); r.setClearColor(c0, a0); },
  vivo(co, dt) { // partículas: sinalizadores e fumaça na cor do time em clássico e decisão, poeira na terra e na neve, respingo na chuva
    if (!this.fx) { this.fx = new Particulas(this, 700, false); this.brilho = new Particulas(this, 300, true); this.sinalizadores(); }
    const t = this.t, F = this.fx, G = this.brilho, R = Math.random, tipo = co.evento.tipo, festa = tipo === 'TITULO';
    if (this.tGol !== this.tSin && this.tGol !== undefined) { this.tSin = this.tGol; for (const S of this.sinal) if (S.L === this.golLado) S.ate = Math.max(S.ate, t + (festa ? 40 : this.festaGrande ? 13 : 9)); } // gol: a organizada do time acende sinalizador e fumaça colorida
    if (dt > 0 && dt < .2) for (const S of this.sinal) { if (S.ate < t) continue; const ac = S.ate - t > .8 ? 1 : (S.ate - t) / .8;
      G.solta(S.x + (R() - .5) * .08, S.y + (R() - .5) * .08, S.z, 0, .2, 0, .14, 1.1 + R() * .7, S.luz, .95 * ac, 0, 0); if (R() < .7) G.solta(S.x, S.y + .1, S.z, (R() - .5) * 1.6, 1 + R() * 1.8, (R() - .5) * 1.6, .55, .22, S.luz, ac, -.5, -4);
      if (R() < dt * 7 * ac) F.solta(S.x + (R() - .5) * .8, S.y + .4, S.z + (R() - .5) * .8, -S.lado * (.2 + R() * .7) + (R() - .5) * .8, .9 + R() * .9, (R() - .5) * 1.4, 4 + R() * 1.8, 1.5, S.fumo, .48, 2.6, -.08); }
    { const A = this.autorGolId, a = this.t - (this.tGol === undefined ? -99 : this.tGol) < 7 && A && co.P.get(A), b = a && this.bonecos.get(A); if (b && a.acao === 'comemora' && this.estiloGol && this.estiloGol(a, b) === 0 && a.ta > .9 && Math.abs(b.vf || 0) > 1.6 && dt > 0 && R() < dt * 40) F.solta(b.raiz.position.x + (R() - .5) * .5, .06, b.raiz.position.z + (R() - .5) * .5, (R() - .5) * 1.6, 1.2 + R() * 1.4, (R() - .5) * 1.6, .5, .13, this.molhado ? '#e3eef7' : R() < .5 ? '#5f8f3a' : '#3f6d2a', .85, .2, -9); } // deslizando de joelhos: a grama espirra
    const terra = this.cfg.clima === 'terra', neve = this.cfg.clima === 'neve'; if ((terra || neve || this.molhado) && dt > 0 && dt < .2) {
      const cor = terra ? '#b59872' : neve ? '#ffffff' : '#e3eef7'; for (const [id, b] of this.bonecos) { const a = co.P.get(id), v = Math.abs(b.vf || 0); if (!a || !b.raiz.visible) continue; const p = b.raiz.position, forte = a.acao === 'carrinho' && a.ta < .5;
        if (this.molhado) { if (v > 3 && R() < dt * 9) F.solta(p.x + (R() - .5) * .3, .06, p.z + (R() - .5) * .3, (R() - .5) * 1.2, 1.3 + R() * .8, (R() - .5) * 1.2, .45, .17, cor, .6, .4, -9); }
        else if (v > 4.2 && R() < dt * 5 || forte && R() < dt * 30) F.solta(p.x + (R() - .5) * .3, .15, p.z + (R() - .5) * .3, (R() - .5) * .7, .35 + R() * .35, (R() - .5) * .7, forte ? 1.6 : 1.1, forte ? .8 : .5, cor, terra ? .34 : .5, 2.2, -.2); }
      const B = co.bola, bv = Math.hypot(B.vx || 0, B.vy || 0), bp = this.bola.position; if (this.molhado && (B.z || 0) < .25 && bv > 6 && R() < .6) F.solta(bp.x, .08, bp.z, (R() - .5) * 1.5, 1 + R(), (R() - .5) * 1.5, .4, .15, cor, .6, .3, -9); }
    F.anda(dt, this.cam, this.r.domElement.height); G.anda(dt, this.cam, this.r.domElement.height);
  },
  sinalizadores() { // atrás dos gols, no meio das organizadas: aceso no começo do jogo grande e de novo a cada gol
    const rg = this.cfg.regras || {}, comp = this.cfg.comp || {}; this.festaGrande = !!(rg.classico || rg.decisivo || rg.agregado || this.cfg.mosaico || /final/i.test(String(comp.fase || comp.nome || ''))); this.sinal = []; const branco = new T.Color(0xffffff);
    for (const L of ['CASA', 'FORA']) { if (L === 'FORA' && this.visita < .3) continue; const s = L === 'CASA' ? -1 : 1, cor = new T.Color(this.kit[L].camisa), luz = '#' + cor.clone().lerp(branco, .55).getHexString(), fumo = '#' + cor.clone().lerp(branco, .18).getHexString();
      for (const [k, z, a] of [[1, -6, .3], [4, 0, .5], [2, 6, .7]]) { const c = s > 0 ? this.canto(k, a) : null; this.sinal.push({ L, lado: s, x: c ? c.x - .6 : s * (62.6 + k * 1.25), y: 1.45 + k * .95 + 1.55, z: c ? c.z + .6 : z, luz, fumo, ate: this.festaGrande ? 24 : 12 }); } } // a organizada acende no começo de todo jogo (mais tempo nos grandes)
  }
});
Leitor3D.CAMERAS = CAMERAS; Leitor3D.GANCHOS = []; raiz.WFM.Leitor3D = Leitor3D; // GANCHOS: funções chamadas a cada quadro, logo antes de desenhar a cena
})(window);
