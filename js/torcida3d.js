/* TORCIDA 3D: pessoas com camisa do time, calça, cabelo e acessórios (boné, cachecol, peruca, cartola, bandeira, fantasia).
   Cada tipo é uma malha só repetida na placa de vídeo; o movimento também roda lá, então a arquibancada cheia não pesa no jogo. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM, V = WF.Visual; if (!T || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype, CAM = 0, DET = 1, PELE = 2, CAB = 3, CALCA = 4, FIXA = 5, PINTADO = 6;
const cil = (a, b, h, n, aberto) => new T.CylinderGeometry(a, b, h, n || 6, 1, aberto !== false), bola = (r, n, m) => new T.SphereGeometry(r, n || 7, m || 5), caixa = (w, h, d) => new T.BoxGeometry(w, h, d), calota = (r, ang, n) => new T.SphereGeometry(r, n || 7, 3, 0, 6.2832, 0, ang);
// peça = [geometria, cor, braço, x, y, z, giro x, giro z, cor fixa]. Origem na altura do assento; o rosto olha para +z
const tronco = (c, s) => [[new T.LatheGeometry([[.165, .2], [.205, .66], [.05, .8]].map(p => new T.Vector2(...p)), s ? 5 : 6).scale(1, 1, .7), c, 0, 0, 0, 0]], pernas = c => [[cil(.16, .12, .58, 4).scale(1, 1, .75), c, 0, 0, -.08, 0]];
const cabeca = c => [[bola(.13, 6, 4).scale(.92, 1.12, 1), c, 0, 0, .93, 0]], curto = () => [[new T.SphereGeometry(.145, 6, 2, 0, 6.2832, 0, 1.65).scale(.95, 1.1, 1.03), CAB, 0, 0, .955, -.018]], longo = () => [...curto(), [cil(.135, .12, .28, 5).scale(1, 1, .5), CAB, 0, 0, .82, -.085]];
const bracos = (mangas, s) => [-1, 1].flatMap(l => s ? [[cil(.06, .04, .48, 3), PELE, l, l * .235, .46, 0]] : [[cil(.065, .062, .22, 4), mangas, l, l * .235, .62, 0], [cil(.05, .042, .32, 3), PELE, l, l * .235, .37, 0]]);
const alto = (mangas, abre) => [-1, 1].flatMap(l => [[cil(.062, .064, .22, 4), mangas, 2, l * (.23 + abre * .03), .8, 0, 0, -l * abre * .3], [cil(.042, .05, .34, 3), PELE, 2, l * (.25 + abre * .12), 1.05, 0, 0, -l * abre * .3]]);
const faixa = (n, larg, alt, f) => Array.from({ length: n }, (_, i) => f(i, [new T.PlaneGeometry(larg / n, alt), i % 2 ? DET : CAM])), simples = v => v;
const TIPOS = { // peso: quantos aparecem em cada 100 pessoas
  camisa: [30, s => [...tronco(CAM, s), ...(s ? [] : pernas(CALCA)), ...cabeca(PELE), ...curto(), ...bracos(CAM, s)]],
  cabelao: [13, s => [...tronco(CAM, s), ...(s ? [] : pernas(CALCA)), ...cabeca(PELE), ...longo(), ...bracos(CAM, s)]],
  bone: [14, s => [...tronco(CAM, s), ...(s ? [] : pernas(CALCA)), ...cabeca(PELE), ...bracos(CAM, s), [calota(.145, 1.5, 6), DET, 0, 0, .965, -.005], [new T.CircleGeometry(.125, 6).rotateX(-1.5), DET, 0, 0, .985, .12]]],
  cachecol: [11, s => [...tronco(CAM, s), ...(s ? [] : pernas(CALCA)), ...cabeca(PELE), ...curto(), ...bracos(CAM, s), [cil(.135, .15, .1, 8).scale(1, 1, .85), DET, 0, 0, .79, .01], [caixa(.09, .34, .03), CAM, 0, .07, .6, .15], [caixa(.09, .06, .034), DET, 0, .07, .56, .151], [caixa(.09, .06, .034), DET, 0, .07, .46, .151]]],
  cachecolAlto: [10, s => [...tronco(CAM, s), ...(s ? [] : pernas(CALCA)), ...cabeca(PELE), ...curto(), ...alto(CAM, 1), ...faixa(6, .98, .15, (i, [g, c]) => [g, c, 2, -.41 + i * .163, 1.22, 0])]],
  peruca: [6, s => [...tronco(CAM, s), ...(s ? [] : pernas(CALCA)), ...cabeca(PINTADO), ...bracos(CAM, s), [bola(.225, 7, 5).scale(1.05, .95, .9), DET, 0, 0, 1.02, -.06]]],
  cartola: [4, s => [...tronco(CAM, s), ...(s ? [] : pernas(CALCA)), ...cabeca(PINTADO), ...bracos(CAM, s), [new T.CircleGeometry(.23, 8).rotateX(-1.5708), CAM, 0, 0, 1.02, 0], ...[0, 1, 2, 3].map(i => [cil(.14 + i * .008, .132 + i * .008, .075, 7, i < 3), i % 2 ? DET : CAM, 0, 0, 1.065 + i * .075, 0])]],
  bandeira: [8, s => [...tronco(CAM, s), ...(s ? [] : pernas(CALCA)), ...cabeca(PELE), ...curto(), ...alto(CAM, .2), [cil(.014, .014, 1, 4), FIXA, 3, .29, 1.6, 0, 0, 0, '#d8d2c0'], ...[0, 1, 2].map(i => [new T.PlaneGeometry(.78, .17, 4, 1), i % 2 ? DET : CAM, 3, .68, 1.64 + i * .17, 0])]],
  fantasia: [4, s => [...tronco(DET, s), ...(s ? [] : pernas(DET)), [bola(.15, 7, 5).scale(1, 1.2, .5), CAM, 0, 0, .46, .1], [bola(.2, 8, 6), DET, 0, 0, .96, -.02], [bola(.105, 7, 5).scale(1, 1.1, .55), PELE, 0, 0, .93, .135], [bola(.075, 6, 4).scale(1, 1.1, .6), CAM, 0, -.15, 1.13, -.02], [bola(.075, 6, 4).scale(1, 1.1, .6), CAM, 0, .15, 1.13, -.02], ...bracos(DET, s), [cil(.2, .34, .66, 7).scale(1, 1, .35), CAM, 0, 0, .42, -.12]]]
};
const LISTA = Object.entries(TIPOS), SOMA = LISTA.reduce((s, x) => s + x[1][0], 0);
function montar(lista) { // junta as peças; cada ponto guarda de onde vem a sua cor e se pertence ao braço
  const P = [], N = [], S = [], B = [], F = [], o = new T.Object3D(), c = new T.Color(); for (const [g0, cor, br, x, y, z, rx, rz, fixa] of lista) {
    o.position.set(x, y, z); o.rotation.set(rx || 0, 0, rz || 0); o.updateMatrix(); const g = g0.index ? g0.toNonIndexed() : g0; g.applyMatrix4(o.matrix); const p = g.attributes.position.array, n = g.attributes.normal.array; c.set(fixa || '#ffffff');
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); S.push(cor); B.push(br); F.push(c.r, c.g, c.b); } g.dispose(); if (g !== g0) g0.dispose();
  }
  const r = new T.BufferGeometry(), f = (k, v, n) => r.setAttribute(k, new T.Float32BufferAttribute(v, n)); f('position', P, 3); f('normal', N, 3); f('slot', S, 1); f('braco', B, 1); f('corF', F, 3); return r;
}
const VERT = `uniform float uT,uOnda,uPadA,uPadB; uniform vec2 uEmo,uVaia,uLam; attribute float slot,braco; attribute vec3 corF,iCam,iDet,iPele,iCab; attribute vec4 iInfo; varying vec3 vCor,vCor2,vLoc; varying float vPad,vSol,vAmb;
`, BEGIN = `#include <begin_vertex>
  float fase = iInfo.x, emo = iInfo.y > .5 ? uEmo.y : uEmo.x; float dOnda = abs(fract(uOnda - iInfo.z + .5) - .5), ola = uOnda < 1.2 ? smoothstep(.07, 0., dOnda) : 0.;
  float lam = (iInfo.y > .5 ? uLam.y : uLam.x) * step(fract(fase * 4.3), .82); emo *= 1. - lam; float vibra = smoothstep(.45, .8, emo), quem = step(fract(fase * 7.3), .25 + emo), ritmo = uT * (3. + emo * 4.5) + fase * 6.28, pulo = abs(sin(ritmo)) * quem * mix(.04, .34, emo);
  float sobe = max(vibra * quem * (.78 + .22 * sin(uT * 5. + fase * 20.)), ola), palma = (1. - sobe) * step(fract(fase * 5.7), .18 + emo * .5) * smoothstep(.22, .36, emo);
  if (abs(braco) > .5 && abs(braco) < 1.5) { float bo = (iInfo.y > .5 ? uVaia.y : uVaia.x) * step(fract(fase * 3.9), .8) * step(0., braco * (fract(fase * 11.) - .5)), a = mix(.12 + .1 * sin(uT * 1.1 + fase * 9.) + palma * 1.15 + sobe * 2.75, 1.75 + .42 * sin(uT * 8. + fase * 40.), smoothstep(.25, .6, bo)); a = mix(a, 2.6 + .08 * sin(uT * 2. + fase * 9.), lam); float c = cos(a), s = sin(a); vec2 d = vec2(position.y - .7, position.z); transformed.y = .7 + d.x * c + d.y * s; transformed.z = -d.x * s + d.y * c;
    float longe = clamp((.7 - position.y) / .45, 0., 1.); transformed.x -= braco * longe * (palma * (.13 + .1 * sin(uT * 13. + fase * 30.)) - sobe * .1); transformed.x += sobe * longe * sin(uT * 7. + fase * 6.28) * .08; transformed.x -= braco * longe * lam * .19; }
  else if (braco > 1.5) { float h = max(0., position.y - .7), v = braco > 2.5 ? .2 + emo * .32 : .07 + emo * .1; transformed.x += sin(uT * (braco > 2.5 ? 2.2 + emo * 3. : 1.5) + fase * 6.28) * h * v; if (braco > 2.5) transformed.z += sin((position.x - .3) * 9. - uT * 8. + fase * 6.) * .06 * smoothstep(.3, .6, position.x); }
  transformed.y += max(pulo, ola * .35); float peso = clamp(position.y + .3, 0., 1.2); transformed.x += sin(uT * 1.3 + fase * 6.28) * .035 * peso; transformed.z += sin(uT * .9 + fase * 17.) * .02 * peso;
  vec3 aqui = (instanceMatrix * vec4(0., .7, 0., 1.)).xyz; vSol = solTeto(aqui); vAmb = mix(1.12, .74, smoothstep(2., 34., aqui.y)) * mix(.66, 1.06, smoothstep(-.3, .75, position.y)); // quem está no alto fica mais fundo na cobertura; as pernas somem entre as cadeiras
  vLoc = position; vPad = slot < .5 ? iInfo.w * (iInfo.y > .5 ? uPadB : uPadA) : 0.; vCor2 = iDet; vec3 calca = mix(vec3(.025, .035, .06), vec3(.06, .1, .2), fract(fase * 3.1));
  vCor = slot < .5 ? iCam : slot < 1.5 ? iDet : slot < 2.5 ? iPele : slot < 3.5 ? iCab : slot < 4.5 ? calca : slot < 5.5 ? corF : mix(iPele, position.y > .95 ? iCam : iDet, position.z > .02 ? .72 : 0.);`;
const FRAG = `varying vec3 vCor,vCor2,vLoc; varying float vPad,vSol,vAmb;
`, COR = `#include <color_fragment>
  vec3 cr = vCor; if (vPad > .5 && vPad < 1.5) cr = mix(vCor, vCor2, step(.5, fract(vLoc.x * 8. + .25))); else if (vPad > 1.5) cr = mix(vCor, vCor2, step(.5, fract(vLoc.y * 8.))); diffuseColor.rgb *= cr * vAmb;`;
const CASUAL = ['#d9d4c7', '#56616e', '#f0f0ee', '#23272e', '#7d4b4b', '#3d5a80', '#c9a227', '#5d7052'], PAD = { v: 1, h: 2 };
Object.assign(L3, {
  multidao(lug, simples) { // lug = [x, y, z, para onde olha, visitante?]
    const UN = WF.Uniforme, K = UN ? { CASA: UN.torcida(this.cfg.casa.time, this.kit.CASA), FORA: UN.torcida(this.cfg.fora.time, this.kit.FORA) } : this.kit, U = Object.assign(this.u, { uVaia: this.u.uVaia || { value: new T.Vector2(0, 0) }, uLam: this.u.uLam || { value: new T.Vector2(0, 0) }, uPadA: { value: 0 }, uPadB: { value: 0 } }); for (const [l, u] of [['CASA', 'uPadA'], ['FORA', 'uPadB']]) { const t = this.cfg[l.toLowerCase()].time; U[u].value = K[l].un ? t.arq ? 0 : PAD[['', 'v', 'h'][K[l].un.m]] || 0 : K[l].camisa === t.cor && !t.arq ? PAD[V.padrao(t)] || 0 : 0; }
    if (!this.mGente) { const m = this.mGente = this.guardar(new T.MeshLambertMaterial({ side: T.DoubleSide })); m.onBeforeCompile = s => { Object.assign(s.uniforms, U, this.uSolT || {}); s.vertexShader = (this.uSolT && WF.Graficos ? WF.Graficos.GLSL_SOL : 'float solTeto(vec3 p) { return 1.0; }\n') + VERT + s.vertexShader.replace('#include <begin_vertex>', BEGIN); s.fragmentShader = FRAG + s.fragmentShader.replace('#include <color_fragment>', this.noite ? COR.replace('* vAmb', '* vAmb * 1.35') : COR).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= vSol;'); }; this.gGente = {}; }
    const SET = lug.length > 900 ? 10 : 1, grupos = LISTA.flatMap(() => Array.from({ length: SET }, () => [])); lug.forEach((p, i) => { const h = (i * 48271 + (simples ? 7 : 0)) % 9973; let q = h % SOMA, k = 0; while (q >= LISTA[k][1][0]) q -= LISTA[k++][1][0]; grupos[k * SET + (SET > 1 ? Math.min(SET - 1, Math.floor((Math.atan2(p[2] * 1.4, p[0]) / Math.PI + 1) / 2 * SET)) : 0)].push([p, h]); });
    const o = new T.Object3D(), c = new T.Color(); grupos.forEach((v, kk) => {
      if (!v.length) return; const k = Math.floor(kk / SET), caixaG = new T.Box3(), pt = new T.Vector3(), nome = LISTA[k][0], ch = nome + !!simples, n = v.length, base = this.gGente[ch] = this.gGente[ch] || this.guardar(montar(LISTA[k][1][1](simples))), g = this.guardar(new T.BufferGeometry()); for (const a in base.attributes) g.setAttribute(a, base.attributes[a]);
      const cols = { iCam: [], iDet: [], iPele: [], iCab: [], iInfo: [] }, m = new T.InstancedMesh(g, this.mGente, n), bota = (a, cor, luz) => { c.set(cor).multiplyScalar(luz); cols[a].push(c.r, c.g, c.b); };
      v.forEach(([p, h], i) => {
        const fora = this.deFora(p), org = p[0] < -58 && Math.abs(p[2]) < 24, X = fora ? K.FORA : K.CASA, fa = fora || org || nome !== 'camisa' && nome !== 'cabelao' || h % 100 < 66, luz = .86 + (h * 7 % 11) * .062, reserva = fa && h % 9 === 4; // quem não veio de camisa do time veste outra roupa
        bota('iCam', reserva ? X.detalhe : fa ? X.camisa : CASUAL[h % 8], luz); bota('iDet', reserva ? X.camisa : X.detalhe, luz); /* camisas de anos diferentes: umas mais gastas, outras a do segundo uniforme */ bota('iPele', V.PELE[h % 5], 1.2); bota('iCab', h % 13 === 0 ? '#b9b4ab' : V.CABELO[h % V.CABELO.length], .9); cols.iInfo.push(h % 997 / 997, fora ? 1 : 0, (Math.atan2(p[2], p[0]) / Math.PI + 1) / 2, fa ? 1 : 0);
        const crianca = h % 17 === 0; o.position.set(p[0] + (h % 5 - 2) * .085, p[1], p[2] + (h % 7 - 3) * .03); o.rotation.y = p[3] + (h % 11 - 5) * .06; o.scale.set(.97 + h % 4 * .05, crianca ? .78 : .95 + h % 6 * .035, 1); if (crianca) o.position.y -= .06; caixaG.expandByPoint(pt.copy(o.position)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      });
      for (const a in cols) g.setAttribute(a, new T.InstancedBufferAttribute(new Float32Array(cols[a]), a === 'iInfo' ? 4 : 3)); m.boundingSphere = caixaG.getBoundingSphere(new T.Sphere()); m.boundingSphere.radius += 3; this.s.add(m); this.torcida.push(m);
    });
  }
});
L3.TIPOS_TORCIDA = LISTA.map(x => x[0]);
})(window);
