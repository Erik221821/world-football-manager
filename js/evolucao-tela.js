/* TELAS DA EVOLUÇÃO (regras em evolucao.js): aba "Treino e evolução" do técnico, plano individual na ficha, setas e barra até o próximo ponto,
   aviso de quem subiu, resumo do mês e, no modo jogador, o painel do geral com o gasto rápido dos pontos. */
(function (W) {
'use strict';
const WF = W.WFM, { Motor: M, Dados: D, Carreira: K } = WF, U = () => WF.UI, E = WF.Evolucao; if (!E) return;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, vg = v => String(v).replace('.', ',');
const barra = (v, cls) => `<span class="wf-barra ${cls || ''}" style="--v:${v}" role="img" aria-label="${v}% do caminho até o próximo ponto"><i></i></span>`;
const seta = d => d > 0 ? `<b class="ev-seta sobe">▲ ${d}</b>` : d < 0 ? `<b class="ev-seta cai">▼ ${-d}</b>` : '<b class="ev-seta">=</b>';
const doAno = j => j.g0 ? M.geral(j) - j.g0 : 0, noTeto = j => !K.cresce(j);
let filtro = 'todos';

// ---------- pedaços para outras telas ----------
function mini(j) { // embaixo da carta e na tabela: o que mudou no ano e quanto falta
  if (!j || !j.attr) return ''; const d = doAno(j), p = K.progressoEvo(j); return `<span class="ev-mini" title="${j.idade > 31 ? 'Fase de manter a forma' : noTeto(j) ? 'Chegou perto do limite: só sobe com ótimas atuações' : `${p}% do caminho até o geral ${M.geral(j) + 1}`}">${d ? seta(d) : ''}${barra(p, noTeto(j) ? 'info' : 'ouro')}${j.aposta !== undefined ? '<i title="Sua aposta">💚</i>' : ''}</span>`;
}
const opPlano = j => `<select data-ev-plano="${j.id}" aria-label="Foco de treino de ${esc(j.nome)}">${K.planosPara(j).map(k => `<option value="${k}" ${K.planoDe(j) === k ? 'selected' : ''}>${E.PLANOS[k].ico} ${E.PLANOS[k].nome}</option>`).join('')}</select>`;
const opCarga = j => `<span class="seg ev-carga" role="group" aria-label="Carga de treino">${[-1, 0, 1].map(i => `<button type="button" data-ev-carga="${j.id}" data-i="${i}" aria-pressed="${K.cargaDe(j) === i}" title="${esc(E.CARGAS[i].txt)}">${E.CARGAS[i].nome}</button>`).join('')}</span>`;
const btAposta = j => { const tem = j.aposta !== undefined, m = K.proximoMarco(j); if (!tem && j.idade > 21) return ''; return `<button type="button" class="btn mini ev-aposta ${tem ? 'on' : ''}" data-ev-aposta="${j.id}" aria-pressed="${tem}">${tem ? `💚 Sua aposta${m ? ` · ${j.aposta} de ${m} jogos` : ' · completa'}` : '🤍 Apostar nele'}</button>`; };
const ultimas = j => j.ul && j.ul.length ? `<span class="ev-ul">${j.ul.slice(0, 3).map(a => `<i>${esc(D.ATTR_NOME[a])} +1</i>`).join('')}</span>` : '';
function ficha(j) { // dentro do perfil do jogador do técnico
  const g = M.geral(j), p = K.progressoEvo(j), d = doAno(j); return `<div class="ev-ficha" data-ev-raiz="ficha"><p class="medidor"><span>Evolução ${d ? seta(d) + ' <small>no ano</small>' : ''}</span><b>${j.idade > 31 ? 'Fase de manter a forma' : noTeto(j) ? 'Perto do limite: sobe com nota acima de 6,6' : `${p}% para o geral ${g + 1}`}</b></p>${barra(p, noTeto(j) ? 'info' : 'ouro')}${ultimas(j)}
  <div class="ev-plano"><label>Foco do treino${opPlano(j)}</label><div>Carga${opCarga(j)}</div></div><p class="pq fraco">${esc(E.PLANOS[K.planoDe(j)].txt)} ${esc(E.CARGAS[K.cargaDe(j)].txt)} Jogar é o que mais ensina, e a nota conta muito.</p>${btAposta(j)}</div>`;
}

// ---------- resumo do mês ----------
function resumoTec(x, fixo) {
  if (!x) return ''; const li = v => `<li><i>${v.de !== v.para ? v.para : '+' + v.q}</i><span><b>${esc(v.nome)}</b><small>${v.b ? 'da base · ' : ''}${v.i} anos${v.q ? ` · ${pl(v.q, 'qualidade melhorou', 'qualidades melhoraram')}` : ''}</small></span><strong>${v.de !== v.para ? `<s>${v.de}</s> ${seta(v.para - v.de)}` : '<b class="ev-seta sobe">quase lá</b>'}</strong></li>`;
  return `<section class="painel ev-mes" data-ev-raiz="mes"><header><h2>📈 Resumo do ${x.n}º mês</h2>${fixo ? '' : '<button type="button" class="btn mini" data-ev-ok>Entendi</button>'}</header><div class="wf-numeros"><div class="wf-num bom"><b>+${x.pontos}</b><small>pontos de geral no clube</small></div><div class="wf-num ouro"><b>${x.quem}</b><small>${x.quem === 1 ? 'jogador subiu' : 'jogadores subiram'} de geral</small></div><div class="wf-num info"><b>${x.qual}</b><small>${x.qual === 1 ? 'qualidade melhorou' : 'qualidades melhoraram'}</small></div></div>${x.sobe.length ? `<ul class="wf-lista ev-lista">${x.sobe.slice(0, fixo ? 8 : 4).map(li).join('')}</ul>` : '<p class="fraco">Ninguém evoluiu neste mês. Dê minutos aos mais novos e confira os focos de treino.</p>'}${x.cai.length ? `<p class="pq">📉 Caíram: ${x.cai.map(v => `${esc(v.nome)} (${v.de} para ${v.para})`).join(', ')}. Para veteranos, o foco “Cuidar do corpo” segura a queda.</p>` : ''}${fixo ? '' : '<button type="button" class="btn ouro mini" data-ev-ir="evolucao">Ajustar os treinos</button>'}</section>`;
}
function resumoEu(x) {
  return `<section class="painel ev-mes" data-ev-raiz="mes"><header><h2>📈 Seu ${x.n}º mês</h2><button type="button" class="btn mini" data-ev-ok>Entendi</button></header><div class="wf-numeros"><div class="wf-num ouro"><b>${x.para}</b><small>geral ${x.para > x.de ? `(era ${x.de})` : 'igual ao mês passado'}</small></div><div class="wf-num info"><b>${x.jogos}</b><small>${x.jogos === 1 ? 'jogo' : 'jogos'} no mês</small></div><div class="wf-num bom"><b>${x.gols + x.ass}</b><small>gols e assistências</small></div><div class="wf-num"><b>${x.nota ? vg(x.nota.toFixed(1)) : '-'}</b><small>nota média</small></div></div>${x.q.length ? `<p class="ev-ul">${x.q.map(([a, de, para]) => `<i class="${para < de ? 'cai' : ''}">${esc(D.ATTR_NOME[a])} ${de} ➜ ${para}</i>`).join('')}</p>` : '<p class="fraco">Nenhuma qualidade subiu neste mês. Treine em toda data e gaste os seus pontos.</p>'}</section>`;
}

// ---------- aba do técnico ----------
function aba(el) {
  const u = U(), C = u.C, h = u.H(), t = u.meu(), v = t.jogadores.slice(), ap = K.apostasDe(C, h), F = { todos: ['Todos', () => true], jovens: ['Até 21 anos', j => j.idade <= 21], crescendo: ['Podem crescer', j => K.cresce(j)], veteranos: ['31 ou mais', j => j.idade >= 31] };
  const L = v.filter(F[filtro][1]).sort((a, b) => (b.aposta !== undefined) - (a.aposta !== undefined) || K.cresce(b) - K.cresce(a) || K.progressoEvo(b) - K.progressoEvo(a)), sub = v.filter(j => doAno(j) > 0).length, q = k => K.estrelaDe ? K.estrelaDe(t, k) : 0;
  el.innerHTML = `<div data-ev-raiz="aba"><div class="grade g2 ev-topo"><section class="painel"><h2>Como o seu time cresce</h2><ul class="ev-fatores"><li><b>⚽ Jogo</b><span>É o que mais ensina. Começar jogando vale quase o dobro de entrar no fim, e nota alta acelera.</span></li><li><b>🏃 Treino</b><span>Todo dia conta um pouco. Centro de treinamento nível ${t.infra.ct} de 5.</span></li><li><b>🧢 Comissão</b><span>Treinador de jovens: ${q('des') ? '★'.repeat(q('des')) : 'vago'}. De goleiros: ${q('gol') ? '★'.repeat(q('gol')) : 'vago'}.</span></li></ul><div class="acoes"><button type="button" class="btn ouro" data-ev-tudo>🧠 A comissão define os focos</button><button type="button" class="btn" data-ev-ir="equipe">Ver a comissão</button></div></section>
  <section class="painel"><h2>💚 Suas apostas <small class="fraco">${ap.length} de ${K.APOSTAS_MAX}</small></h2>${ap.length ? `<ul class="wf-lista">${ap.map(j => { const m = K.proximoMarco(j); return `<li><i>${M.geral(j)}</i><span><b>${esc(j.nome)}</b><small>${j.idade} anos · ${m ? `${j.aposta} de ${m} jogos para o teto subir` : 'todas as etapas cumpridas'}${j.apS ? ` · ${pl(j.apS, 'jogo parado', 'jogos parados')}` : ''}</small>${m ? barra(Math.round(j.aposta / m * 100), 'epico') : ''}</span>${seta(doAno(j))}</li>`; }).join('')}</ul>` : `<p>Escolha até ${K.APOSTAS_MAX} jovens de até 21 anos. Eles aprendem 30% mais rápido e, com ${E.MARCOS.join(', ')} jogos, o potencial aumenta. Se um deles chegar ao nível do time, a torcida e a diretoria aplaudem você.</p>`}<p class="pq fraco">Aposta que não joga fica frustrada.</p></section></div>
  ${h.mesEvo ? resumoTec(h.mesEvo, true) : ''}
  <section class="painel"><div class="fut-topo-lista"><h2>Plano de cada jogador</h2><span class="tag ouro">${pl(sub, 'subiu', 'subiram')} no ano</span></div><nav class="seg" aria-label="Mostrar">${Object.entries(F).map(([k, x]) => `<button type="button" data-ev-f="${k}" aria-pressed="${k === filtro}">${x[0]}</button>`).join('')}</nav>
  <div class="ev-grade">${L.map(j => { const p = K.progressoEvo(j), g = M.geral(j); return `<article class="ev-j ${j.aposta !== undefined ? 'aposta' : ''}"><header><b class="ev-g">${g}</b><div><button type="button" class="nome" data-ev-ver="${j.id}">${esc(j.nome)}</button><small>${esc(K.funcao(j))}, ${j.idade} anos</small></div>${seta(doAno(j))}</header><p class="ev-falta"><span>${j.idade > 31 ? 'Fase de manter a forma' : noTeto(j) ? 'Sobe com grandes jogos' : `Falta ${100 - p}% para ${g + 1}`}</span>${barra(p, noTeto(j) ? 'info' : 'ouro')}</p>${ultimas(j)}<div class="ev-ops">${opPlano(j)}${opCarga(j)}</div>${btAposta(j)}</article>`; }).join('') || '<p class="fraco">Ninguém neste grupo.</p>'}</div></section></div>`;
}

// ---------- modo jogador ----------
function painelEu(C) {
  const j = K.eu(C), e = C.eu, g = M.geral(j), p = K.geralEu(C), a = K.melhorGasto(C); return `<div class="ev-eu" data-ev-raiz="eu"><div class="ev-duplo"><b class="ev-g">${g}</b>${barra(p, 'ouro')}<b class="ev-g prox">${g + 1}</b></div><p class="pq">${e.g0a && e.g0a.t === C.temporada && g !== e.g0a.g ? `Nesta temporada: ${seta(g - e.g0a.g)} · ` : ''}${p}% do caminho até o próximo ponto de geral.</p><div class="acoes"><button type="button" class="btn ${a ? 'ouro' : ''}" data-ev-gasta ${a ? '' : 'disabled'}>⚡ Gastar no que mais ajuda</button><label class="campo caixa ev-auto"><input type="checkbox" data-ev-auto ${e.autoPts ? 'checked' : ''}> Gastar sozinho</label></div></div>`;
}
function treinoEu(r, k) { // depois do treino: a barra de cada qualidade andando
  const x = K.TREINOS_EU[k], n = Math.round((r.nota - .7) / .65 * 4) + 1, velho = document.querySelector('.ev-treino'); if (velho) velho.remove(); if (!r.barras) return U().avisar(r.msg); const d = document.createElement('div'); d.className = 'ev-treino'; d.setAttribute('role', 'status');
  d.innerHTML = `<header><b>${x.ico} ${esc(x.nome)}</b><span>${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span></header>${r.barras.map(b => `<p class="${b.para > b.de ? 'subiu' : ''}"><span>${esc(b.nome)}</span>${barra(b.para > b.de ? b.p1 : b.p0, 'ouro')}<b>${b.para > b.de ? `${b.de} ➜ ${b.para}` : b.de}</b></p>`).join('')}<small>${esc(r.geral ? `Seu geral subiu para ${r.geral}!` : r.msg)}</small>`;
  document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.querySelectorAll('.wf-barra').forEach((b, i) => b.style.setProperty('--v', r.barras[i].p1)))); const some = () => d.remove(); d.onclick = some; setTimeout(some, 4600);
}

// ---------- depois de abrir uma aba: avisos e resumo ----------
function avisos(o, eu) {
  if (!o || !(o.evoNovo && o.evoNovo.length) || document.querySelector('.intro, .assina')) return; const v = K.novidadesEvo(o).slice().sort((a, b) => (b.v || 0) - (a.v || 0) || (b.para - b.de) - (a.para - a.de) || b.para - a.para); U().salvar(); const x = v[0], P = WF.Tema && WF.Tema.premio, r = x.para >= 85 ? 'lenda' : x.para >= 78 ? 'elite' : 'ouro';
  const tit = `${x.nome}: ${x.de} ➜ ${x.para}`, outros = v.slice(1, 4).map(y => `${y.nome} (${y.para})`), txt = eu ? 'Seu geral subiu. O trabalho está aparecendo!' : x.v ? 'A sua aposta já joga no nível do time.' : outros.length ? `Também: ${outros.join(', ')}${v.length > 4 ? ` e mais ${v.length - 4}` : ''}.` : 'O treino e os jogos deram resultado.';
  if (P) P({ ico: x.v ? '🌟' : '📈', selo: x.v ? 'Aposta certeira' : eu ? 'Você subiu' : v.length > 1 ? `${v.length} jogadores subiram` : 'Subiu de geral', titulo: tit, texto: txt, raro: r }); else U().avisar(`📈 ${tit}. ${txt}`);
}
function depois(qual) {
  const u = U(), C = u.C, el = document.getElementById('corpo'); if (!C || C.soCopa || !el) return; const o = C.eu || u.H(); if (!o) return;
  if (C.eu) K.baseAnoEu(C, o);
  if (qual === (C.eu ? 'inicio' : 'painel') && o.mesEvo && o.mesEvo.ver && o.mesEvo.t === C.temporada && (C.eu || o.mesEvo.clube === o.clube)) { const a = el.querySelector('.hub3d'); (a || el).insertAdjacentHTML(a ? 'afterend' : 'afterbegin', C.eu ? resumoEu(o.mesEvo) : resumoTec(o.mesEvo)); }
  avisos(o, !!C.eu);
}

// ---------- um ouvinte só para todos os botões daqui ----------
function repinta(n) { // redesenha só a parte em que a pessoa está
  const r = n.closest('[data-ev-raiz]'), q = r && r.dataset.evRaiz, u = U(); if (q === 'aba') { const y = W.scrollY; aba(document.getElementById('corpo')); W.scrollTo(0, y); } else if (q === 'ficha') { const id = r.querySelector('[data-ev-plano]').dataset.evPlano, j = K.jogador(u.C, id); if (j) r.outerHTML = ficha(j); }
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ev-ok],[data-ev-ir],[data-ev-tudo],[data-ev-f],[data-ev-ver],[data-ev-carga],[data-ev-aposta],[data-ev-gasta]'); if (!b) return; const u = U(), C = u.C, s = b.dataset, eu = C && C.eu; if (!C) return; const hub = a => eu ? WF.TelaJogador.hub(a) : u.hub(a);
  if ('evOk' in s) { (eu || u.H()).mesEvo.ver = 0; u.salvar(); return b.closest('.ev-mes').remove(); }
  if (s.evIr) { if (b.closest('.ev-mes')) { u.H().mesEvo.ver = 0; u.salvar(); } return hub(s.evIr); }
  if (s.evF) { filtro = s.evF; return repinta(b); } if (s.evVer) { const j = K.jogador(C, s.evVer); return j && u.ficha(j); }
  if ('evTudo' in s) { let n = 0; u.meu().jogadores.forEach(j => { const k = K.sugerirPlano(j); if (k !== K.planoDe(j) && K.definirPlano(j, k, K.cargaDe(j))) n++; }); u.salvar(); repinta(b); return u.avisar(n ? `A comissão mudou o foco de ${pl(n, 'jogador', 'jogadores')}.` : 'Os focos já estão como a comissão faria.'); }
  if (s.evCarga) { const j = K.jogador(C, s.evCarga); if (j) { K.definirPlano(j, K.planoDe(j), +s.i); u.salvar(); repinta(b); } return; }
  if (s.evAposta) { const j = K.jogador(C, s.evAposta); if (j) { const m = K.apostar(C, u.H(), j); u.salvar(); repinta(b); u.avisar(m); } return; }
  if ('evGasta' in s) { const g = M.geral(K.eu(C)), o = K.gastarMelhor(C), v = Object.entries(o), g2 = M.geral(K.eu(C)); eu.gVisto = g2; u.salvar(); const y = W.scrollY; hub(WF.TelaJogador.aba); W.scrollTo(0, y); if (WF.Palco && v.length) WF.Palco.festa(); u.avisar(v.length ? `${v.map(([a, n]) => `${D.ATTR_NOME[a]} +${n}`).join(', ')}${g2 > g ? `. Seu geral subiu para ${g2}!` : '.'}` : 'Ainda faltam pontos.'); }
});
document.addEventListener('change', e => { const n = e.target, u = U(); if (!n.dataset || !u || !u.C) return; if (n.dataset.evPlano) { const j = K.jogador(u.C, n.dataset.evPlano); if (j) { K.definirPlano(j, n.value, K.cargaDe(j)); u.salvar(); repinta(n); } } else if ('evAuto' in n.dataset) { u.C.eu.autoPts = n.checked ? 1 : 0; u.salvar(); u.avisar(n.checked ? 'Os pontos agora são gastos sozinhos depois de cada data.' : 'Agora só você gasta os pontos.'); } });
WF.EvolucaoTela = { aba, mini, ficha, depois, painelEu, treinoEu };
})(window);
