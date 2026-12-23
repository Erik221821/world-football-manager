/* AJUSTES DE JOGABILIDADE (tela Opções): velocidade do jogo, ajuda no passe e no chute, quanto o jogo marca por você,
   dificuldade (de Amador a Lenda, mexe de verdade no computador: ver NIVEL em arcade.js) e duração da partida,
   com as predefinições "Casual" e "Realista". Tudo fica nas opções do aparelho (op) e o arcade lê na hora de começar. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {};
const CAMPOS = [
  ['velJogo', 'Velocidade do jogo', [[.85, 'Calma'], [1, 'Normal'], [1.15, 'Rápida']], 'O relógio da partida continua igual.'],
  ['ajuda', 'Ajuda no passe e no chute', [['assistido', 'Assistido'], ['semi', 'Semi'], ['manual', 'Manual']], 'Assistido: o jogo acerta a direção por você. Manual: vai exatamente para onde você apontar.'],
  ['autoDef', 'O jogo marca por você', [[2, 'Bastante'], [1, 'Um pouco'], [0, 'Nada']], 'Sem mexer na alavanca, o seu jogador vai (ou não) sozinho em quem está com a bola.'],
  ['dificuldade', 'Dificuldade', [['facil', 'Amador'], ['normal', 'Profissional'], ['dificil', 'Classe mundial'], ['craque', 'Craque'], ['lenda', 'Lenda']], 'Quanto mais alto, mais o computador corre, pressiona, acerta passes e defende.'],
  ['tempoArcade', 'Duração de cada tempo', [[2, '2 min'], [3, '3 min'], [4, '4 min'], [6, '6 min'], [8, '8 min'], [10, '10 min']], '']
];
const PRESETS = { casual: { nome: '😊 Casual', desc: 'Para relaxar: jogo calmo, muita ajuda', v: { velJogo: .85, ajuda: 'assistido', autoDef: 2, dificuldade: 'facil', tempoArcade: 3 } }, realista: { nome: '🏟️ Realista', desc: 'Como uma partida de verdade', v: { velJogo: 1, ajuda: 'manual', autoDef: 0, dificuldade: 'dificil', tempoArcade: 6 } } };
const PADRAO = { velJogo: 1, ajuda: 'semi', autoDef: 1 };
const igual = (a, b) => String(a) === String(b);
const AJ = WF.AjustesJogo = {
  CAMPOS, PRESETS, PADRAO,
  preset(op) { for (const k in PRESETS) if (Object.entries(PRESETS[k].v).every(([c, v]) => igual(op[c] === undefined ? PADRAO[c] : op[c], v))) return k; return 'meu'; }, // qual predefinição bate com as opções de agora
  aplicarPreset(op, k) { if (!PRESETS[k]) return false; Object.assign(op, PRESETS[k].v); return true; },
  completar(op) { for (const k in PADRAO) if (op[k] === undefined) op[k] = PADRAO[k]; return op; },
  secao(op) {
    AJ.completar(op); const p = AJ.preset(op), esc = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
    return `<section class="painel aj-jogo"><h2>🎮 Jeito de jogar</h2><p class="fraco">Toque numa predefinição ou ajuste cada item.</p><div class="aj-pre">${Object.entries(PRESETS).map(([k, x]) => `<button type="button" data-ajp="${k}" aria-pressed="${p === k}"><b>${x.nome}</b><span>${x.desc}</span></button>`).join('')}<button type="button" data-ajp="meu" aria-pressed="${p === 'meu'}" disabled><b>✏️ Do meu jeito</b><span>Escolhas suas</span></button></div>
      ${CAMPOS.map(([k, t, ops, d]) => `<label class="campo">${t}<select data-aj="${k}">${ops.map(([v, n]) => `<option value="${v}" ${igual(op[k], v) ? 'selected' : ''}>${n}</option>`).join('')}</select>${d ? `<small class="fraco">${esc(d)}</small>` : ''}</label>`).join('')}
      <div class="acoes">${WF.BotoesAjuste ? '<button type="button" class="btn" data-ajb>📱 Ajustar botões do celular</button>' : ''}${WF.Treino ? '<button type="button" class="btn" data-ajt>🎓 Treinar</button>' : ''}</div></section>`;
  },
  ligar(el, op, salvar, volta) {
    const s = el.querySelector('.aj-jogo'); if (!s) return; const num = k => ['velJogo', 'autoDef', 'tempoArcade'].includes(k);
    const marca = () => { const p = AJ.preset(op); s.querySelectorAll('[data-ajp]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ajp === p)); s.querySelectorAll('[data-aj]').forEach(x => { x.value = String(op[x.dataset.aj]); }); };
    s.querySelectorAll('[data-aj]').forEach(x => x.onchange = () => { const k = x.dataset.aj; op[k] = num(k) ? +x.value : x.value; salvar(); marca(); });
    s.querySelectorAll('[data-ajp]').forEach(b => b.onclick = () => { if (AJ.aplicarPreset(op, b.dataset.ajp)) { salvar(); marca(); if (WF.UI && WF.UI.avisar) WF.UI.avisar(`Predefinição ${PRESETS[b.dataset.ajp].nome} aplicada.`); } });
    const bb = s.querySelector('[data-ajb]'); if (bb) bb.onclick = () => WF.BotoesAjuste.editar({}); const bt = s.querySelector('[data-ajt]'); if (bt) bt.onclick = () => WF.Treino.menu(volta);
  }
};
if (typeof module !== 'undefined' && module.exports) module.exports = AJ;
})(typeof window !== 'undefined' ? window : globalThis);
