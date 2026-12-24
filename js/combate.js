/* COMBATE DO MUNDO ABERTO: regras puras de briga e armas (sem tela). Tom de filme de ação: ninguém sangra nem morre, quem perde cai tonto e some.
   Todas as armas são inventadas. O desenho e os comandos ficam em js/mundo-armas.js; gangues e ladrões em js/gangues.js e js/mundo-gangues.js.
   O que fica no save: E.combate = { armas: [ids], mun: { id: na mochila }, pente: { id: na arma }, atual, nk (nocautes sofridos) }. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, lim = (v, a, b) => Math.min(b, Math.max(a, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
/* tipo: mao (soco e chute), corpo (taco), tiro, lanca (bomba de fumaça), jato (extintor). alc = alcance em unidades do mundo; cad = segundos entre golpes ou tiros;
   pente = quantos tiros cabem; rec = tempo de recarga; caixa = quanto vem na compra; k e km = preço da arma e da munição em relação à base da loja; mao 2 = segura com as duas mãos;
   legal 1 = loja, 0 = só no contato; carro 1 = dá para usar dirigindo */
const ARMAS = {
  punho: { ico: '👊', nome: 'Mãos livres', tipo: 'mao', dano: 9, alc: 2.2, cad: .34, txt: 'Soco, soco, gancho e chute. Aperte J em sequência.' },
  taco: { ico: '🏏', nome: 'Taco de rua', tipo: 'corpo', dano: 24, alc: 2.8, cad: .6, k: .002, legal: 1, txt: 'Do jogo de taco da infância. Derruba com dois golpes.' },
  estilingue: { ico: '🪃', nome: 'Estilingue do Zeca', tipo: 'tiro', dano: 13, alc: 27, cad: .55, pente: 1, rec: .4, caixa: 30, max: 90, k: .0008, km: .0002, espalha: .03, legal: 1, quieto: 1, carro: 1, txt: 'Mamona e pontaria. Quase não faz barulho.' },
  pistola: { ico: '🔫', nome: 'Pipoqueira P9', tipo: 'tiro', dano: 20, alc: 42, cad: .27, pente: 12, rec: 1.1, caixa: 36, max: 180, k: .02, km: .002, espalha: .022, legal: 1, carro: 1, txt: 'Leve e certeira. Serve também na janela do carro.' },
  espingarda: { ico: '💥', nome: 'Trovão 12', tipo: 'tiro', dano: 11, chumbos: 6, alc: 21, cad: .85, pente: 6, rec: 1.7, caixa: 18, max: 60, k: .045, km: .003, espalha: .085, mao: 2, legal: 1, txt: 'De perto não erra. De longe só faz barulho.' },
  metralhadora: { ico: '🎇', nome: 'Matraca M30', tipo: 'tiro', dano: 11, alc: 38, cad: .1, pente: 30, rec: 1.6, caixa: 90, max: 360, k: .12, km: .006, espalha: .05, mao: 2, auto: 1, legal: 0, carro: 1, txt: 'Fala sem parar, igual ao comentarista da TV.' },
  fumaca: { ico: '💨', nome: 'Bomba de fumaça', tipo: 'lanca', dano: 0, alc: 14, cad: 1, caixa: 2, max: 6, k: .003, km: .003, legal: 0, txt: 'Ninguém te enxerga por alguns segundos. Boa para fugir.' },
  extintor: { ico: '🧯', nome: 'Extintor', tipo: 'jato', dano: 2.4, alc: 6.5, cad: .09, caixa: 120, max: 120, k: .0025, km: .001, mao: 2, auto: 1, legal: 1, txt: 'Um jato branco que deixa qualquer valentão tonto.' }
};
const ORDEM = Object.keys(ARMAS);
const ITENS = { kit: { ico: '🩹', nome: 'Kit médico', k: .003, txt: 'Recupera toda a vida.' }, colete: { ico: '🦺', nome: 'Colete reforçado', k: .01, txt: 'Segura a maior parte da pancada até gastar.' } };

function estado(E) { // campos novos com valor padrão: save antigo continua abrindo
  const c = E.combate = E.combate && typeof E.combate === 'object' ? E.combate : {}; c.armas = (Array.isArray(c.armas) ? c.armas : []).filter(a => ARMAS[a]); if (!c.armas.includes('punho')) c.armas.unshift('punho');
  c.mun = c.mun || {}; c.pente = c.pente || {}; if (!c.armas.includes(c.atual)) c.atual = 'punho'; c.nk = c.nk || 0; return c;
}
const usaMun = id => !!(ARMAS[id] && ARMAS[id].caixa);
function dar(E, id, mun) { // ganha a arma (ou só a munição, se já tinha). Devolve quanto de munição entrou
  const c = estado(E), a = ARMAS[id]; if (!a) return 0; if (!c.armas.includes(id)) { c.armas.push(id); c.armas.sort((x, y) => ORDEM.indexOf(x) - ORDEM.indexOf(y)); }
  if (!a.caixa) return 0; const antes = total(E, id), quer = mun === undefined ? a.caixa : mun; c.mun[id] = Math.min(a.max - (c.pente[id] || 0), (c.mun[id] || 0) + quer); recarregar(E, id); return total(E, id) - antes;
}
function tirar(E, id) { const c = estado(E); if (id === 'todas') { c.armas = ['punho']; c.mun = {}; c.pente = {}; c.atual = 'punho'; return true; } if (id === 'punho' || !c.armas.includes(id)) return false; c.armas = c.armas.filter(a => a !== id); delete c.mun[id]; delete c.pente[id]; if (c.atual === id) c.atual = 'punho'; return true; }
function total(E, id) { const c = estado(E); return (c.mun[id] || 0) + (c.pente[id] || 0); }
function recarregar(E, id) { const c = estado(E), a = ARMAS[id]; if (!a || !a.pente) return 0; const falta = a.pente - (c.pente[id] || 0), q = Math.min(falta, c.mun[id] || 0); if (q <= 0) return 0; c.pente[id] = (c.pente[id] || 0) + q; c.mun[id] -= q; return q; }
function gastar(E, id) { // um tiro: true se havia; false = pente vazio
  const c = estado(E), a = ARMAS[id]; if (!a.caixa) return true; const onde = a.pente ? c.pente : c.mun; if (!(onde[id] > 0)) return false; onde[id]--; return true;
}
function trocar(E, passo) { const c = estado(E), i = c.armas.indexOf(c.atual); c.atual = c.armas[(i + (passo || 1) + c.armas.length) % c.armas.length]; return c.atual; }
const preco = (base, k) => Math.max(.001, Math.round(k * base * 1000) / 1000);

/* briga a pé: a sequência soco, soco, gancho, chute. Cada golpe tem a hora em que acerta (bate) e a duração */
const GOLPES = [{ acao: 'soco', golpe: 0, k: 1, bate: .1, dur: .32, emp: 1.5 }, { acao: 'soco', golpe: 1, k: 1.15, bate: .1, dur: .32, emp: 2 }, { acao: 'soco', golpe: 2, k: 1.6, bate: .13, dur: .4, emp: 3.5 }, { acao: 'chutao', golpe: 0, k: 2.2, bate: .19, dur: .55, emp: 7, derruba: 1 }];
const TACADA = { acao: 'taco', golpe: 0, k: 1, bate: .2, dur: .55, emp: 6, derruba: .5 };
function golpe(arma, seq) { return ARMAS[arma].tipo === 'corpo' ? TACADA : GOLPES[seq % GOLPES.length]; }

/* mira automática: o alvo com a melhor mistura de distância e ângulo. lista de { x, z, peso } (peso maior = preferido); abre = meio ângulo do cone */
function mirar(x, z, dir, lista, alc, abre) {
  let m = null, mv = 1e9; for (const o of lista) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > alc || d < .01) continue; const a = Math.abs(volta(Math.atan2(dz, dx) - dir)); if (a > abre && !(d < 1.6 && a < abre * 1.6)) continue; const v = (d / alc + a / Math.max(.2, abre) * .8) / (o.peso || 1); if (v < mv) { mv = v; m = o; } } return m;
}
/* caminho do tiro pelos muros da cidade. baixos = muros que só protegem quem está abaixado (carros estacionados). Devolve o mesmo objeto sempre: { alto, baixo } de 0 a 1 (1 = livre) */
const RET = { alto: 1, baixo: 1 };
function caminho(CD, x0, z0, x1, z1, baixos) {
  RET.alto = RET.baixo = 1; if (!CD._g) WF.MundoAberto.bate(CD, x0, z0, .1); const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, n = Math.ceil(L / 14); let ant = NaN;
  for (let i = 0; i <= n; i++) { const k = Math.floor((x0 + dx * i / n) / 32) * 1000 + Math.floor((z0 + dz * i / n) / 32); if (k === ant) continue; ant = k; const l = CD._g.get(k); if (!l) continue;
    for (const w of l) { let a = 0, b = 1; if (Math.abs(dx) < 1e-6) { if (x0 < w[0] || x0 > w[1]) continue; } else { const p = (w[0] - x0) / dx, q = (w[1] - x0) / dx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } if (Math.abs(dz) < 1e-6) { if (z0 < w[2] || z0 > w[3]) continue; } else { const p = (w[2] - z0) / dz, q = (w[3] - z0) / dz; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
      if (a > b || b <= 0) continue; if (baixos && baixos.has(w)) { if (a < RET.baixo) RET.baixo = a; } else if (a < RET.alto) RET.alto = a; } }
  return RET;
}
/* chance de um inimigo acertar você: cai com a distância, com a sua corrida e se você está abaixado atrás de alguma coisa */
function chance(d, alc, vel, coberto, habil) { return coberto ? .03 : lim((habil || .5) * (1.05 - d / (alc * 1.15)) * (1 - Math.min(.55, (vel || 0) * .055)), .02, .85); }
/* o que o inimigo faz agora. n = { arma, vida, max, coragem 0-1, abrigo (tem carro por perto) } */
function decidir(n, d, vejo, r) {
  const a = ARMAS[n.arma] || ARMAS.punho, tiro = a.tipo === 'tiro'; if (d > 75) return 'desiste'; if (n.vida < n.max * .28 && r() < (1 - n.coragem) * .35) return 'foge';
  if (!tiro) return d > a.alc * .8 ? 'avanca' : 'bate'; if (!vejo || d > a.alc * .75) return 'avanca'; if (d < 4.5) return r() < .5 ? 'recua' : 'atira'; if (n.abrigo && r() < (n.vida < n.max * .6 ? .55 : .3)) return 'cobre'; return 'atira';
}
/* a conta do hospital: cresce um pouco com a fama, nunca passa de um quinto do dinheiro. Horas perdidas: 3 a 5 */
function hospital(base, saldo, fama, nk) { return { k: Math.min(Math.max(0, saldo) * .2, preco(base, .012 + Math.min(100, fama || 0) * .0003)), horas: 3 + Math.min(2, (nk || 0) * .25), vida: 70 }; }
WF.Combate = { ARMAS, ORDEM, ITENS, GOLPES, estado, usaMun, dar, tirar, total, recarregar, gastar, trocar, preco, golpe, mirar, caminho, chance, decidir, hospital };
})(typeof window !== 'undefined' ? window : globalThis);
