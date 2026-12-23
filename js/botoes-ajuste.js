/* AJUSTAR BOTÕES DO CELULAR: arrastar cada botão e a alavanca, mudar o tamanho e a transparência, perfil para mão esquerda
   e voltar ao padrão. Fica salvo neste aparelho (localStorage 'wfm_botoes'). A tela do jogo (arcade-tela.js) chama aplicar()
   sempre que monta os botões; a tela de ajuste abre por cima do jogo (pausa) ou sozinha (Opções), com um campo de mentira. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, CHAVE = 'wfm_botoes';
const PADRAO = () => ({ tam: 1, alfa: 1, canhoto: false, pos: {} });
const limpo = c => { const p = PADRAO(); if (!c || typeof c !== 'object') return p; p.tam = Math.min(1.5, Math.max(.6, +c.tam || 1)); p.alfa = Math.min(1, Math.max(.3, +c.alfa || 1)); p.canhoto = !!c.canhoto; if (c.pos && typeof c.pos === 'object') for (const k in c.pos) { const v = c.pos[k]; if (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)) p.pos[k] = [Math.round(v[0]), Math.round(v[1])]; } return p; };
const BA = WF.BotoesAjuste = {
  PADRAO, limpo,
  ler() { try { return limpo(JSON.parse(raiz.localStorage.getItem(CHAVE) || 'null')); } catch (e) { return PADRAO(); } },
  salvar(c) { const v = limpo(c); try { raiz.localStorage.setItem(CHAVE, JSON.stringify(v)); } catch (e) { /* sem espaço: vale só agora */ } return v; },
  restaurar() { try { raiz.localStorage.removeItem(CHAVE); } catch (e) { /* nada */ } return PADRAO(); },
  chave: (c, b) => (c.canhoto ? 'e:' : 'd:') + b, // cada mão guarda as suas posições
  aplicar(r, c) { // põe tamanho, transparência, lado e posições nos botões que estão na tela
    if (!r) return; c = c || BA.ler(); r.classList.toggle('canhoto', c.canhoto); r.style.setProperty('--bt-tam', c.tam); r.style.setProperty('--bt-alfa', c.alfa);
    const m = c.pos[BA.chave(c, 'manche')] || [0, 0]; r.style.setProperty('--mx', m[0] + 'px'); r.style.setProperty('--my', m[1] + 'px');
    r.querySelectorAll('.botoes [data-b]').forEach(b => { const p = c.pos[BA.chave(c, b.dataset.b)]; b.style.translate = p ? `${p[0]}px ${p[1]}px` : ''; });
  }
};
if (!raiz.document) { if (typeof module !== 'undefined' && module.exports) module.exports = BA; return; }
const esc = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);

/* o: { raiz (a tela do jogo, se vier da pausa), modo ('dls', 'pes' ou 'outro'), aoFim } */
BA.editar = o => {
  o = o || {}; let r = o.raiz, demo = null; const op = (WF.UI && WF.UI.op) || {}, modo = o.modo || (r ? (r.classList.contains('pes') ? 'pes' : r.classList.contains('dls') ? 'dls' : 'outro') : op.comandos === 'pes' ? 'pes' : op.comandos === 'dls' || !op.comandos ? 'dls' : 'outro');
  if (!r || !r.querySelector('.botoes')) { // fora do jogo: um campo de mentira com os mesmos botões
    demo = document.createElement('div'); demo.className = 'bt-demo'; const html = WF.ArcadeTela && WF.ArcadeTela.botoesHtml ? WF.ArcadeTela.botoesHtml(modo) : '';
    demo.innerHTML = `<main class="arcade ${modo === 'pes' ? 'pes' : modo === 'dls' ? 'dls' : 'simples'}"><div class="bt-campo" aria-hidden="true"></div><div class="zona-manche"></div><div class="manche"><i></i></div><div class="botoes">${html}</div></main>`; document.body.appendChild(demo); r = demo.firstElementChild;
  }
  let c = BA.ler(); BA.aplicar(r, c); r.classList.add('bt-edit');
  const ed = document.createElement('div'); ed.className = 'bt-editor'; ed.setAttribute('role', 'dialog'); ed.setAttribute('aria-label', 'Ajustar botões');
  ed.innerHTML = `<div class="bt-arrasto"></div><div class="bt-painel"><h2>🎮 Ajustar botões</h2><p>1. Arraste cada botão (e a alavanca) para onde ficar melhor.<br>2. Mude o tamanho e a transparência.<br>3. Toque em <b>Salvar</b>.</p>
    <label class="campo">Tamanho <input type="range" data-k="tam" min="60" max="150" step="5" value="${Math.round(c.tam * 100)}"><output></output></label>
    <label class="campo">Transparência <input type="range" data-k="alfa" min="30" max="100" step="5" value="${Math.round(c.alfa * 100)}"><output></output></label>
    <label class="campo caixa"><input type="checkbox" data-k="canhoto" ${c.canhoto ? 'checked' : ''}> Mão esquerda: alavanca à direita e botões à esquerda</label>
    <div class="acoes"><button type="button" class="btn ouro" data-ok>Salvar</button><button type="button" class="btn" data-zero>Restaurar padrão</button><button type="button" class="btn" data-x>Cancelar</button></div></div>`;
  (demo || document.body).appendChild(ed);
  const saida = () => ed.querySelectorAll('input[type=range]').forEach(i => { i.nextElementSibling.textContent = i.value + '%'; }); saida();
  ed.querySelectorAll('input').forEach(i => i.oninput = i.onchange = () => { const k = i.dataset.k; if (k === 'canhoto') c.canhoto = i.checked; else c[k] = +i.value / 100; BA.aplicar(r, c); saida(); });
  // arrastar: acha o botão (ou a alavanca) debaixo do dedo e muda o deslocamento dele
  const alvos = () => [r.querySelector('.manche'), ...r.querySelectorAll('.botoes [data-b]')].filter(Boolean), area = ed.querySelector('.bt-arrasto'); let pega = null;
  area.onpointerdown = e => { const v = alvos().map(b => ({ b, q: b.getBoundingClientRect() })).filter(x => e.clientX >= x.q.left - 8 && e.clientX <= x.q.right + 8 && e.clientY >= x.q.top - 8 && e.clientY <= x.q.bottom + 8); if (!v.length) return; e.preventDefault(); const b = v[v.length - 1].b, nome = b.classList.contains('manche') ? 'manche' : b.dataset.b, k = BA.chave(c, nome), p0 = c.pos[k] || [0, 0], esc = b.classList.contains('manche') ? 1 : (b.getBoundingClientRect().width / (b.offsetWidth * c.tam || 1)) || 1;
    pega = { id: e.pointerId, k, b, x0: e.clientX, y0: e.clientY, p0, esc }; b.classList.add('bt-pego'); try { area.setPointerCapture(e.pointerId); } catch (x) { /* segue */ } };
  area.onpointermove = e => { if (!pega || e.pointerId !== pega.id) return; const W = innerWidth, H = innerHeight, dx = (e.clientX - pega.x0) / pega.esc, dy = (e.clientY - pega.y0) / pega.esc; c.pos[pega.k] = [Math.max(-W, Math.min(W, pega.p0[0] + dx)), Math.max(-H, Math.min(H, pega.p0[1] + dy))]; BA.aplicar(r, c); };
  area.onpointerup = area.onpointercancel = e => { if (!pega || e.pointerId !== pega.id) return; const q = pega.b.getBoundingClientRect(); if (q.right < 20 || q.left > innerWidth - 20 || q.bottom < 20 || q.top > innerHeight - 20) { c.pos[pega.k] = pega.p0; BA.aplicar(r, c); } /* saiu da tela: volta */ pega.b.classList.remove('bt-pego'); pega = null; };
  const tecla = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); fim(false); } }; document.addEventListener('keydown', tecla, true);
  const fim = ok => { document.removeEventListener('keydown', tecla, true); if (ok) { c = BA.salvar(c); if (WF.UI && WF.UI.avisar) WF.UI.avisar('🎮 Botões salvos neste aparelho.'); } BA.aplicar(r, ok ? c : BA.ler()); r.classList.remove('bt-edit'); ed.remove(); if (demo) demo.remove(); if (o.aoFim) o.aoFim(!!ok); };
  ed.querySelector('[data-ok]').onclick = () => fim(true); ed.querySelector('[data-x]').onclick = () => fim(false);
  ed.querySelector('[data-zero]').onclick = () => { c = PADRAO(); BA.aplicar(r, c); ed.querySelector('[data-k=tam]').value = 100; ed.querySelector('[data-k=alfa]').value = 100; ed.querySelector('[data-k=canhoto]').checked = false; saida(); };
  ed.querySelector('[data-ok]').focus({ preventScroll: true }); return { fim };
};
if (typeof module !== 'undefined' && module.exports) module.exports = BA;
})(typeof window !== 'undefined' ? window : globalThis);
