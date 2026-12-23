/* IMPULSOS: itens que ajudam na partida por um tempo (segundos de jogo). Servem no técnico, na carreira de jogador e no jogo rápido.
   O estoque fica no aparelho (localStorage, chave própria "wfm_impulsos"); sem localStorage (testes no node) fica na memória.
   Contrato para quem usa dentro da partida:
     Impulsos.disponiveis() -> [{ id, nome, icone, desc, dur, mods: { vel, chute, passe, drible, folego, defesa }, qtd }]
       (mods traz as seis chaves: 1 = sem efeito; as que ajudam ficam entre 1.05 e 1.25)
     Impulsos.gastar(id) -> o item (sem qtd) ou null      Impulsos.dar(id, n)      Impulsos.catalogo (todos)
   Como ganhar: lojas do mundo aberto, aba Vida > Armário, desafios e metas cumpridos, conquistas e presente de boas-vindas. Sem tela. */
(function (raiz) {
'use strict';
const CHAVE = 'wfm_impulsos';
const SEIS = ['vel', 'chute', 'passe', 'drible', 'folego', 'defesa'];
const NOMES_MOD = { vel: 'Velocidade', chute: 'Chute', passe: 'Passe', drible: 'Drible', folego: 'Fôlego', defesa: 'Defesa' };
const mods = o => { const m = {}; for (const k of SEIS) m[k] = o[k] || 1; return m; };
// k = preço em relação à base da loja (a mesma régua das outras lojas)
const catalogo = [
  { id: 'energetico', nome: 'Energético', icone: '🥤', desc: 'O fôlego quase não cai por 3 minutos.', dur: 180, mods: mods({ folego: 1.22 }), k: .012 },
  { id: 'chuteira_ouro', nome: 'Chuteira de Ouro (temporária)', icone: '🥇', desc: 'Chute mais forte e certeiro por 2 minutos.', dur: 120, mods: mods({ chute: 1.2 }), k: .02 },
  { id: 'luvas_precisao', nome: 'Luvas de Precisão', icone: '🧤', desc: 'Passes na medida por 2 minutos e meio.', dur: 150, mods: mods({ passe: 1.18 }), k: .016 },
  { id: 'bota_relampago', nome: 'Bota Relâmpago', icone: '⚡', desc: 'Muito mais rápido por um minuto e meio.', dur: 90, mods: mods({ vel: 1.15 }), k: .02 },
  { id: 'muralha', nome: 'Muralha', icone: '🧱', desc: 'Desarme e marcação mais fortes por 3 minutos.', dur: 180, mods: mods({ defesa: 1.2 }), k: .016 },
  { id: 'ginga', nome: 'Ginga', icone: '🕺', desc: 'Drible solto por 2 minutos.', dur: 120, mods: mods({ drible: 1.2 }), k: .016 },
  { id: 'foco_total', nome: 'Foco Total', icone: '🎯', desc: 'Passe e chute um pouco melhores por 4 minutos.', dur: 240, mods: mods({ passe: 1.08, chute: 1.08 }), k: .022 },
  { id: 'pulmao_aco', nome: 'Pulmão de Aço', icone: '🫁', desc: 'Fôlego e velocidade por 5 minutos.', dur: 300, mods: mods({ folego: 1.12, vel: 1.05 }), k: .025 },
  { id: 'elixir_craque', nome: 'Elixir do Craque', icone: '🌟', desc: 'Um pouco melhor em tudo por 1 minuto. Raro.', dur: 60, mods: mods({ vel: 1.06, chute: 1.06, passe: 1.06, drible: 1.06, folego: 1.06, defesa: 1.06 }), k: .05, raro: 1 }
];
const POR_ID = Object.fromEntries(catalogo.map(x => [x.id, x]));
const PRESENTE = { energetico: 2, chuteira_ouro: 1, bota_relampago: 1, muralha: 1 }; // boas-vindas: entra na primeira vez

let mem = null; // cópia em memória (e o estoque inteiro quando não há localStorage)
const LS = () => { try { return raiz.localStorage || null; } catch (e) { return null; } };
function ler() {
  if (mem) return mem; let s = null; const ls = LS(); if (ls) { try { s = JSON.parse(ls.getItem(CHAVE)); } catch (e) { s = null; } }
  if (!s || typeof s !== 'object' || !s.inv) { s = { inv: { ...PRESENTE }, usados: 0, presente: 1 }; mem = s; gravar(); return s; }
  for (const k of Object.keys(s.inv)) if (!POR_ID[k] || !(s.inv[k] > 0)) delete s.inv[k]; if (typeof s.usados !== 'number') s.usados = 0; mem = s; return s;
}
function gravar() { const ls = LS(); if (ls && mem) { try { ls.setItem(CHAVE, JSON.stringify(mem)); } catch (e) { /* sem espaço: fica na memória */ } } }
const semQtd = x => { const { k, raro, ...o } = x; void k; void raro; return { ...o, mods: { ...x.mods } }; };

const Impulsos = {
  catalogo: catalogo.map(semQtd), SEIS, NOMES_MOD, PRESENTE,
  item(id) { return POR_ID[id] ? semQtd(POR_ID[id]) : null; },
  preco(id, base) { const x = POR_ID[id]; return x ? Math.max(1, Math.round(x.k * (base || 100))) : 0; },
  qtd(id) { return ler().inv[id] || 0; },
  inventario() { return { ...ler().inv }; },
  total() { return Object.values(ler().inv).reduce((s, n) => s + n, 0); },
  usados() { return ler().usados; },
  disponiveis() { const inv = ler().inv; return catalogo.filter(x => inv[x.id] > 0).map(x => ({ ...semQtd(x), qtd: inv[x.id] })); },
  gastar(id) { const s = ler(); if (!(s.inv[id] > 0)) return null; s.inv[id]--; if (!s.inv[id]) delete s.inv[id]; s.usados++; gravar(); return semQtd(POR_ID[id]); },
  dar(id, n) { if (!POR_ID[id]) return 0; n = Math.max(1, Math.round(+n || 1)); const s = ler(); s.inv[id] = Math.min(99, (s.inv[id] || 0) + n); gravar(); return s.inv[id]; },
  sortear(rnd) { // um impulso ao acaso (o raro sai pouco); rnd = número de 0 a 1
    const v = catalogo.filter(x => !x.raro), r = typeof rnd === 'number' ? rnd : Math.random(); return r > .93 ? 'elixir_craque' : v[Math.min(v.length - 1, Math.floor(r / .93 * v.length))].id;
  },
  efeitoTxt(x) { const it = typeof x === 'string' ? POR_ID[x] : x; if (!it) return ''; return SEIS.filter(k => it.mods[k] > 1).map(k => `${NOMES_MOD[k]} +${Math.round((it.mods[k] - 1) * 100)}%`).join(' · ') + ` · dura ${Impulsos.tempoTxt(it.dur)}`; },
  tempoTxt(d) { const m = Math.floor(d / 60), s = d % 60; return m ? `${m} min${s ? ` e ${s} s` : ''}` : `${s} s`; },
  _zerar(sem) { mem = sem ? { inv: {}, usados: 0, presente: 1 } : null; const ls = LS(); if (ls && !sem) { try { ls.removeItem(CHAVE); } catch (e) { /* nada */ } } else gravar(); } // só para os testes
};
raiz.Impulsos = Impulsos; raiz.WFM = raiz.WFM || {}; raiz.WFM.Impulsos = Impulsos;
if (typeof module !== 'undefined' && module.exports) module.exports = Impulsos;
})(typeof window !== 'undefined' ? window : globalThis);
