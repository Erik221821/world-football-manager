/* AUXILIAR DURANTE O JOGO: decide trocas e a postura do time, e desenha o campinho para mexer nas posições.
   Não depende da tela: recebe listas simples e devolve o que fazer. Serve para o jogo assistido e para o jogo no controle. */
(function (raiz) {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const curto = n => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : p[0]; };

/* o = { campo: [{ id, nome, pos (função no campo), cond, am (amarelo), geral }], banco: [{ id, nome, pos, geral }],
         gols: meus, sofri: deles, min, subsLivres, mentalidade, auto: verdadeiro quando é a checagem automática } */
function plano(o) {
  const r = { subs: [], mentalidade: null, falas: [] }, s = o.gols - o.sofri, min = o.min || 0; let livres = o.subsLivres || 0; const usados = new Set();
  const melhor = pos => o.banco.filter(j => !usados.has(j.id) && (j.pos === pos || pos !== 'GOL' && j.pos !== 'GOL' && !o.banco.some(k => !usados.has(k.id) && k.pos === pos))).sort((a, b) => (b.pos === pos) - (a.pos === pos) || b.geral - a.geral)[0];
  const cansados = o.campo.filter(a => a.pos !== 'GOL' && (a.cond < (min >= 70 ? 68 : 58) || a.am && min >= 60 && a.cond < 85)).sort((a, b) => a.cond - b.cond);
  for (const a of cansados) {
    if (livres <= 0 || r.subs.length >= (o.auto ? 1 : 3)) break; const e = melhor(a.pos); if (!e) continue; usados.add(e.id); livres--;
    const motivo = a.cond < 68 ? `está cansado (${Math.round(a.cond)}%)` : 'tem cartão amarelo e pode ser expulso';
    r.subs.push({ sai: a.id, entra: e.id, motivo }); r.falas.push(`Sai ${curto(a.nome)} (${motivo}), entra ${curto(e.nome)}.`);
  }
  if (min >= 55 && s < 0 && livres > 0 && r.subs.length < (o.auto ? 1 : 3)) { // perdendo: põe mais um atacante no lugar de um defensor
    const at = o.banco.filter(j => !usados.has(j.id) && j.pos === 'ATA').sort((a, b) => b.geral - a.geral)[0], def = o.campo.filter(a => (a.pos === 'MEI' || a.pos === 'LAT') && !r.subs.some(x => x.sai === a.id)).sort((a, b) => a.cond - b.cond)[0];
    if (at && def && min >= 62) { usados.add(at.id); r.subs.push({ sai: def.id, entra: at.id, motivo: 'precisamos do gol' }); r.falas.push(`Precisamos do gol: sai ${curto(def.nome)}, entra o atacante ${curto(at.nome)}.`); }
  }
  const quer = s < 0 && min >= 55 ? 1 : s > 0 && min >= 75 ? -1 : s === 0 && min >= 80 ? 0 : null;
  if (quer !== null && quer !== o.mentalidade) { r.mentalidade = quer; r.falas.push(quer > 0 ? 'Vamos para cima: time ofensivo.' : quer < 0 ? 'Segurar o resultado: time mais fechado.' : 'Equilíbrio: sem se expor.'); }
  if (!r.falas.length) r.falas.push(o.auto ? '' : 'Está tudo certo. Não precisa mexer agora.');
  r.falas = r.falas.filter(Boolean); return r;
}

/* campinho em pé: o gol do time embaixo. jogadores: [{ id, nome, num, pos, x, y (posição da formação, 0..105 e 0..68), cond }] */
function campinho(jog, o) {
  o = o || {}; const cor = o.cor || '#1f6fd1';
  return `<div class="aux-campo" data-campinho>${jog.map(a => { const top = 92 - Math.min(88, a.x / 78 * 86), left = 6 + a.y / 68 * 88, c = a.cond === undefined ? '' : a.cond < 60 ? 'baixo' : a.cond < 75 ? 'medio' : '';
    return `<button type="button" class="aux-j ${c} ${o.sel === a.id ? 'sel' : ''}" data-jid="${esc(a.id)}" style="top:${top.toFixed(1)}%;left:${left.toFixed(1)}%"><i style="background:${a.pos === 'GOL' ? '#f2b705' : cor}">${esc(a.num || '')}</i><span>${esc(a.pos)} ${esc(curto(a.nome))}</span>${a.cond === undefined ? '' : `<small>${Math.round(a.cond)}%</small>`}</button>`; }).join('')}</div><p class="pq fraco centro">${o.dica || 'Toque em dois jogadores para trocar as posições deles.'}</p>`;
}

/* liga os cliques: o primeiro marca, o segundo troca */
function ligar(caixa, aoTrocar) {
  let sel = null; caixa.querySelectorAll('[data-jid]').forEach(b => b.onclick = () => {
    const id = b.dataset.jid; if (!sel) { sel = id; b.classList.add('sel'); return; }
    if (sel === id) { sel = null; b.classList.remove('sel'); return; } const a = sel; sel = null; aoTrocar(a, id);
  });
}

raiz.WFM = raiz.WFM || {}; raiz.WFM.AuxJogo = { plano, campinho, ligar, curto };
if (typeof module !== 'undefined' && module.exports) module.exports = raiz.WFM.AuxJogo;
})(typeof window !== 'undefined' ? window : globalThis);
