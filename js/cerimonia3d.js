/* CERIMÔNIA 3D: o que só existe antes do jogo. Túnel com o nome do clube, tapete, pedestal com a bola, lona no círculo central e o material do aquecimento. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM, V = WF.Visual; if (!T || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype;
L3.cerimonia = function (nome) {
  if (this.cer) return this.cer; const { caixa, cil } = this.G, k = this.kit.CASA, time = this.cfg.casa.time, g = this.cer = new T.Group(), C = k.camisa, D = k.detalhe, pl = (w, h, map, x, y, z, chao, transp) => { const m = new T.Mesh(this.guardar(new T.PlaneGeometry(w, h)), this.guardar(new T.MeshLambertMaterial({ map, transparent: !!transp, side: T.DoubleSide }))); m.position.set(x, y, z); if (chao) { m.rotation.x = -Math.PI / 2; m.receiveShadow = true; } g.add(m); return m; };
  const letreiro = (txt, w, h, fundo) => this.textura(w, h, q => { q.fillStyle = fundo; q.fillRect(0, 0, w, h); q.fillStyle = V.contraste(fundo); q.font = `800 ${Math.round(h * .58)}px Arial`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, w / 2, h * .54, w * .92); });
  // túnel: duas torres, o arco e o corredor escuro por onde os times chegam
  const v = []; for (const l of [-1, 1]) v.push([caixa(.9, 4.6, 1.6), C, l * 3.4, 2.3, 39.4], [caixa(.96, .5, 1.66), D, l * 3.4, 3.2, 39.4], [caixa(.14, 3.8, 9), '#10161d', l * 2.9, 1.9, 44.4], [caixa(.16, .16, 9), '#fff6d8', l * 2.8, 2.9, 44.4]); v.push([caixa(7.7, 1.15, 1.6), C, 0, 4.9, 39.4], [caixa(7.76, .16, 1.66), D, 0, 4.36, 39.4], [caixa(5.9, .14, 9), '#141b23', 0, 3.85, 44.4], [caixa(5.8, .05, 10), '#1a2129', 0, .02, 44]); g.add(new T.Mesh(this.juntar(v), this.mCorpo)); pl(7, .9, letreiro(time.nome.toUpperCase(), 1024, 132, C), 0, 4.94, 38.58); g.children[g.children.length - 1].rotation.y = Math.PI;
  // tapete e pedestal da bola
  const tap = this.textura(128, 1024, (q, w, h) => { q.fillStyle = C; q.fillRect(0, 0, w, h); q.fillStyle = D; q.fillRect(0, 0, 9, h); q.fillRect(w - 9, 0, 9, h); q.globalAlpha = .12; q.fillStyle = '#000'; for (let y = 0; y < h; y += 24) q.fillRect(0, y, w, 8); }); pl(5.4, 25, tap, 0, .025, 26.4, true);
  g.add(this.pedestal = new T.Mesh(this.juntar([[cil(.2, .34, 1.15, 14), '#e9edf0', 1.15, .575, 31], [cil(.26, .2, .1, 14), C, 1.15, 1.18, 31], [cil(.4, .42, .08, 18), '#14181d', 1.15, .04, 31]]), this.mCorpo)); this.pedestal.castShadow = true;
  // lona redonda no centro do campo, com o nome do campeonato
  const lona = new T.Mesh(this.guardar(new T.CircleGeometry(8.6, 48)), this.guardar(new T.MeshLambertMaterial({ map: this.textura(1024, 1024, (q, w) => { const t = nome.toUpperCase().split(' '), m = Math.ceil(t.length / 2), L = t.length > 2 ? [t.slice(0, m).join(' '), t.slice(m).join(' ')] : t; q.fillStyle = '#0f2233'; q.fillRect(0, 0, w, w); q.lineWidth = 34; q.strokeStyle = C; q.beginPath(); q.arc(512, 512, 480, 0, 7); q.stroke(); q.lineWidth = 12; q.strokeStyle = D; q.beginPath(); q.arc(512, 512, 446, 0, 7); q.stroke(); q.fillStyle = '#fff'; q.font = '800 118px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; L.forEach((s, i) => q.fillText(s, 512, 512 + (i - (L.length - 1) / 2) * 140, 800)); q.fillStyle = '#f2b705'; q.fillRect(392, 790, 240, 10); }) }))); lona.rotation.x = -Math.PI / 2; lona.position.y = .03; lona.receiveShadow = true; g.add(this.lona = lona);
  g.visible = false; this.s.add(g); return g;
};
L3.cones = function (lista) { // cones, barreiras e escada do aquecimento: [tipo, x, y]
  if (this.gCones) return this.gCones; const { cil, caixa } = this.G, v = []; for (const [tp, x, y] of lista) { const X = x - 52.5, Z = y - 34; if (tp === 'cone') v.push([cil(.03, .16, .42, 10), '#ff7a1a', X, .22, Z], [cil(.085, .1, .08, 10), '#ffffff', X, .26, Z], [caixa(.4, .03, .4), '#ff7a1a', X, .015, Z]); else if (tp === 'barra') v.push([caixa(.06, .5, .06), '#f2d21b', X, .25, Z - .5], [caixa(.06, .5, .06), '#f2d21b', X, .25, Z + .5], [caixa(.06, .06, 1.1), '#f2d21b', X, .5, Z]); else { v.push([caixa(5, .025, .05), '#111', X, .015, Z - .4], [caixa(5, .025, .05), '#111', X, .015, Z + .4]); for (let i = 0; i <= 10; i++) v.push([caixa(.05, .025, .8), '#f2d21b', X - 2.5 + i * .5, .02, Z]); } }
  const m = this.gCones = new T.Mesh(this.juntar(v), this.mCorpo); m.castShadow = true; this.s.add(m); return m;
};
})(window);
