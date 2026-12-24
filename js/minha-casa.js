/* MINHA CASA (carreira de jogador): os móveis, o preço e o que cada um faz por você. O cenário está em js/casa3d.js.
   Guarda em C.eu.casa = { m: { lugar: nível }, cor, piso }. Save antigo começa com a casa vazia. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, K = WF.Carreira; if (!K) return;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
/* lugar: [ícone, nome, o que faz, [nível 1, 2, 3]], cada nível = [nome, peso do preço, conforto] */
const MOVEIS = {
  sofa: ['🛋️', 'Sofá', 'Ânimo', [['Sofá de dois lugares', .05, 6], ['Sofá grande', .16, 11], ['Sofá de couro', .5, 16]]],
  tv: ['📺', 'TV', 'Ânimo', [['TV simples', .06, 5], ['TV de tela grande', .2, 9], ['Cinema em casa', .7, 14]]],
  cama: ['🛏️', 'Cama', 'Fôlego', [['Cama nova', .06, 6], ['Cama de casal boa', .2, 11], ['Cama de atleta', .6, 16]]],
  mesa: ['🍽️', 'Mesa de jantar', 'Ânimo', [['Mesa pequena', .04, 4], ['Mesa de madeira', .14, 7], ['Mesa de mármore', .45, 10]]],
  banho: ['🧊', 'Recuperação', 'Fôlego', [['Banheira de gelo', .1, 5], ['Bicicleta e esteira', .3, 9], ['Academia particular', .9, 13]]],
  jogo: ['🎮', 'Diversão', 'Ânimo', [['Videogame', .05, 4], ['Mesa de pebolim', .18, 7], ['Mesa de sinuca', .45, 10]]],
  luz: ['💡', 'Iluminação', 'Ânimo', [['Abajur', .02, 2], ['Luminária de chão', .07, 4], ['Luzes coloridas', .22, 6]]],
  planta: ['🪴', 'Plantas', 'Ânimo', [['Vaso pequeno', .02, 2], ['Planta alta', .06, 4], ['Jardim de inverno', .2, 6]]],
  bicho: ['🐕', 'Companheiro', 'Ânimo', [['Gato', .05, 5], ['Cachorro', .08, 7], ['Cachorro e casinha', .2, 9]]]
};
const PAREDES = [['Branco', '#e9e5dc'], ['Azul', '#5f7f9c'], ['Verde', '#7d957c'], ['Terracota', '#b5735a'], ['Grafite', '#4a5058'], ['Cor do clube', '']];
const PISOS = [['Madeira clara', '#c39a68'], ['Madeira escura', '#6b4630'], ['Mármore', '#dcdad5'], ['Cimento', '#8b8f92']];
/* a casa que você comprou na loja muda o tamanho da sala e a vista da janela */
const LUGARES = [['ca_cobertura', 'Cobertura', 'cidade', 3], ['ca_mansao', 'Mansão', 'jardim', 3], ['ca_praia', 'Casa de praia', 'praia', 2], ['ca_fazenda', 'Fazenda', 'campo', 2], ['ca_apto', 'Apartamento perto do CT', 'cidade', 1]];
const casa = C => { const e = C.eu, c = e.casa = e.casa && typeof e.casa === 'object' ? e.casa : {}; c.m = c.m && typeof c.m === 'object' ? c.m : {}; for (const k in c.m) if (!MOVEIS[k] || !(c.m[k] >= 1 && c.m[k] <= 3)) delete c.m[k]; if (!PAREDES[c.cor]) c.cor = 0; if (!PISOS[c.piso]) c.piso = 0; return c; };

Object.assign(K, {
  MOVEIS_EU: MOVEIS, PAREDES_EU: PAREDES, PISOS_EU: PISOS,
  casaEu(C) { return casa(C); },
  ondeMoraEu(C) { const L = C.eu.loja || {}, x = LUGARES.find(l => L[l[0]]); return x ? { k: x[0], nome: x[1], vista: x[2], tam: x[3] } : { k: '', nome: 'Quartinho alugado', vista: 'bairro', tam: 0 }; },
  precoMovel(C, k, n) { const x = MOVEIS[k]; return x && x[3][n - 1] ? Math.max(1, Math.round(this.precoLoja(C, 'ca_apto') * x[3][n - 1][1] * .32)) : 0; },
  confortoEu(C) { const m = casa(C).m, t = this.ondeMoraEu(C).tam * 3; return lim(t + Object.keys(m).reduce((s, k) => s + MOVEIS[k][3][m[k] - 1][2], 0), 0, 100); },
  comprarMovel(C, k) { // compra o próximo nível; devolve o erro em texto, ou nada quando deu certo
    const x = MOVEIS[k], c = casa(C), n = (c.m[k] || 0) + 1; if (!x) return 'Esse móvel não existe.'; if (n > 3) return 'Você já tem o melhor.'; const p = this.precoMovel(C, k, n); if (C.eu.din < p) return `Faltam ${this.dinheiro(p - C.eu.din)}.`; C.eu.din -= p; c.m[k] = n; return '';
  },
  pintarCasa(C, k, i) { const c = casa(C), L = k === 'cor' ? PAREDES : k === 'piso' ? PISOS : null; if (L && L[i]) c[k] = i; return c; },
  efeitoCasa(C) { const m = casa(C).m, q = this.confortoEu(C), f = (m.cama || 0) + (m.banho || 0); return { cond: Math.round(f * .5), moral: q ? Math.round(55 + q * .2) : 0 }; } // fôlego a mais por data e ânimo mínimo
});
const antes = { avancar: K.avancar };
K.avancar = function (C, op) { // dormir bem em casa ajuda um pouco, todas as datas
  const r = antes.avancar.call(this, C, op); if (C.eu) this.cadaEu(C, () => { if (!C.eu.casa) return; const j = this.eu(C), f = this.efeitoCasa(C); if (!j) return; if (f.cond) j.cond = Math.min(100, j.cond + f.cond); if (f.moral) j.moral = Math.max(j.moral, f.moral); }); return r;
};
})(typeof window !== 'undefined' ? window : globalThis);
