/* ORDENAR LISTAS: em qualquer tabela ou lista de jogadores do jogo, toque no nome da coluna para pôr em ordem; toque de novo para inverter.
   Trabalha em cima do que já está na tela, sem mudar o save. A escolha continua valendo quando a tela é redesenhada. */
(function (W) {
'use strict';
const lembra = {}, SOBE = /^(#|n|jogador|garoto|atleta|nome|pos|funcao|idade|clube|selecao|liga|ano|contrato ate|preco.*)$/, sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.º?]/g, '').trim();
function valor(c) { // o que vale para comparar: número, dinheiro ou texto
  if (!c) return null; const d = c.dataset.v !== undefined ? c : c.querySelector('[data-v]'); if (d && d.dataset.v !== '') return +d.dataset.v; const i = c.querySelector('input'); if (i && i.type === 'number') return +i.value || 0;
  const t = (c.innerText || c.textContent).trim(), m = t.match(/(-?)\s*R\$\s*([\d.]+(?:,\d+)?)\s*(mi|mil)/); if (m) return (m[1] ? -1 : 1) * parseFloat(m[2].replace(/\.(?=\d{3})/g, '').replace(',', '.')) * (m[3] === 'mi' ? 1000 : 1);
  const n = t.match(/^[★☆\s]*([+-]?\d+(?:[.,]\d+)?)/); return n ? parseFloat(n[1].replace(',', '.')) : sem(t) || null;
}
const compara = d => (a, b) => a.v === b.v ? a.i - b.i : a.v === null ? 1 : b.v === null ? -1 : (typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : String(a.v).localeCompare(String(b.v), 'pt-BR')) * d;
const seta = (on, d) => on ? `<i class="seta on" aria-hidden="true">${d > 0 ? '▲' : '▼'}</i>` : '<i class="seta livre" aria-hidden="true">▲▼</i>';
function sentido(n, d) { const s = sem(n); return s === 'pos' || s === 'funcao' ? (d > 0 ? 'do goleiro ao atacante' : 'do atacante ao goleiro') : /^(jogador|garoto|nome|clube|selecao|liga)$/.test(s) ? (d > 0 ? 'de A a Z' : 'de Z a A') : s === 'idade' ? (d > 0 ? 'do mais novo ao mais velho' : 'do mais velho ao mais novo') : d > 0 ? 'do menor para o maior' : 'do maior para o menor'; }
const dica = (n, d) => n ? `Em ordem de <b>${n.toLowerCase()}</b>, ${sentido(n, d)}. Toque de novo para inverter.` : 'Toque no nome de uma coluna para pôr em ordem.';
// ---------- tabelas ----------
function tabela(t) {
  const ths = [...t.tHead.rows[0].cells]; if (t.querySelector('thead [data-ord]') || ths.length < 3 || t.closest('.ajuda')) return; const nomes = ths.map(h => h.textContent.trim()), ch = nomes.join('|') + (t.dataset.lista || ''), fora = t.dataset.fora !== undefined; // data-fora: quem desenha a lista é que põe em ordem (listas com páginas)
  const info = document.createElement('p'); info.className = 'ord-info'; const perto = t.parentElement; if (!t.classList.contains('classif')) perto.insertBefore(info, t);
  const linhas = [...t.tBodies[0].rows].map((l, i) => ({ l, i })), pinta = () => { const e = fora ? { k: t.dataset.k, d: +t.dataset.d } : lembra[ch], at = e && e.k ? e : null; ths.forEach((h, k) => { if (!nomes[k]) return; const on = at && at.k === nomes[k]; h.setAttribute('aria-sort', on ? (at.d > 0 ? 'ascending' : 'descending') : 'none'); h.querySelector('.seta').outerHTML = seta(on, on && at.d); }); info.innerHTML = dica(at && at.k, at && at.d); };
  const aplica = () => { const e = lembra[ch]; if (!e || fora) return; const k = nomes.indexOf(e.k); if (k < 0) return; const f = document.createDocumentFragment(); linhas.map(x => ({ ...x, v: valor(x.l.cells[k]) })).sort(compara(e.d)).forEach(x => f.appendChild(x.l)); t.tBodies[0].appendChild(f); };
  ths.forEach((h, k) => { if (!nomes[k]) return; h.classList.add('ord'); h.innerHTML = `<button type="button" data-ord title="Pôr em ordem de ${nomes[k].toLowerCase()}">${h.innerHTML}<i class="seta"></i></button>`; h.firstChild.onclick = ev => { ev.stopPropagation(); const e = fora ? { k: t.dataset.k, d: +t.dataset.d } : lembra[ch], d = e && e.k === nomes[k] ? -e.d : SOBE.test(sem(nomes[k])) ? 1 : -1; if (fora) return t.dispatchEvent(new CustomEvent('ordenar', { bubbles: true, detail: { k: nomes[k], d } })); lembra[ch] = { k: nomes[k], d }; aplica(); pinta(); }; });
  aplica(); pinta();
}
// ---------- listas de cartões: <div data-ordena="nome"> com filhos que trazem data-od="campo:valor|campo:valor" ----------
function cartoes(c) {
  const filhos = [...c.children].filter(x => x.dataset.od), ch = 'c:' + c.dataset.ordena; if (filhos.length < 2) return; const dados = filhos.map((l, i) => ({ l, i, o: Object.fromEntries(l.dataset.od.split('|').map(p => { const k = p.indexOf(':'), v = p.slice(k + 1); return [p.slice(0, k), v === '' || isNaN(v) ? sem(v) : +v]; })) })), nomes = [...new Set(dados.flatMap(x => Object.keys(x.o)))];
  const b = document.createElement('div'); b.className = 'ord-barra'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Pôr em ordem'); c.parentElement.insertBefore(b, c);
  const pinta = () => { const e = lembra[ch]; b.innerHTML = '<span>Ordem:</span>' + nomes.map(n => `<button type="button" aria-pressed="${!!e && e.k === n}" data-n="${n}">${n}${e && e.k === n ? seta(true, e.d) : ''}</button>`).join(''); }, aplica = () => { const e = lembra[ch]; if (!e || !nomes.includes(e.k)) return; dados.map(x => ({ ...x, v: x.o[e.k] === undefined ? null : x.o[e.k] })).sort(compara(e.d)).forEach(x => c.appendChild(x.l)); };
  b.onclick = ev => { const x = ev.target.closest('button'); if (!x) return; const n = x.dataset.n, e = lembra[ch]; lembra[ch] = { k: n, d: e && e.k === n ? -e.d : SOBE.test(sem(n)) && !/^preco/.test(sem(n)) ? 1 : -1 }; aplica(); pinta(); }; aplica(); pinta();
}
let marcado = false; const ver = () => { marcado = false; for (const t of document.querySelectorAll('table:not([data-pronta])')) { t.dataset.pronta = 1; if (t.tHead && t.tBodies[0]) tabela(t); } for (const c of document.querySelectorAll('[data-ordena]:not([data-pronta])')) { c.dataset.pronta = 1; cartoes(c); } };
new MutationObserver(m => { if (!marcado && m.some(x => [...x.addedNodes].some(n => n.nodeType === 1))) { marcado = true; queueMicrotask(ver); } }).observe(document.body, { childList: true, subtree: true });
W.WFM.Ordenar = { ver, valor };
})(window);
