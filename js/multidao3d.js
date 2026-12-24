/* MULTIDÃO: gente andando na cidade do mundo aberto. Cada parte do corpo (tronco, coxa, canela, braço, cabeça...) é desenhada uma vez só
   para todas as pessoas, então cabem centenas na rua sem pesar. WF.Multidao.criar(cena, max) → { poe(pessoa), comeca(), termina(), fechar() }
   pessoa = { x, y, z, dir, vel, f (fase do passo), cor, calca, pele, cabelo, longo, alt (altura), acena } */
(function (W) {
'use strict';
const T = W.THREE, WF = W.WFM; if (!T || !WF || !WF.Veiculos3D) return;
const PI = Math.PI, E = 1.34, mix = (a, b, k) => a + (b - a) * k; let G = null;
function partes() { // medidas em metros, iguais às do boneco do jogo
  if (G) return G; const Obra = WF.Veiculos3D.Obra, B = '#ffffff', caps = (r, h, n) => new T.CapsuleGeometry(r, h, 3, n || 8), um = f => { const o = new Obra(); f(o); return o.fechar(E).X; };
  G = {
    tronco: um(o => { o.pele('X', B, (u, v) => { const y = mix(.02, .56, u), r = [.125, .118, .128, .15, .16, .135, .055][Math.round(u * 6)] || .12, w = [.165, .152, .165, .19, .2, .17, .06][Math.round(u * 6)] || .15; return [Math.cos(v) * r, y, Math.sin(v) * w]; }, 6, 12, [0, 1], [0, PI * 2], 0, (u, p) => [0, p[1] - (u > .9 ? .2 : 0), 0]); }),
    quadril: um(o => { o.elip('X', B, 0, .01, 0, .125, .11, .165, 0, 10); }),
    cabeca: um(o => { o.elip('X', B, 0, .77, 0, .098, .122, .085, 0, 12); o.elip('X', B, .092, .755, 0, .022, .022, .016, 0, 6); o.por('X', B, new T.CylinderGeometry(.048, .056, .13, 8), 0, .61, 0); for (const s of [-1, 1]) { o.elip('X', B, -.005, .765, s * .086, .02, .03, .012, 0, 6); o.elip('X', '#1c1c1e', .086, .785, s * .034, .012, .011, .014, 0, 6); } }),
    curto: um(o => { o.por('X', B, new T.SphereGeometry(1, 12, 6, 0, PI * 2, 0, PI * .5).scale(.112, .115, .097), -.012, .8, 0, 0, 0, .28); }),
    longo: um(o => { o.por('X', B, new T.SphereGeometry(1, 12, 6, 0, PI * 2, 0, PI * .5).scale(.116, .12, .102), -.012, .8, 0, 0, 0, .3); o.elip('X', B, -.075, .68, 0, .055, .17, .1, -.08, 10); }),
    coxa: um(o => { o.por('X', B, caps(.073, .3), 0, -.21, 0); }),
    canela: um(o => { o.por('X', B, caps(.055, .27), 0, -.17, 0); o.elip('X', '#26282c', .05, -.37, 0, .135, .045, .05, 0, 8); }),
    braco: um(o => { o.por('X', B, caps(.05, .2), 0, -.13, 0); }),
    ante: um(o => { o.por('X', B, caps(.036, .2, 7), 0, -.12, 0); o.elip('X', B, 0, -.285, 0, .035, .055, .025, 0, 7); }),
    // quem pilota ao longe: sentado, braços no guidão e capacete
    piloto: um(o => { o.tubo('X', B, [0, 0, 0], [.16, .5, 0], .15, .19, 10); for (const s of [-1, 1]) { o.tubo('X', B, [.17, .46, s * .19], [.42, .3, s * .28], .05); o.tubo('X', '#8a6a55', [.42, .3, s * .28], [.68, .24, s * .27], .036); } }),
    pilotoR: um(o => { for (const s of [-1, 1]) { o.tubo('X', '#23262c', [0, 0, s * .1], [.36, -.06, s * .19], .075, .065); o.tubo('X', '#23262c', [.36, -.06, s * .19], [.08, -.42, s * .2], .06, .045); o.elip('X', '#17181b', .13, -.45, s * .2, .13, .045, .05, 0, 8); o.elip('X', '#17181b', .7, .23, s * .27, .045, .045, .04, 0, 7); } o.elip('X', '#17191d', 0, 0, 0, .15, .1, .16, 0, 10); o.elip('X', '#20242b', .23, .7, 0, .145, .15, .125, 0, 14); o.elip('X', '#9fc0d6', .3, .7, 0, .09, .055, .1, 0, 10); })
  }; return G;
}
function criar(cena, max) {
  const g = partes(), mat = new T.MeshLambertMaterial({ vertexColors: true }), I = {}, n = {}, dobro = { coxa: 2, canela: 2, braco: 2, ante: 2 }; for (const k in g) { const x = new T.InstancedMesh(g[k], mat, max * (dobro[k] || 1)); x.frustumCulled = false; x.castShadow = !['ante', 'curto', 'longo'].includes(k); x.count = 0; x.visible = false; cena.add(x); I[k] = x; n[k] = 0; }
  const cores = {}, c = h => cores[h] || (cores[h] = new T.Color(h)); let C = 1, S = 0;
  const mete = (k, x, y, z, a, cor, e, ab) => { const i = n[k]; if (i >= I[k].instanceMatrix.count) return; n[k]++; const m = I[k].instanceMatrix.array, o = i * 16, ca = Math.cos(a) * e, sa = Math.sin(a) * e, b = ab || 0; m[o] = ca * C; m[o + 1] = sa; m[o + 2] = ca * S; m[o + 3] = 0; m[o + 4] = -sa * C - b * S; m[o + 5] = ca; m[o + 6] = -sa * S + b * C; m[o + 7] = 0; m[o + 8] = -S * e; m[o + 9] = 0; m[o + 10] = C * e; m[o + 11] = 0; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1; I[k].setColorAt(i, c(cor)); };
  return {
    comeca() { for (const k in n) n[k] = 0; },
    poe(p) { const e = p.alt || 1, u = E * e, v = p.vel || 0, w = Math.min(1, v / 1.1), corre = Math.max(0, Math.min(1, (v - 3) / 2.5)), f = p.f || 0; C = Math.cos(p.dir); S = Math.sin(p.dir);
      const yq = p.y + (.9 - .025 * w + Math.abs(Math.sin(f)) * (.03 + .05 * corre) * w) * u, inc = -(.04 * w + .17 * corre), ps = (fx, fy, fz) => [p.x + (fx * C - fz * S) * u, yq + fy * u, p.z + (fx * S + fz * C) * u];
      mete('quadril', p.x, yq, p.z, 0, p.calca, e); mete('tronco', p.x, yq, p.z, inc, p.cor, e); mete('cabeca', p.x, yq, p.z, inc * .8, p.pele, e); mete(p.longo ? 'longo' : 'curto', p.x, yq, p.z, inc * .8, p.cabelo, e);
      for (const s of [-1, 1]) { const q = f + (s > 0 ? PI : 0), sn = Math.sin(q), a = sn * (.42 + .38 * corre) * w + .06 * corre, j = -(Math.max(0, Math.cos(q)) * (.75 + .85 * corre) * w + .06 + .15 * corre), h = ps(0, -.02, s * .088); mete('coxa', h[0], h[1], h[2], a, p.calca, e); const kx = Math.sin(a) * .43, ky = -Math.cos(a) * .43, k = ps(kx, ky - .02, s * .088); mete('canela', k[0], k[1], k[2], a + j, p.saia ? p.pele : p.calca, e);
        let b = -sn * (.42 + .45 * corre) * w, d = .22 + 1.15 * corre, ab = s * .09; if (p.acena && s > 0) { b = 2.5 + Math.sin(p.f2 || 0) * .22; d = .35; ab = .1; } else if (p.cel && s > 0) { b = .55; d = 1.75; } const o = ps(Math.sin(-inc) * .5, .505, s * .205); mete('braco', o[0], o[1], o[2], b, p.cor, e, ab); const m = ps(Math.sin(-inc) * .5 + Math.sin(b) * .28, .505 - Math.cos(b) * .28, s * .205 + s * .025); mete('ante', m[0], m[1], m[2], b + d, p.pele, e, ab); } },
    piloto(M, seat, cor) { for (const [k, x] of [['piloto', cor], ['pilotoR', '#ffffff']]) { const i = n[k]; if (i >= max) return; n[k]++; this.m = this.m || new T.Matrix4(); this.m.makeTranslation(seat.x, seat.y + .06, seat.z).premultiply(M); I[k].setMatrixAt(i, this.m); I[k].setColorAt(i, c(x)); } },
    termina() { for (const k in n) { const x = I[k]; x.count = n[k]; x.visible = n[k] > 0; if (n[k]) { x.instanceMatrix.needsUpdate = true; x.instanceColor.needsUpdate = true; } } },
    fechar() { for (const k in I) { cena.remove(I[k]); I[k].dispose(); I[k].geometry.dispose(); } mat.dispose(); }
  };
}
WF.Multidao = { criar };
})(window);
