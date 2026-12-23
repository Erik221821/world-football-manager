/* TORCIDA ORGANIZADA 3D: a bateria pulando no ritmo no meio da organizada, faixas com os nomes das organizadas (todos
   inventados para o jogo), o alambrado e as cadeiras vazias que isolam os visitantes no canto deles, e o bandeirão da casa
   passando por cima da torcida antes do jogo e depois de cada gol do time da casa. Apagar este arquivo não quebra nada. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM, V = WF.Visual; if (!T || !WF.Leitor3D) return;
const Leitor3D = WF.Leitor3D, L3 = Leitor3D.prototype, PI = Math.PI;
const GER = ['Garra {S}', 'Batalhão d{o} {M}', 'Muralha {S}', 'Tribo d{o} {M}', 'Alma {S}', 'Guarda {C}', 'Os de Sempre {S}', 'Coração {S}']; // nomes de faixa inventados
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 99991, 7), suave = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const BAT_CASA = [[0, -4], [0, -2], [0, 0], [0, 2], [0, 4], [1, -3], [1, -1], [1, 1], [1, 3]], BAT_FORA = [[0, .4], [0, .47], [0, .54], [0, .61], [1, .43], [1, .51], [1, .59]]; // [fileira, z ou posição no canto]

Object.assign(L3, {
  vagaBateria(x, z, yy) { // as duas primeiras fileiras no meio da organizada ficam para a bateria (em pé)
    if (Math.round((yy - 1.45) / .95) > 1) return false; if (x < -61 && x > -66 && Math.abs(z) < 5) return true;
    if (this.visita > .3 && x > 52 && z < -34) { const a = -Math.atan2(z + 34, x - 52) / (PI / 2); return a > .36 && a < .65; } return false;
  },
  nomesOrg(L) { // nome principal, o segundo da identidade do clube e um gerado; nunca o de uma organizada de verdade
    const t = this.cfg[L.toLowerCase()].time || {}, I = WF.Identidade, v = []; if (t.organizada) v.push(t.organizada);
    try { if (I && I.organizadas) v.push(...I.organizadas(t), I.troca(GER[hash((t.id || t.nome) + 'faixa') % GER.length], t)); } catch (e) { v.push('Garra ' + (t.sigla || t.nome || '')); }
    return [...new Set(v.filter(Boolean))];
  },
  faixaOrg(txt, X, w, h, x, y, z, ry) { // faixa de pano presa no parapeito
    const tex = this.textura(Math.round(w * 46), Math.round(h * 46), (g, W, H) => { g.fillStyle = X.detalhe; g.fillRect(0, 0, W, H); g.fillStyle = X.camisa; g.fillRect(0, 0, W, H * .14); g.fillRect(0, H * .86, W, H * .14); g.fillStyle = V.contraste(X.detalhe); g.font = `800 ${Math.round(H * .54)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt.toUpperCase(), W / 2, H / 2 + 2, W - 24); });
    const m = new T.Mesh(this.guardar(new T.PlaneGeometry(w, h)), this.material(0xffffff, { map: tex, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; this.s.add(m); return m;
  },
  organizada() { // chamado pelo leitor3d depois das bandeiras, antes de escurecer o estádio à noite
    const fil = this.filas || 14, K = this.kit;
    // faixas: duas a mais na organizada da casa, uma a mais no canto dos visitantes
    const nc = this.nomesOrg('CASA'), kf = Math.min(4, fil - 2); [[nc[1], -12], [nc[2], 12]].forEach(([n, z]) => { if (n) this.faixaOrg(n, K.CASA, 10, 1, -(62 + 1.25 * kf) + .04, 1.45 + .95 * kf - .45, z, PI / 2); });
    if (this.visita > .3) { const nf = this.nomesOrg('FORA'), c = this.canto(3 - .03, .5); if (nf[1]) this.faixaOrg(nf[1], K.FORA, 7, .9, c.x, 1.45 + .95 * 3 - .45, c.z, c.ry); }
    // bateria: surdo na frente, baqueta na mão; uma malha repetida por time
    const cil = (a, b, h, n) => new T.CylinderGeometry(a, b, h, n || 8), cab = new T.SphereGeometry(.125, 8, 4, 0, PI * 2, 0, 1.45);
    const corpo = X => this.juntar([[cil(.085, .07, .82, 6), '#1d2430', .1, .41], [cil(.085, .07, .82, 6), '#1d2430', -.1, .41], [cil(.19, .16, .62, 8).scale(1, 1, .72), X.camisa, 0, 1.12], [new T.SphereGeometry(.115, 8, 6), '#c58a62', 0, 1.56], [cab, '#1d1611', 0, 1.585],
      [cil(.05, .045, .3, 6).rotateX(-.6), X.camisa, .24, 1.25, .08], [cil(.05, .045, .3, 6).rotateX(-.6), X.camisa, -.24, 1.25, .08], [cil(.042, .038, .28, 6).rotateX(-1.35), '#c58a62', .22, 1.08, .25], [cil(.042, .038, .28, 6).rotateX(-1.35), '#c58a62', -.22, 1.08, .25],
      [cil(.25, .25, .36, 14), X.detalhe, 0, .92, .45], [cil(.258, .258, .03, 14), X.camisa, 0, .75, .45], [cil(.258, .258, .03, 14), X.camisa, 0, 1.1, .45], [cil(.252, .252, .01, 14), '#efeadd', 0, 1.12, .45], [cil(.012, .012, .36, 4).rotateX(-1), '#e2cf9f', .12, 1.2, .36], [cil(.012, .012, .36, 4).rotateX(-1), '#e2cf9f', -.12, 1.2, .36]]);
    this.bateria = []; const mat = this.material(0xffffff, { vertexColors: true });
    for (const L of ['CASA', 'FORA']) { if (L === 'FORA' && this.visita <= .3) continue;
      const pos = L === 'CASA' ? BAT_CASA.map(([k, z], i) => [-(62.62 + 1.25 * k), 1.45 + .95 * k, z, PI / 2, i * .21]) : BAT_FORA.map(([k, a], i) => { const c = this.canto(k + .5, a); return [c.x, 1.45 + .95 * k, c.z, c.ry, i * .23]; });
      const m = new T.InstancedMesh(corpo(K[L]), mat, pos.length); m.frustumCulled = false; this.s.add(m); this.bateria.push({ m, L, pos }); }
    this.baterias(0, { CASA: .3, FORA: .3 });
    // alambrado entre os visitantes e a torcida da casa
    if (this.visita > .02) { const E = 2 + 26 * this.visita, D = fil * 1.25, yt = 1.45 + .95 * (fil - 1), P = [], U = [], q = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) { P.push(p[0], p[1], p[2]); U.push(p[3], p[4]); } };
      const lado = (f, z0) => q(f(0, 1.2, z0), f(0, 3.9, z0), f(D, yt + 2.5, z0), f(D, yt - .2, z0)); // de baixo na frente até o alto da arquibancada
      lado((o, y) => [62 + o, y, -34 + E, o * 1.6, y * 1.6]); lado((o, y) => [52 - E, y, -44 - o, o * 1.6, y * 1.6]);
      const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
      const tex = this.textura(64, 64, (c, w) => { c.clearRect(0, 0, w, w); c.strokeStyle = 'rgba(205,212,220,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, w); c.moveTo(w, 0); c.lineTo(0, w); c.stroke(); c.lineWidth = 6; c.strokeRect(0, 0, w, w); }); tex.wrapS = tex.wrapT = T.RepeatWrapping;
      this.s.add(new T.Mesh(g, this.material(0xffffff, { map: tex, transparent: true, side: T.DoubleSide, forceSinglePass: true, depthWrite: false, alphaTest: .05 }))); }
    // bandeirão da casa que passa de mão em mão pela arquibancada de lá
    { const X = K.CASA, t = this.cfg.casa.time, nome = (nc[0] || t.nome || '').toUpperCase(), elev = Math.atan2(.95, 1.25), Lb = Math.min(fil, 12) * Math.hypot(1.25, .95) - 1.6, W = 26;
      const tex = this.textura(1024, 400, (g, w, h) => { g.fillStyle = X.camisa; g.fillRect(0, 0, w, h); g.fillStyle = X.detalhe; for (let i = -4; i < 14; i++) { g.beginPath(); g.moveTo(i * 90, h); g.lineTo(i * 90 + 45, h); g.lineTo(i * 90 + 45 + h * .5, 0); g.lineTo(i * 90 + h * .5, 0); g.fill(); }
        g.fillStyle = X.camisa; g.fillRect(40, h * .26, w - 80, h * .48); g.fillStyle = V.contraste(X.camisa); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 118px Arial'; g.fillText(nome, w / 2, h / 2 + 6, w - 120); });
      const geo = this.guardar(new T.PlaneGeometry(W, Lb, 26, 8)); geo.translate(0, Lb / 2, 0); const mat = this.material(0xffffff, { map: tex, side: T.DoubleSide }), U = this.u;
      mat.onBeforeCompile = q => { q.uniforms.uT = U.uT; q.vertexShader = 'uniform float uT;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += .34 * sin(position.x * .5 - uT * 3.4) + .24 * sin(position.y * .9 + uT * 2.2) + .14 * sin(position.x * 1.7 + position.y * 1.3 - uT * 5.);'); }; // as mãos da torcida empurrando o pano
      const p = new T.Mesh(geo, mat); p.rotation.order = 'YXZ'; p.rotation.x = -(PI / 2 - elev); p.position.set(0, 4.7, -44.9); p.visible = false; this.s.add(p);
      this.passa = { p, t0: null, dur: 16, x0: -38, x1: this.visita > .02 ? Math.min(36, 52 - (2 + 26 * this.visita) - 3 - W / 2) : 36, inicio: false, tg: undefined }; }
  },
  baterias(t, E) { // pulam juntos no compasso; mais alto e mais rápido quando a torcida empolga
    const o = this.oBat = this.oBat || new T.Object3D(); for (const B of this.bateria || []) { const e = E[B.L] === undefined ? .3 : E[B.L], f = 1.05 + e * .75, h = .05 + e * .24;
      B.pos.forEach(([x, y, z, ry, fase], i) => { const ph = t * f * PI * 2 + fase, pulo = Math.pow(Math.max(0, Math.sin(ph)), 1.5) * h; o.position.set(x, y + pulo, z); o.rotation.set(0, ry + Math.sin(ph * .5) * .08, Math.sin(ph) * .03); o.updateMatrix(); B.m.setMatrixAt(i, o.matrix); });
      B.m.instanceMatrix.needsUpdate = true; }
  },
  organizadaViva(co, dt) {
    const t = this.t || 0, e = co.evento || {}; this.baterias(t, co.torcida || { CASA: .3, FORA: .3 });
    const P = this.passa; if (!P) return; const mosaico = (this.panos || []).some(q => q.longe && q.p.visible);
    if (!P.inicio && t > 1.5 && !mosaico) { P.inicio = true; P.t0 = t; } // antes do jogo
    if (this.tGol !== P.tg) { P.tg = this.tGol; if (this.golLado === 'CASA' && e.tipo !== 'REPLAY' && t - this.tGol < 3) P.t0 = this.tGol + 1.5; } // depois do gol da casa
    const q = P.t0 === null ? 2 : (t - P.t0) / P.dur; if (q < 0 || q > 1 || mosaico) { P.p.visible = false; return; }
    const k = suave(Math.min(q * 6, (1 - q) * 6)); P.p.visible = k > .02; P.p.scale.set(Math.max(.02, k), Math.max(.02, k), 1); P.p.position.x = P.x0 + (P.x1 - P.x0) * suave(q); // desenrola, atravessa e enrola
  }
});
Leitor3D.GANCHOS.push(function (co, dt) { this.organizadaViva(co, dt); });
})(window);
