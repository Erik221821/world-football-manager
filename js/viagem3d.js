/* VIAGEM DO VISITANTE em 3D: um mundo pequeno, longe do estádio, com o CT do clube, um hotel, a rodovia e o aeroporto.
   O céu próprio acompanha a câmera e esconde o estádio lá atrás. O avião é low-poly, da companhia fictícia
   "Bem-te-vi Linhas Aéreas" (azul-marinho, branco e amarelo). Quem anda (jogadores, torcedores) são os bonecos da entrada. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM; if (!T || !WF || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype, PI = Math.PI;
// o mundo da viagem fica a 2 km do estádio; os lugares são medidos a partir daí (x ao longo das ruas, z para os lados)
const OX = -2000, LUGAR = { ct: 0, hotel: 150, rua: 4, estrada: 600, pista: -600, patio: -540, cerca: -515 };
const NAVY = '#14285a', AMAR = '#f6c412', BR = '#f3f5f7';
L3.viagem = function () {
  if (this.vg) return this.vg; const { cil, caixa, bola } = this.G, g = new T.Group(), K = this.kit, B = this.cfg.fora.time, A = this.cfg.casa.time, noite = this.noite, chuva = /chuva|nublado|neve/.test(this.cfg.clima || '');
  g.position.x = OX; const V = { g, OX, LUGAR, faixas: [], bands: [], carros: [] }, v = [], deitado = q => q.rotateX(PI / 2);
  const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(9157);
  // céu: domo com degradê, sempre em volta da câmera
  const tc = this.textura(4, 256, (q, w, h) => { const d = q.createLinearGradient(0, 0, 0, h); if (noite) { d.addColorStop(0, '#0a1330'); d.addColorStop(.5, '#22325e'); d.addColorStop(.62, '#e59a62'); d.addColorStop(1, '#2b2f3a'); } else if (chuva) { d.addColorStop(0, '#7c8790'); d.addColorStop(.6, '#c5ccd2'); d.addColorStop(1, '#8b939a'); } else { d.addColorStop(0, '#2f6fc0'); d.addColorStop(.5, '#8cc0ea'); d.addColorStop(.6, '#e8f1f7'); d.addColorStop(1, '#a9b7a0'); } q.fillStyle = d; q.fillRect(0, 0, w, h); });
  const ceu = V.ceu = new T.Mesh(this.guardar(new T.SphereGeometry(290, 24, 12)), this.guardar(new T.MeshBasicMaterial({ map: tc, side: T.BackSide, fog: false, depthWrite: false }))); ceu.renderOrder = -2; this.s.add(ceu); ceu.visible = false;
  const chao = (w, d, cor, x, z, y) => { const m = new T.Mesh(this.guardar(new T.PlaneGeometry(w, d)), this.material(cor)); m.rotation.x = -PI / 2; m.position.set(x, y || 0, z); g.add(m); return m; };
  V.mGrama = chao(2400, 2400, noite ? '#2d4a2c' : '#5f8f45', 0, 0, -.08);
  // ruas da cidade (CT e hotel) e calçadas
  chao(560, 11, '#3b4045', 80, LUGAR.rua, -.03); chao(560, 3, '#b9bcb6', 80, LUGAR.rua - 6.8, -.02); chao(560, 3, '#b9bcb6', 80, LUGAR.rua + 6.8, -.02);
  for (let x = -190; x < 350; x += 7) v.push([caixa(3, .02, .16), '#e9e4d2', x, 0, LUGAR.rua]);
  // CT do clube e hotel: prédios com janelas, marquise e placa
  const predio = (x, z, w, h, d, cor, cor2) => { v.push([caixa(w, h, d), cor, x, h / 2, z]); for (let y = 2.2; y < h - 1; y += 3) for (let k = -w / 2 + 2; k < w / 2 - 1; k += 2.6) v.push([caixa(1.6, 1.5, .1), '#1c2733', x + k, y, z + d / 2 + .03]); v.push([caixa(9, .35, 4), cor2, x, 3.4, z + d / 2 + 2], [caixa(4.4, 3, .12), '#121820', x, 1.5, z + d / 2 + .06]); for (const s of [-1, 1]) v.push([cil(.12, .12, 3.4, 6), '#8a949c', x + s * 4.2, 1.7, z + d / 2 + 3.8]); };
  const escuro = c => '#' + new T.Color(c).lerp(new T.Color('#101418'), .35).getHexString();
  predio(LUGAR.ct, -19, 46, 10, 12, escuro(K.FORA.camisa), K.FORA.detalhe); predio(LUGAR.hotel, -21, 34, 22, 14, '#d8d2c4', '#8c6a3d');
  // árvores e postes na cidade
  for (let x = -150; x < 330; x += 14) { if (Math.abs(x - LUGAR.ct) < 30 || Math.abs(x - LUGAR.hotel) < 24) continue; v.push([cil(.18, .24, 2.4, 6), '#5b4330', x, 1.2, LUGAR.rua - 10], [bola(1.8, 1, 1.1, 1), '#3f7a3a', x, 3.4, LUGAR.rua - 10]); }
  for (let x = -140; x < 330; x += 28) v.push([cil(.08, .12, 7, 6), '#8b97a1', x, 3.5, LUGAR.rua + 8.6], [caixa(1.4, .14, .4), '#59646f', x - .6, 7, LUGAR.rua + 8.6]);
  // rodovia: duas pistas, faixa central, guard-rail, morros e árvores
  const E = LUGAR.estrada; chao(1400, 16, '#383c40', 0, E, -.03); chao(1400, 2.4, '#8d8b80', 0, E - 9.2, -.04); chao(1400, 2.4, '#8d8b80', 0, E + 9.2, -.04);
  for (let x = -700; x < 700; x += 12) v.push([caixa(5, .02, .2), '#f2e7c4', x, 0, E]);
  v.push([caixa(1400, .3, .12), '#b9c0c6', 0, .7, E - 10.6], [caixa(1400, .3, .12), '#b9c0c6', 0, .7, E + 10.6]); for (let x = -700; x < 700; x += 4) for (const s of [-1, 1]) v.push([caixa(.12, .7, .12), '#8f979d', x, .35, E + s * 10.6]);
  for (let i = 0; i < 260; i++) { const x = -650 + rnd() * 1300, s = rnd() < .5 ? -1 : 1, z = E + s * (16 + rnd() * 70), h = 3 + rnd() * 4; v.push([cil(.2, .3, h * .45, 5), '#5b4330', x, h * .22, z], [cil(0, h * .38, h * .9, 7), rnd() < .5 ? '#2f6b34' : '#3f7d3a', x, h * .45 + h * .42, z]); }
  for (let i = 0; i < 26; i++) { const x = -650 + i * 52 + rnd() * 20, s = i % 2 ? 1 : -1, r = 40 + rnd() * 50; v.push([bola(r, 1, .32 + rnd() * .2, 1), i % 3 ? '#4f7f3f' : '#5d8a48', x, -2, E + s * (120 + rnd() * 80)]); }
  // placas da rodovia
  const placa = (txt, sub, cor, x, y, z, ry, w) => { const tex = this.textura(512, 160, (q, W, H) => { q.fillStyle = cor; q.fillRect(0, 0, W, H); q.strokeStyle = '#fff'; q.lineWidth = 8; q.strokeRect(8, 8, W - 16, H - 16); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '900 54px Arial'; q.fillText(txt, W / 2, sub ? 72 : 98, W - 40); if (sub) { q.font = '700 38px Arial'; q.fillText(sub, W / 2, 128, W - 40); } }); const m = new T.Mesh(this.guardar(new T.PlaneGeometry(w || 8, (w || 8) * 160 / 512)), this.guardar(new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }))); m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m; };
  for (const x of [-300, 40, 380]) { placa(A.estadio ? A.estadio.toUpperCase() : 'ESTÁDIO', 'SIGA EM FRENTE →', '#1b6b3a', x, 6.4, E - 12.5, 0, 9); v.push([cil(.12, .12, 5.6, 6), '#8b97a1', x - 3.6, 2.8, E - 12.5], [cil(.12, .12, 5.6, 6), '#8b97a1', x + 3.6, 2.8, E - 12.5]); }
  placa('CENTRO DE TREINAMENTO', B.nome.toUpperCase(), escuro(K.FORA.camisa), LUGAR.ct, 8.4, -12.9, 0, 16);
  placa('GRANDE HOTEL', '★ ★ ★ ★', '#7a5a33', LUGAR.hotel, 19, -13.9, 0, 14);
  // aeroporto: pista com marcas, pátio, terminal de vidro, torre e cerca da torcida
  const P = LUGAR.pista; V.mPista = chao(760, 46, '#2f3337', 0, P, -.03); V.mPatio = chao(260, 60, '#9a9d9f', -10, LUGAR.patio + 6, -.02); V.mLiga = chao(18, 60, '#9a9d9f', -120, (P + LUGAR.patio) / 2, -.025);
  for (let x = -370; x < 370; x += 30) v.push([caixa(14, .02, .7), '#f4f4f0', x, 0, P]); for (const s of [-1, 1]) v.push([caixa(760, .02, .6), '#f4f4f0', 0, 0, P + s * 21.5]); for (let k = 0; k < 8; k++) for (const x of [-355, 355]) v.push([caixa(18, .02, 1.6), '#f4f4f0', x, 0, P - 15 + k * 4.3]);
  V.mTorcida = chao(150, 26, '#b4b8bb', -10, -502, -.015); v.push([caixa(150, 15, 22), '#6f8aa0', -10, 7.5, -478], [caixa(150, 1.2, 23), '#dfe4e8', -10, 15.2, -478], [caixa(150, 1, 23), '#dfe4e8', -10, .5, -478]); for (let x = -82; x < 64; x += 6) v.push([caixa(.3, 14, .2), '#dfe4e8', x, 7.5, -489.1]);
  v.push([cil(2.2, 2.8, 30, 10), '#d9dde0', 92, 15, -470], [cil(5, 4, 4.4, 10), '#5b7f9a', 92, 32, -470], [cil(5.4, 5.4, .6, 10), '#dfe4e8', 92, 34.5, -470]);
  for (let x = -60; x <= 40; x += 2.5) v.push([cil(.05, .05, 1.6, 5), '#59636b', x, .8, LUGAR.cerca]); v.push([caixa(100, .08, .06), '#59636b', -10, 1.55, LUGAR.cerca], [caixa(100, 1.4, .02), '#7a858d', -10, .75, LUGAR.cerca]);
  g.add(new T.Mesh(this.juntar(v), this.mCorpo));
  // placa do terminal
  placa('AEROPORTO INTERNACIONAL', 'EMBARQUE · DESEMBARQUE', NAVY, -10, 17.6, -489.4, PI, 30);
  // o avião da Bemtevi: fuselagem, nariz, cauda, asas enflechadas, motores, trem de pouso e janelas
  const av = new T.Group(), a = [], Y = 3.4, X = q => q.rotateZ(-PI / 2);
  a.push([X(cil(1.9, 1.9, 24, 18)), BR, 0, Y, 0], [bola(1.9, 1.75, 1, 1), BR, 12, Y, 0], [X(cil(1.9, .45, 9, 18)), BR, -16.4, Y + .45, 0, .06]);
  a.push([X(this.guardar(new T.CylinderGeometry(1.93, 1.93, 24, 18, 1, true, 0, PI))), NAVY, 0, Y, 0]); // barriga azul
  for (const s of [-1, 1]) { a.push([caixa(6.4, .32, 15).rotateY(-s * .42), '#dfe3e7', -1.5, Y - 1.1, s * 8.6], [caixa(1.2, 1.3, .2).rotateY(-s * .42), AMAR, -5.6, Y - .4, s * 15.9], [X(cil(.95, .85, 3.8, 14)), NAVY, 1.2, Y - 2.1, s * 5.6], [X(cil(.7, .7, .2, 12)), '#1a1d21', 3.15, Y - 2.1, s * 5.6], [caixa(2.6, .2, 5.6).rotateY(-s * .45), '#dfe3e7', -19, Y + 1.2, s * 2.8]); for (let x = -10; x < 10.5; x += 1.15) a.push([caixa(.42, .36, .06), '#1d2a38', x, Y + .55, s * 1.86]); a.push([caixa(.9, 1.6, .06), '#c9ced2', 9.2, Y - .05, s * 1.88]); }
  a.push([caixa(3.6, 6.4, .32), AMAR, -19.4, Y + 4.2, 0, .5], [caixa(2.2, .5, .34), NAVY, -20.6, Y + 6.6, 0, .5], [caixa(1.3, .6, 2.6), '#1d2a38', 13.6, Y + .75, 0, -.4]);
  for (const [x, z] of [[10, 0], [-1.2, -2.6], [-1.2, 2.6]]) a.push([cil(.13, .13, 1.6, 6), '#9aa3aa', x, 1.25, z], [deitado(cil(.5, .5, .42, 12)), '#15171a', x, .5, z]);
  const pinta = { branco: BR, navy: NAVY, amarelo: AMAR }, mod = this.modelo && this.modelo('aviao', (n, c) => this.guardar(new T.MeshPhongMaterial({ color: new T.Color(pinta[n] || c), shininess: n === 'vidro' ? 90 : n === 'pneu' ? 4 : 36, specular: n === 'vidro' ? 0x8899aa : 0x2a2a2a }))); // modelo feito no Blender (lib/modelos-blender.py)
  if (mod) { mod.traverse(o => { o.castShadow = true; }); av.add(mod); } else av.add(new T.Mesh(this.juntar(a), this.mCorpo));
  const tl = this.textura(1024, 96, (q, W, H) => { q.clearRect(0, 0, W, H); q.fillStyle = NAVY; q.font = 'italic 900 70px Arial'; q.textBaseline = 'middle'; q.fillText('Bem-te-vi', 120, H / 2); const lt = 146 + q.measureText('Bem-te-vi').width; q.fillStyle = AMAR; q.beginPath(); q.ellipse(60, H / 2, 40, 26, -.3, 0, PI * 2); q.fill(); q.fillStyle = NAVY; q.beginPath(); q.arc(78, H / 2 - 8, 6, 0, PI * 2); q.fill(); q.font = '700 34px Arial'; q.fillText('LINHAS AÉREAS', lt, H / 2 + 6); });
  for (const s of [-1, 1]) { const m = new T.Mesh(this.guardar(new T.PlaneGeometry(12, 1.12)), this.guardar(new T.MeshBasicMaterial({ map: tl, transparent: true, side: T.FrontSide }))); m.position.set(-1.5, Y - .2, s * 1.95); if (s < 0) m.rotation.y = PI; av.add(m); }
  V.aviao = av; g.add(av);
  // escada de embarque encostada na porta da frente, do lado do terminal (+z)
  const es = []; for (let k = 0; k < 10; k++) es.push([caixa(1.3, .14, .42), '#c9ced2', 0, .3 + k * .29, 2.9 - k * .33]); es.push([caixa(.08, 1, 3.6).rotateX(-.72), '#7d878e', -.66, 2.2, 1.4], [caixa(.08, 1, 3.6).rotateX(-.72), '#7d878e', .66, 2.2, 1.4], [caixa(1.8, .8, 4.2), NAVY, 0, .4, 1.6]);
  V.escada = new T.Mesh(this.juntar(es), this.mCorpo); g.add(V.escada);
  // ônibus do clube (o mesmo modelo da chegada) e carros na rodovia
  V.bus = this.montarOnibus('FORA'); g.add(V.bus);
  for (let i = 0; i < 7; i++) { const c = ['#c23b32', '#e8e8e8', '#2a5aa0', '#202326', '#9aa3aa', '#d9a21b', '#386b4a'][i], m = new T.Mesh(this.juntar([[caixa(4.2, .9, 1.8), c, 0, .75, 0], [caixa(2.3, .7, 1.7), '#1d2a38', -.3, 1.5, 0], [deitado(cil(.36, .36, 1.9, 10)), '#121416', 1.3, .36, 0], [deitado(cil(.36, .36, 1.9, 10)), '#121416', -1.3, .36, 0]]), this.mCorpo); const ida = i % 2 === 0; V.carros.push({ m, x: -400 + i * 120, v: ida ? 26 + i : -(24 + i), z: E + (ida ? 3.6 : -3.6) }); m.rotation.y = ida ? 0 : PI; g.add(m); }
  // bandeiras e faixas da torcida (posições escolhidas em cada cena)
  const bandeira = (c1, c2) => { const m = new T.Group(), p = new T.Mesh(this.juntar([[cil(.025, .025, 2.4, 5), '#d9d4c8', 0, 1.2, 0]]), this.mCorpo), pano = new T.Mesh(this.juntar([[new T.BoxGeometry(1.3, .85, .02, 1, 3, 1), (x, y) => (y > .14 || y < -.14) ? c1 : c2, .65, 0, 0]]), this.mCorpo); pano.position.y = 2.0; m.add(p, pano); m.visible = false; g.add(m); return { m, pano }; };
  for (let i = 0; i < 10; i++) V.bands.push(bandeira(i < 8 ? K.FORA.camisa : K.CASA.camisa, i < 8 ? K.FORA.detalhe : K.CASA.detalhe));
  V.faixa = (i, txt, c1, c2, x, y, z, ry) => { let f = V.faixas[i]; if (!f) { const mat = this.guardar(new T.MeshLambertMaterial()), geo = this.guardar(new T.PlaneGeometry(5.2, 1)), tras = new T.Mesh(geo, mat); f = V.faixas[i] = new T.Mesh(geo, mat); tras.rotation.y = PI; f.add(tras); f.material = mat; g.add(f); } /* frente e verso: o texto não sai espelhado */ const tex = this.textura(512, 100, (q, W, H) => { q.fillStyle = c1; q.fillRect(0, 0, W, H); q.fillStyle = c2; q.fillRect(0, 0, W, 10); q.fillRect(0, H - 10, W, 10); q.fillStyle = c2; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 50px Arial'; q.fillText(txt, W / 2, H / 2 + 2, W - 24); }); if (f.material.map) f.material.map.dispose(); f.material.map = tex; f.material.needsUpdate = true; f.position.set(x, y, z); f.rotation.y = ry || 0; f.visible = true; f.ph = i * 1.7; };
  V.bandeira = (i, x, z, ry) => { const b = V.bands[i]; b.m.visible = true; b.m.position.set(x, 0, z); b.m.rotation.y = ry || 0; };
  V.limpar = () => { V.faixas.forEach(f => f.visible = false); V.bands.forEach(b => b.m.visible = false); V.escada.visible = false; V.aviao.visible = false; V.bus.visible = false; };
  V.mostrar = sim => { g.visible = sim; ceu.visible = sim; if (!sim) V.limpar(); };
  let t = 0; V.anda = dt => { t += dt; ceu.position.copy(this.cam.position); for (const [i, b] of V.bands.entries()) if (b.m.visible) { b.pano.rotation.y = Math.sin(t * 3.1 + i) * .45; b.m.rotation.z = Math.sin(t * 2.2 + i * 2) * .22; b.m.position.y = 1.2 + Math.abs(Math.sin(t * 3 + i)) * .15; } for (const f of V.faixas) if (f.visible) f.position.y += Math.sin(t * 5 + f.ph) * .004; for (const c of V.carros) { c.x += c.v * dt; if (c.x > 620) c.x -= 1240; if (c.x < -620) c.x += 1240; c.m.position.set(c.x, 0, c.z); } const d = V.bus.userData; if (d.rodas && V.bus.visible) for (const m of d.rodas) m.rotation.z = -V.bus.position.x / .5 * (m.rotation.y ? -1 : 1); };
  g.visible = false; this.s.add(g); V.limpar(); return this.vg = V;
};
})(window);
