/* ACESSÓRIOS DO JOGADOR: chuteiras, caneleira, munhequeira, faixa de capitão, luvas, fita no cabelo, cordão, relógio e óculos.
   Um de cada tipo fica equipado. Equipado, dá um bônus pequeno de qualidade (sai quando desequipa); a fama, a torcida e os
   seguidores entram uma vez só, na primeira vez que você usa. Compra na aba Vida > Armário e nas lojas do mundo aberto.
   Na carreira de jogador fica em C.eu.acess (nasce sozinho em saves antigos); fora dela, no aparelho (chave "wfm_acessorios").
   Para quem desenha o boneco: Acessorios.equipados() -> [{ id, tipo, cor }]. Nomes inventados, sem marcas. Sem tela. */
(function (raiz) {
'use strict';
const W = raiz.WFM = raiz.WFM || {}, K = W.Carreira, CHAVE = 'wfm_acessorios';
const TIPOS = { chuteira: ['👟', 'Chuteira'], caneleira: ['🦵', 'Caneleira'], munhequeira: ['🎗️', 'Munhequeira'], faixa: ['©️', 'Faixa de capitão'], luvas: ['🧤', 'Luvas'], fita: ['🎀', 'Fita no cabelo'], cordao: ['📿', 'Cordão'], relogio: ['⌚', 'Relógio'], oculos: ['🕶️', 'Óculos'] };
// k = preço em relação à base da loja; at = bônus de qualidade enquanto usa; fama/torcida/seg = uma vez; loja = onde vende no mundo aberto
const L = [
  ['ac_ch_trovao', 'chuteira', 'Chuteira Trovão', '#f2d22e', .04, 'Amarela. Chute mais seco.', { at: { fin: 1 } }, 'esporte'],
  ['ac_ch_noite', 'chuteira', 'Chuteira Noite', '#6a3fb5', .04, 'Roxa. Bola grudada no pé.', { at: { dri: 1 } }, 'esporte'],
  ['ac_ch_vento', 'chuteira', 'Chuteira Vento', '#9fd8ff', .04, 'Azul clarinha e levinha.', { at: { vel: 1 } }, 'esporte'],
  ['ac_ch_retro', 'chuteira', 'Chuteira Retrô', '#222222', .03, 'Preta com faixa branca, do jeito antigo. Passe macio.', { at: { pas: 1 } }, 'esporte'],
  ['ac_ch_lava', 'chuteira', 'Chuteira Lava', '#e0301e', .12, 'Vermelha. Rápida e com chute forte.', { at: { fin: 1, vel: 1 } }, 'esporte'],
  ['ac_ch_diamante', 'chuteira', 'Chuteira Diamante', '#cfd8e3', .4, 'Prateada e brilhante. Para quem chegou lá.', { at: { fin: 2, dri: 1 }, fama: 2 }, 'esporte'],
  ['ac_ch_muralha', 'chuteira', 'Chuteira Muralha', '#1f3354', .2, 'Reforçada na ponta. Feita para quem desarma.', { at: { des: 2, for: 1 } }, 'esporte'],
  ['ac_ch_maestro', 'chuteira', 'Chuteira Maestro', '#f5efe0', .22, 'Couro macio. O passe sai redondo.', { at: { pas: 2, vis: 1 } }, 'esporte'],
  ['ac_ch_fantasma', 'chuteira', 'Chuteira Fantasma', '#f7f8fa', .28, 'Branca, de cano alto. Você some na frente do marcador.', { at: { dri: 2, pos: 1 } }, 'esporte'],
  ['ac_ch_relampago', 'chuteira', 'Chuteira Relâmpago', '#00c2a8', .3, 'Levíssima, para quem vive da corrida.', { at: { vel: 2, dri: 1 } }, 'esporte'],
  ['ac_ch_vulcao', 'chuteira', 'Chuteira Vulcão', '#1b1412', .35, 'Chute que explode.', { at: { fin: 2, for: 1 } }, 'esporte'],
  ['ac_ch_rei', 'chuteira', 'Chuteira do Rei', '#141a3a', 1.2, 'Azul e ouro, feita à mão. A melhor de todas.', { at: { fin: 2, dri: 2, vel: 2 }, fama: 4 }, 'esporte'],
  ['ch_preta', 'chuteira', 'Chuteira Raiz', '#15181d', .03, 'Preta. Sem firula, firme na dividida.', { at: { des: 1 } }, ''],
  ['ch_branca', 'chuteira', 'Chuteira Clássica', '#f3f4f6', .05, 'Branca, do jeito antigo. Toque limpo.', { at: { pas: 1 } }, ''],
  ['ch_laranja', 'chuteira', 'Chuteira Fogo', '#ff5a36', .06, 'Laranja forte. Chute mais firme.', { at: { fin: 1 } }, ''],
  ['ch_gelo', 'chuteira', 'Chuteira Gelo', '#2fc4ff', .06, 'Azul claro. Domínio colado.', { at: { dri: 1 } }, ''],
  ['ch_limao', 'chuteira', 'Chuteira Limão', '#d4f23c', .06, 'Verde-limão. Arranque melhor.', { at: { vel: 1 } }, ''],
  ['ch_rosa', 'chuteira', 'Chuteira Choque', '#ff4fa0', .06, 'Rosa choque. Cruzamento com efeito.', { at: { cru: 1 } }, ''],
  ['ch_ouro', 'chuteira', 'Chuteira de Ouro', '#e8b923', .5, 'Dourada. Só para quem pode.', { at: { fin: 2, vel: 1 }, fama: 2 }, ''],
  ['ac_ch_galaxia', 'chuteira', 'Chuteira Galáxia', '#3a1d6e', 2, 'Roxa com pontinhos de luz. O passe acha quem ninguém viu.', { at: { pas: 3, vis: 2, dri: 2 }, fama: 4 }, 'esporte'],
  ['ac_ch_titan', 'chuteira', 'Chuteira Titã', '#4a525c', 2, 'Cinza-aço. Ninguém passa por você.', { at: { des: 3, for: 2, vel: 2 }, fama: 4 }, 'esporte'],
  ['ac_ch_lenda', 'chuteira', 'Chuteira da Lenda', '#f8f4e6', 3.5, 'Branca e ouro, numerada. Só existe um par: o seu.', { at: { fin: 3, dri: 3, vel: 2 }, fama: 6 }, 'esporte'],
  ['ac_can_leve', 'caneleira', 'Caneleira leve', '#f4f4f4', .015, 'Protege sem pesar.', { at: { des: 1 } }, 'esporte'],
  ['ac_can_carbono', 'caneleira', 'Caneleira de carbono', '#333a44', .06, 'Dura como pedra. Mais firme na dividida.', { at: { des: 1, for: 1 } }, 'esporte'],
  ['ac_mun_listra', 'munhequeira', 'Munhequeira listrada', '#ff7a1a', .01, 'Seca o suor. Aguenta mais o jogo.', { at: { res: 1 } }, 'esporte'],
  ['ac_mun_ouro', 'munhequeira', 'Munhequeira dourada', '#e8b923', .05, 'Brilha na TV.', { at: { res: 1 }, fama: 1 }, 'esporte'],
  ['ac_fx_classica', 'faixa', 'Faixa de capitão personalizada', '#f2c230', .02, 'Com o seu número. A torcida adora.', { at: { vis: 1 }, torcida: 2 }, 'esporte'],
  ['ac_fx_bordada', 'faixa', 'Faixa bordada com o seu nome', '#c8102e', .06, 'Bordada à mão pela sua avó.', { at: { fri: 1 }, torcida: 3, fama: 1 }, 'esporte'],
  ['ac_lv_goleiro', 'luvas', 'Luvas de goleiro profissionais', '#2fc4ff', .05, 'Agarram tudo. Melhor para goleiro.', { at: { ref: 2 } }, 'esporte'],
  ['ac_lv_aranha', 'luvas', 'Luvas Aranha', '#7a1fd1', .8, 'Grudam na bola. Para goleiro de seleção.', { at: { ref: 3, pos: 1 }, fama: 1 }, 'esporte'],
  ['ac_lv_termica', 'luvas', 'Luvas térmicas', '#15181d', .02, 'Para jogo no frio.', { at: { res: 1 } }, 'esporte'],
  ['ac_fita_vermelha', 'fita', 'Fita vermelha no cabelo', '#e0301e', .008, 'Cabeça fria na hora da decisão.', { at: { fri: 1 } }, 'esporte'],
  ['ac_fita_branca', 'fita', 'Faixa branca no cabelo', '#ffffff', .008, 'Cabelo no lugar, olho no lance.', { at: { vis: 1 } }, 'grife'],
  ['ac_cord_prata', 'cordao', 'Cordão de prata', '#d9dde2', .03, 'Discreto e bonito.', { fama: 1, seg: 3000 }, 'joias'],
  ['ac_cord_ouro', 'cordao', 'Cordão de ouro com pingente', '#e8b923', .25, 'Pesado e brilhante.', { fama: 3, seg: 15000 }, 'joias'],
  ['ac_rel_smart', 'relogio', 'Relógio inteligente', '#20242c', .04, 'Mede o coração. Ajuda a aguentar o ritmo.', { at: { res: 1 } }, 'relogio'],
  ['ac_rel_ouro', 'relogio', 'Relógio de ouro clássico', '#e8b923', .5, 'Aparece em todas as fotos.', { fama: 3, seg: 20000 }, 'relogio'],
  ['ac_rel_titanio', 'relogio', 'Relógio de titânio', '#8d97a3', 1.1, 'Feito para atleta. Controla o sono, o treino e o descanso.', { at: { res: 2 }, fama: 3 }, 'relogio'],
  ['ac_ocu_escuro', 'oculos', 'Óculos escuros', '#111111', .02, 'Para fugir dos fotógrafos.', { fama: 1, seg: 2000 }, 'grife'],
  ['ac_ocu_espelho', 'oculos', 'Óculos espelhados', '#9fd8ff', .07, 'Estilo de astro.', { fama: 2, seg: 8000 }, 'grife']
];
const CAT = L.map(([id, tipo, nome, cor, k, txt, ef, loja]) => ({ id, tipo, nome, cor, k, txt, ico: TIPOS[tipo][0], at: ef.at || {}, fama: ef.fama || 0, torcida: ef.torcida || 0, seg: ef.seg || 0, loja }));
const POR_ID = Object.fromEntries(CAT.map(x => [x.id, x]));
const NOME_AT = { vel: 'Velocidade', res: 'Resistência', for: 'Força', pas: 'Passe', dri: 'Drible', fin: 'Finalização', cru: 'Cruzamento', des: 'Desarme', cab: 'Cabeceio', vis: 'Visão de jogo', pos: 'Posicionamento', fri: 'Frieza', agr: 'Agressividade', ref: 'Reflexo', aer: 'Jogo aéreo', pen: 'Pênaltis' };

// ---------- onde fica guardado ----------
let avulso = null; const LS = () => { try { return raiz.localStorage || null; } catch (e) { return null; } };
const novo = () => ({ tem: {}, usa: {}, ap: {}, estreia: {} });
const arruma = s => { s.tem = s.tem || {}; s.usa = s.usa || {}; s.ap = s.ap || {}; s.estreia = s.estreia || {}; for (const t in s.usa) if (!POR_ID[s.usa[t]] || !s.tem[s.usa[t]]) delete s.usa[t]; return s; };
const atual = C => C !== undefined ? C : (W.UI && W.UI.C) || null;
function estado(C) {
  C = atual(C); if (C && C.eu) return arruma(C.eu.acess = C.eu.acess || novo());
  if (!avulso) { const ls = LS(); try { avulso = ls && JSON.parse(ls.getItem(CHAVE)); } catch (e) { avulso = null; } avulso = arruma(avulso && typeof avulso === 'object' ? avulso : novo()); } return avulso;
}
function gravarAvulso(C) { C = atual(C); if (C && C.eu) return; const ls = LS(); if (ls && avulso) { try { ls.setItem(CHAVE, JSON.stringify(avulso)); } catch (e) { /* sem espaço */ } } }
const jogadorDe = C => C && C.eu && K && K.eu ? K.eu(C) : null;
function aplicarAt(C, s, x, sinal) { // põe ou tira o bônus de qualidade no seu jogador
  const j = jogadorDe(C); if (!j || !j.attr) return; if (sinal > 0) { const feito = {}, f = W.Desgaste ? W.Desgaste.fator(C, x.id) : 1; for (const [a, n0] of Object.entries(x.at)) { const n = W.Desgaste ? W.Desgaste.pontosDe(n0, f) : n0; if (j.attr[a] === undefined) continue; /* gasto, ajuda menos (js/desgaste.js) */ const novoV = Math.min(99, j.attr[a] + n); feito[a] = novoV - j.attr[a]; j.attr[a] = novoV; } s.ap[x.id] = feito; }
  else { const feito = s.ap[x.id] || {}; for (const [a, n] of Object.entries(feito)) if (j.attr[a] !== undefined) j.attr[a] = Math.max(1, j.attr[a] - n); delete s.ap[x.id]; }
}
function estreia(C, s, x) { // fama, torcida e seguidores: uma vez só
  if (s.estreia[x.id]) return; s.estreia[x.id] = 1; C = atual(C); const e = C && C.eu; if (!e) return; const r1 = v => Math.round(v * 10) / 10;
  if (x.fama) e.fama = r1(Math.min(100, (e.fama || 0) + x.fama * Math.max(.2, 1 - (e.fama || 0) / 130))); if (x.torcida) e.torcida = r1(Math.min(100, (e.torcida || 0) + x.torcida)); if (x.seg) e.seg = Math.round((e.seg || 0) + x.seg);
}

const Acessorios = {
  TIPOS, catalogo: CAT, NOME_AT,
  juntarLoja(C) { // as chuteiras compradas na loja antiga (e os presentes do patrocinador) entram no armário, agora com atributos
    C = atual(C); const e = C && C.eu; if (!e || !e.loja) return; const s = estado(C); for (const x of CAT) if (x.tipo === 'chuteira' && e.loja[x.id] && !s.tem[x.id]) { s.tem[x.id] = 1; if (x.fama) s.estreia[x.id] = 1; }
    const u = e.usa && e.usa.chuteira; if (u) { delete e.usa.chuteira; if (!s.usa.chuteira && s.tem[u]) this.equipar(u, C); }
  },
  item(id) { return POR_ID[id] || null; },
  bonusTxt(x) { x = typeof x === 'string' ? POR_ID[x] : x; if (!x) return ''; const o = Object.entries(x.at).map(([a, n]) => `${NOME_AT[a] || a} +${n}`); if (x.fama) o.push(`Fama +${x.fama}`); if (x.torcida) o.push(`Torcida +${x.torcida}`); if (x.seg) o.push(`+${x.seg >= 1000 ? Math.round(x.seg / 1000) + ' mil' : x.seg} seguidores`); return o.join(' · ') || 'Só estilo'; },
  preco(id, base) { const x = POR_ID[id]; return x ? Math.max(1, Math.round(x.k * (base || 100))) : 0; },
  base() { const E = W.ECONOMIA; return E && K && K.valorBase ? Math.max(60, E.salario * K.valorBase(66)) : 100; }, // a mesma régua da loja da carreira
  tem(id, C) { return !!estado(C).tem[id]; },
  meus(C) { const s = estado(C); return CAT.filter(x => s.tem[x.id]); },
  equipados(C) { const s = estado(C); return Object.entries(s.usa).filter(([, id]) => POR_ID[id]).map(([tipo, id]) => ({ id, tipo, cor: POR_ID[id].cor })); },
  usando(id, C) { const x = POR_ID[id]; return !!x && estado(C).usa[x.tipo] === id; },
  dar(id, C) { const x = POR_ID[id]; if (!x) return false; const s = estado(C); if (!s.tem[id]) { s.tem[id] = 1; if (W.Desgaste) W.Desgaste.novo(atual(C), id); } gravarAvulso(C); return true; },
  refazer(id, C) { const x = POR_ID[id], s = estado(C); if (!x || s.usa[x.tipo] !== id) return; aplicarAt(atual(C), s, x, -1); aplicarAt(atual(C), s, x, 1); }, // o estado mudou: acerta o bônus de quem está equipado
  equipar(id, C) {
    const x = POR_ID[id], s = estado(C); if (!x) return 'Acessório desconhecido.'; if (!s.tem[id]) return 'Você ainda não tem este acessório.'; if (s.usa[x.tipo] === id) return null;
    const velho = s.usa[x.tipo] && POR_ID[s.usa[x.tipo]]; if (velho) aplicarAt(atual(C), s, velho, -1); s.usa[x.tipo] = id; aplicarAt(atual(C), s, x, 1); estreia(C, s, x); gravarAvulso(C); return null;
  },
  desequipar(tipoOuId, C) { const s = estado(C), tipo = POR_ID[tipoOuId] ? POR_ID[tipoOuId].tipo : tipoOuId, id = s.usa[tipo]; if (!id) return false; aplicarAt(atual(C), s, POR_ID[id], -1); delete s.usa[tipo]; gravarAvulso(C); return true; },
  comprar(id, C) { // na carreira de jogador: paga com o seu dinheiro e já equipa
    C = atual(C); const x = POR_ID[id]; if (!x) return 'Acessório desconhecido.'; if (!C || !C.eu) return 'Só na carreira de jogador.'; const s = estado(C); if (s.tem[id]) return 'Você já tem.'; const lib = W.Desgaste ? W.Desgaste.liberado(C, id) : { ok: true }; if (!lib.ok) return `🔒 ${lib.falta}.`;
    const p = this.preco(id, this.base()); if (C.eu.din < p) return `Faltam ${K && K.dinheiro ? K.dinheiro(p - C.eu.din) : p - C.eu.din}.`; C.eu.din -= p; s.tem[id] = 1; if (W.Desgaste) W.Desgaste.novo(C, id); this.equipar(id, C);
    if (x.k >= .25 && K && K.noticia) K.noticia(C, x.ico, `${K.eu(C).nome} estreia ${x.nome.toLowerCase()} e vira assunto.`, 'clube'); return null;
  },
  vender(id, C) { C = atual(C); const x = POR_ID[id], s = estado(C); if (!x || !s.tem[id] || !C || !C.eu) return 0; if (W.Desgaste) return W.Desgaste.vender(C, id); if (s.usa[x.tipo] === id) this.desequipar(x.tipo, C); delete s.tem[id]; const v = Math.round(this.preco(id, this.base()) * .5); C.eu.din += v; return v; },
  _zerar() { avulso = novo(); } // só para os testes
};

// na partida: a chuteira equipada aparece no pé (mesmo campo da loja antiga)
if (K && K.config) { const antes = K.config; K.config = function (C, jogo, op) { const cfg = antes.call(this, C, jogo, op); try { if (C && C.eu && C.eu.acess) { const id = C.eu.acess.usa && C.eu.acess.usa.chuteira, x = POR_ID[id], j = this.eu(C); if (x && j) for (const lado of ['casa', 'fora']) { const l = cfg[lado], p = l && l.time && l.time.jogadores.find(q => q.id === j.id); if (p) p.chut = x.cor; } } } catch (e) { /* não atrapalha o jogo */ } return cfg; }; }
if (K && K.validarEu) { const antes = K.validarEu; K.validarEu = function (o, e) { if (!antes.call(this, o, e)) return false; return e.acess === undefined || (typeof e.acess === 'object' && !!e.acess); }; }

raiz.Acessorios = Acessorios; W.Acessorios = Acessorios;
if (typeof module !== 'undefined' && module.exports) module.exports = Acessorios;
})(typeof window !== 'undefined' ? window : globalThis);
