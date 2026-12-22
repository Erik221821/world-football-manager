/* BOLA VIVA (só no desenho): curva nos chutes a gol, giro de efeito, sombra macia no chão quando o aparelho está sem sombras e
   respingo d'água quando ela quica no gramado molhado. A simulação (motor, arcade e replay) não muda: a curva sai do pé e termina
   exatamente no caminho de verdade, na linha do gol, onde o goleiro defende e a rede balança. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM; if (!T || !WF.Leitor3D) return;
const L3 = WF.Leitor3D.prototype, lim = (v, a, b) => v < a ? a : v > b ? b : v;
L3.sombraDaBola = function () { // círculo escuro e macio, desenhado uma vez
  if (this.sBola) return this.sBola; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(.55, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const tx = this.guardar(new T.CanvasTexture(c)), m = new T.Mesh(this.guardar(new T.PlaneGeometry(.62, .62)), this.guardar(new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 2; this.s.add(m); return this.sBola = m;
};
L3.bolaViva = function (B, dt) {
  const m = this.bola, V = this.bv || (this.bv = { x: B.x, y: B.y, z: B.z || 0, vx: 0, vy: 0, vz: 0, c: null, n: 0 }), z = B.z || 0;
  if (!(dt > 0) || dt > .2) { V.x = B.x; V.y = B.y; V.z = z; V.c = null; }
  else { // velocidade medida pelo próprio desenho: vale para a simulação, o jogo controlado e o replay
    const vx = (B.x - V.x) / dt, vy = (B.y - V.y) / dt, vz = (z - V.z) / dt, v = Math.hypot(vx, vy), antes = Math.hypot(V.vx, V.vy), troca = Math.hypot(vx - V.vx, vy - V.vy);
    if (Math.hypot(B.x - V.x, B.y - V.y) > 6) V.c = null; // corte de câmera ou bola reposta: nada de curva
    else if (troca > 5 && v > 13 && (v > antes + 3 || !V.c)) { // chute: se vai para o gol, ganha efeito
      const ux = vx / v, uy = vy / v, gx = ux > 0 ? 105 : 0, S = (gx - B.x) / ux, yl = B.y + uy * S;
      if (Math.abs(ux) > .35 && S > 9 && S < 45 && Math.abs(yl - 34) < 14) { V.n++; const lado = (V.n * 7 + Math.round(B.x * 3)) % 2 ? 1 : -1, forte = v > 27; V.c = { x0: B.x, y0: B.y, ux, uy, S, A: lado * Math.min(forte ? .7 : 1.5, S * (forte ? .025 : .055)), k: 1, ang: Math.atan2(vy, vx) }; }
      else V.c = null;
    } else if (V.c) { const C = V.c; if (v > 4 && Math.abs(Math.atan2(Math.sin(Math.atan2(vy, vx) - C.ang), Math.cos(Math.atan2(vy, vx) - C.ang))) > .2 || v < 4) C.solta = true; } // alguém tocou ou a bola parou: a curva se desfaz
    // quique no gramado molhado: respingo
    if (this.molhado && this.faisca && V.vz < -2.5 && vz > -.5 && z < .35) { const p = m.position; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + Math.random(), r = 1.2 + Math.random() * 1.4; this.faisca(p.x, .05, p.z, Math.cos(a) * r + vx * .08, 1.4 + Math.random() * 1.2, Math.sin(a) * r + vy * .08); } }
    V.x = B.x; V.y = B.y; V.z = z; V.vx = vx; V.vy = vy; V.vz = vz;
  }
  const C = V.c; if (C) { // curva: deslocamento de lado que nasce no pé e some na linha do gol (seno da fração do caminho)
    const f = lim(((B.x - C.x0) * C.ux + (B.y - C.y0) * C.uy) / C.S, 0, 1); if (C.solta || f >= 1) C.k -= Math.min(C.k, dt * 7); const o = C.A * Math.sin(Math.PI * f) * C.k;
    m.position.x += -C.uy * o; m.position.z += C.ux * o; m.rotation.y += Math.sign(C.A) * dt * 22 * C.k; if (C.k <= 0) V.c = null; }
  const S = this.sombraDaBola(), sem = !(this.sol && this.sol.castShadow); S.visible = sem && m.visible !== false; // com sombra de verdade ligada, ela já aparece
  if (S.visible) { const h = Math.max(0, m.position.y - .155), e = 1 + h * .22; S.position.set(m.position.x + h * .18, .025, m.position.z + h * .1); S.scale.set(e, e, e); S.material.opacity = lim(.85 / (1 + h * .7), .12, .85); }
};
// respingo: usa as mesmas partículas da chuva do leitor (leitor3d.js, vivo)
L3.faisca = function (x, y, z, vx, vy, vz) { const F = this.fx; if (F && F.solta) F.solta(x, y, z, vx, vy, vz, .4, .15, '#e3eef7', .6, .35, -9); };
})(window);
