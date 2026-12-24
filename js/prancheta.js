/* PRANCHETA: o campo da escalação. Arrastar um jogador para um espaço vazio muda o lugar dele no time; arrastar em cima de outro
   (ou do banco para o campo) troca os dois. Ao tocar em um jogador, o auxiliar diz quem poderia entrar, onde ele rende mais e as funções. */
(function (W) {
'use strict';
const WF = W.WFM, M = WF.Motor, K = WF.Carreira, V = WF.Visual, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TOPO = x => 94 - x / 76 * 92, LADO = y => y / 68 * 100, curto = j => esc(j.nome.split(' ').pop());
function ficha(j, s, o) {
  const p = M.posDaVaga(s), cond = j.cond === undefined ? 100 : j.cond, fora = M.compat(j, s[0]) < .97, f = s[3] && M.FUNCOES[s[3]], gol = s[0] === 'GOL';
  return `<button type="button" data-id="${j.id}" class="${o.sel === j.id ? 'sel' : ''} ${fora ? 'ruim' : ''}" style="left:${LADO(s[2])}%;top:${TOPO(s[1])}%" aria-label="${esc(j.nome)}, ${esc(M.POSICOES[p][0])}, geral ${M.geral(j)}"><em>${p}</em><i style="background:${gol ? '#b8f04a' : o.time.cor};color:${gol ? '#10202f' : V.contraste(o.time.cor)};--cb:${gol ? '#5d8a10' : o.time.cor2}">${+j.num}</i><b>${curto(j)}</b><small>${M.geral(j)}${K.gosta(j, s) ? ' ★' : ''}${f ? ' ' + f.ico : ''}</small><u class="${cond < 60 ? 'b' : cond < 80 ? 'm' : ''}"><s style="width:${cond}%"></s></u></button>`;
}
function campo(o) { // o = { time, formacao, ids, sel }
  const S = M.FORMACOES[o.formacao], J = id => o.time.jogadores.find(j => j.id === id), banco = o.time.jogadores.filter(j => !o.ids.includes(j.id)).sort((a, b) => M.disponivel(b) - M.disponivel(a) || M.geral(b) - M.geral(a));
  return `<div class="gramado prancha"><div class="pr-linhas" aria-hidden="true"></div>${S.map((s, i) => { const j = J(o.ids[i]); return j ? ficha(j, s, o) : ''; }).join('')}<span class="pr-alvo" hidden></span></div>
  <div class="pr-banco" aria-label="Banco de reservas"><h3>Banco <small>arraste para o campo ou toque</small></h3><div>${banco.map(j => `<button type="button" data-id="${j.id}" class="${o.sel === j.id ? 'sel' : ''} ${M.disponivel(j) ? '' : 'fora'}"><em>${K.funcaoCurta(j)}</em><b>${curto(j)}</b><small>${M.disponivel(j) ? M.geral(j) : j.lesao > 0 ? '🩹' : '🟥'}</small></button>`).join('')}</div></div>`;
}
const chip = (p, on) => `<i class="tag ${on ? 'bom' : ''}" title="${esc(M.POSICOES[p][0])}">${p}</i>`;
function palpite(o) { // painel do auxiliar sobre o jogador tocado
  const p = K.palpite(o.time, o.formacao, o.ids, o.sel); if (!p) return ''; const j = p.j, s = p.vaga, ps = M.posicoesDe(j), fs = s && s[0] !== 'GOL' ? M.funcoesDaVaga(s) : [], pode = M.disponivel(j);
  return `<section class="painel pr-palpite" aria-live="polite"><button type="button" class="cid-x" data-p="fecha" aria-label="Fechar">×</button><header>${WF.Retrato.svg(j, o.time.cor, o.time.cor2)}<div><h3>${esc(j.nome)}</h3><p>${ps.map((x, i) => chip(x, p.pos ? x === p.pos : !i)).join(' ')} <span class="pq">geral <b>${M.geral(j)}</b>${j.cond === undefined ? '' : ` · fôlego ${Math.round(j.cond)}%`}</span></p></div></header>
  <blockquote><b>🧢 Auxiliar:</b> ${esc(p.frase)}</blockquote>
  <p>Rende mais de <b>${esc(p.melhor.nome.toLowerCase())}</b>${p.funcao ? `, na função <b>${esc(p.funcao.nome.toLowerCase())}</b>` : ''}.${s && !p.boa ? ` Agora está de ${esc(M.POSICOES[p.pos][0].toLowerCase())}.` : ''}</p>
  ${p.trocas.length ? `<h4>Quem pode entrar no lugar</h4><div class="pr-ops">${p.trocas.map(x => `<button type="button" data-p="troca" data-com="${x.j.id}"><em>${K.funcaoCurta(x.j)}</em><b>${esc(x.j.nome)}</b><small>rende ${x.n} ali</small><strong class="${x.ganho > 0 ? 'pos' : x.ganho < 0 ? 'neg' : ''}">${x.ganho > 0 ? '+' : ''}${x.ganho}</strong></button>`).join('')}</div>` : ''}
  ${p.par ? `<p><button type="button" class="btn mini" data-p="troca" data-com="${p.par.j.id}">Trocar de lugar com ${curto(p.par.j)}</button></p>` : ''}${p.entra && pode ? `<p><button type="button" class="btn mini ouro" data-p="troca" data-com="${p.entra.o.id}">Colocar no lugar de ${curto(p.entra.o)}</button></p>` : ''}
  ${fs.length ? `<h4>Função em campo</h4><div class="pr-funs"><button type="button" data-p="fun" data-f="" aria-pressed="${!s[3]}">Livre</button>${fs.map(f => { const n = M.notaFuncao(j, f.k); return `<button type="button" data-p="fun" data-f="${f.k}" aria-pressed="${s[3] === f.k}" title="${esc(f.txt)}">${f.ico} ${esc(f.nome)}${n ? ` <b>${n === 2 ? '++' : '+'}</b>` : ''}</button>`; }).join('')}</div><p class="pq fraco">${s[3] ? esc(M.FUNCOES[s[3]].txt) : '++ é a função ideal dele, + é boa. Sem marca, ele rende um pouco menos.'}</p>` : ''}
  <h4>Habilidades</h4><p>${WF.Retrato.habilidades(j)}</p><p class="acoes"><button type="button" class="btn mini" data-p="perfil">Ver perfil completo</button></p></section>`;
}
/* arrastar: funciona com mouse, dedo e caneta; um toque simples continua sendo "selecionar" */
function ligar(el, o) { // o = { formacao, ids, tocar(id), trocar(a, b), mover(i, x, y), avisar }
  const g = el.querySelector('.prancha'), alvo = g.querySelector('.pr-alvo'); let a = null, ignora = 0;
  const lugar = e => { const r = g.getBoundingClientRect(); return { x: (94 - (e.clientY - r.top) / r.height * 100) / 92 * 76, y: (e.clientX - r.left) / r.width * 68, dentro: e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8, r }; };
  const perto = (q, id) => { const S = M.FORMACOES[o.formacao]; let m = null; S.forEach((s, i) => { if (o.ids[i] === id) return; const d = Math.hypot(s[1] - q.x, (s[2] - q.y) * 1.05); if (d < 6.5 && (!m || d < m.d)) m = { d, i, id: o.ids[i] }; }); return m; };
  const limpa = () => { g.querySelectorAll('.mira').forEach(b => b.classList.remove('mira')); alvo.hidden = true; };
  const solta = (e, vale) => {
    if (!a) return; const x = a; a = null; document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', fim); document.removeEventListener('pointercancel', cancela); limpa(); if (x.voa) x.voa.remove(); x.b.classList.remove('puxa'); if (!x.andou) return; ignora = performance.now() + 350; if (!vale) return;
    const q = lugar(e); if (!q.dentro) return; const n = perto(q, x.id), i = o.ids.indexOf(x.id); if (n) return o.trocar(x.id, n.id); if (i < 0) { let m = null; M.FORMACOES[o.formacao].forEach((s, k) => { const d = Math.hypot(s[1] - q.x, s[2] - q.y); if (!m || d < m.d) m = { d, id: o.ids[k] }; }); return m && o.trocar(x.id, m.id); } o.mover(i, q.x, q.y);
  }, fim = e => { if (a && e.pointerId === a.pid) solta(e, true); }, cancela = e => { if (a && e.pointerId === a.pid) solta(e, false); };
  const move = e => {
    if (!a || e.pointerId !== a.pid) return; if (!a.andou) { if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 7) return; a.andou = true; a.voa = a.b.cloneNode(true); a.voa.className = 'pr-voa'; a.voa.removeAttribute('data-id'); a.voa.removeAttribute('style'); document.body.appendChild(a.voa); a.b.classList.add('puxa'); }
    e.preventDefault(); a.voa.style.left = e.clientX + 'px'; a.voa.style.top = e.clientY + 'px'; limpa(); const q = lugar(e); if (!q.dentro) return; const n = perto(q, a.id); if (n) { const b = [...g.querySelectorAll('[data-id]')].find(x => x.dataset.id === n.id); if (b) b.classList.add('mira'); return; }
    const i = o.ids.indexOf(a.id); if (i < 0) return; const S = M.FORMACOES[o.formacao][i]; if (S[0] === 'GOL') return; const x = M.clamp(q.x, 12, 78), y = M.clamp(q.y, 3, 65); alvo.hidden = false; alvo.style.left = LADO(y) + '%'; alvo.style.top = TOPO(x) + '%'; alvo.textContent = M.posDaVaga([M.zona(x, y), x, y]);
  };
  el.querySelectorAll('.prancha [data-id],.pr-banco [data-id]').forEach(b => { b.onpointerdown = e => { if (e.button || a) return; if (b.classList.contains('fora')) return; a = { id: b.dataset.id, b, pid: e.pointerId, x0: e.clientX, y0: e.clientY }; document.addEventListener('pointermove', move, { passive: false }); document.addEventListener('pointerup', fim); document.addEventListener('pointercancel', cancela); }; b.ondragstart = e => e.preventDefault(); b.onclick = () => { if (performance.now() < ignora) return; o.tocar(b.dataset.id); }; });
}
WF.Prancheta = { campo, palpite, ligar };
})(window);
