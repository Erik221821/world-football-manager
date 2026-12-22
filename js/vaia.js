/* VAIA: cada torcida vaia o time adversário quando ele prende a bola, ataca, chuta, faz falta ou cobra. Só conta, sem tela nem som. */
(function (raiz) {
'use strict';
const OUTRO = { CASA: 'FORA', FORA: 'CASA' }, FORCA = { FALTA: .95, PENALTI: 1, ESCANTEIO: .8, COBRANCA_FALTA: .75, FINALIZACAO: .8, TIRO_META: .35, LATERAL: .3, SUBSTITUICAO: .5, CONFUSAO: 1 };
class Vaia {
  constructor() { this.v = { CASA: 0, FORA: 0 }; this.t = 0; this.com = 0; this.lado = null; this.pico = { CASA: 0, FORA: 0 }; this.forca = { CASA: 0, FORA: 0 }; this.ult = null; }
  evento(e) { // lance que revolta uma das torcidas
    if (!e.time) return; const contra = OUTRO[e.time]; if (e.tipo === 'CARTAO') { this.pico[e.time] = 2.6; this.forca[e.time] = .9; return; } // cartão para o meu time: vaia o juiz
    if (e.tipo === 'GOL') { this.pico = { CASA: 0, FORA: 0 }; return; } const f = FORCA[e.tipo]; if (f) { this.pico[contra] = e.tipo === 'FALTA' ? 3 : 2; this.forca[contra] = f; }
  }
  passo(co, dt) { // co = { posse, bola, evento }
    this.t += dt; if (co.posse !== this.lado) { this.lado = co.posse; this.com = 0; } else this.com += dt; const e = co.evento || {}, calma = ['GOL', 'REPLAY', 'SAIDA', 'TITULO'].includes(e.tipo); if (e !== this.ult) { this.ult = e; if (['PENALTI', 'ESCANTEIO', 'COBRANCA_FALTA'].includes(e.tipo)) this.evento(e); }
    for (const L of ['CASA', 'FORA']) { this.pico[L] -= dt; const r = OUTRO[L]; let alvo = 0; if (!calma && co.posse === r && this.com > 1) { const av = r === 'CASA' ? co.bola.x / 105 : 1 - co.bola.x / 105, onda = .5 + .5 * Math.sin(this.t * .55 + (L === 'CASA' ? 0 : 2)); alvo = (.22 + Math.max(0, av - .35) * .85) * (.35 + .65 * onda); } if (!calma && this.pico[L] > 0) alvo = Math.max(alvo, this.forca[L]); this.v[L] += (alvo - this.v[L]) * Math.min(1, dt * (alvo > this.v[L] ? 4.5 : 1.6)); } return this.v;
  }
}
raiz.WFM.Vaia = Vaia; if (typeof module !== 'undefined' && module.exports) module.exports = Vaia;
})(typeof window !== 'undefined' ? window : globalThis);
