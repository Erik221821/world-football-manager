/* GOLEIRO: decide para onde as luvas vão em cada chute. Na defesa, a mão encontra a bola; no gol, ele cai longe dela.
   Usado pelo jogo no controle, pela coreografia e pelos pênaltis. Medidas em metros. */
(function (raiz) {
'use strict';
const ALCANCE = 2.7, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); // dos pés às luvas, com os braços esticados
const Goleiro = {
  ALCANCE,
  // gy = onde o goleiro está; y, z = onde a bola cruza a linha dele; salva = defendeu; lado = -1, 0 ou 1 quando o canto já foi escolhido
  plano(gy, y, z, salva, lado) {
    const dy = y - gy; z = clamp(z, .12, 2.6);
    if (salva) return Math.abs(dy) < .6 ? { gy, y, z, s: 1, parado: true } : { gy, y, z, s: Math.sign(dy) };
    let s = lado === undefined ? (Math.abs(dy) > .55 ? Math.sign(dy) : -Math.sign(dy || 1)) : lado; if (s && lado !== undefined && s === Math.sign(dy) && Math.abs(dy) <= 1.5) s = -s; // bola no corpo: ele cai para o outro lado
    if (s === 0) { if (Math.abs(dy) > 1) return { gy, y: gy, z: 1.1, s: 1, parado: true }; s = dy > 0 ? -1 : 1; }
    if (s === Math.sign(dy) && Math.abs(dy) > 1.5) return { gy, y: gy + s * Math.max(.9, Math.abs(dy) - .75), z: z > 1.2 ? z - .75 : z + .7, s, tarde: 1 }; // foi no canto certo e não chegou
    if (lado === undefined && Math.abs(dy) > .55) { s = Math.sign(dy); return { gy, y: gy + s * Math.max(0, Math.abs(dy) - .9), z: z > 1.2 ? z - .6 : z + .5, s, tarde: 1 }; } // caiu para o lado certo, mas não alcançou
    return { gy, y: gy + s * 3.1, z: .8, s };
  },
  corpo(p) { // pés, inclinação e altura do salto para as luvas chegarem ao ponto do plano
    if (p.parado) return { y: p.y, ang: 0, sobe: 0 };
    const ang = clamp(Math.max(Math.acos(Math.min(1, p.z / ALCANCE)), Math.asin(clamp((Math.abs(p.y - p.gy) - .6) / ALCANCE, 0, 1))), .5, 1.46);
    return { y: p.y - p.s * ALCANCE * Math.sin(ang), ang, sobe: Math.max(0, p.z - ALCANCE * Math.cos(ang)) };
  }
};
raiz.WFM.Goleiro = Goleiro;
if (typeof module !== 'undefined' && module.exports) module.exports = Goleiro;
})(typeof window !== 'undefined' ? window : globalThis);
