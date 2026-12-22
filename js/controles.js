/* COMANDOS COMPARTILHADOS do mundo aberto e do futsal: teclado, controle de videogame (layout do PES) e toque na tela.
   ler() devolve { x, y, cx, cy, passe, chute, lanca, enfia, correr, troca, usar, carro, menu, acel, freio }. */
(function (W) {
'use strict';
const WF = W.WFM;
function Controles(raiz, botoes) { // botoes: [[chave, rótulo, classe]] desenhados na tela de toque
  const tq = new Set(), toque = matchMedia('(pointer:coarse)').matches, st = { jx: 0, jy: 0, bt: {}, cx: 0, cy: 0 }; let arr = null, ant = {};
  const kd = e => { if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; tq.add(e.code); if (/Arrow|Space/.test(e.code)) e.preventDefault(); }, ku = e => tq.delete(e.code), blur = () => tq.clear();
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', blur);
  let man = null, zona = null; if (toque && raiz) { // alavanca à esquerda e botões à direita
    raiz.insertAdjacentHTML('beforeend', `<div class="mx-manche"><i></i></div><div class="mx-botoes">${(botoes || []).map(([k, t, c]) => `<button type="button" data-k="${k}" class="${c || ''}">${t}</button>`).join('')}</div>`);
    man = raiz.querySelector('.mx-manche'); const bola = man.firstElementChild; let id = null, ox = 0, oy = 0;
    const mv = e => { for (const t of e.changedTouches) if (t.identifier === id) { const dx = t.clientX - ox, dy = t.clientY - oy, m = Math.hypot(dx, dy), r = 55, k = m > r ? r / m : 1; st.jx = dx * k / r; st.jy = dy * k / r; bola.style.transform = `translate(${dx * k}px,${dy * k}px)`; e.preventDefault(); } };
    man.addEventListener('touchstart', e => { const t = e.changedTouches[0], b = man.getBoundingClientRect(); id = t.identifier; ox = b.left + b.width / 2; oy = b.top + b.height / 2; mv(e); }, { passive: false }); man.addEventListener('touchmove', mv, { passive: false });
    const fim = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; st.jx = st.jy = 0; bola.style.transform = ''; } }; man.addEventListener('touchend', fim); man.addEventListener('touchcancel', fim);
    raiz.querySelectorAll('.mx-botoes [data-k]').forEach(b => { const k = b.dataset.k; b.addEventListener('touchstart', e => { st.bt[k] = true; b.classList.add('on'); e.preventDefault(); }, { passive: false }); const sol = () => { st.bt[k] = false; b.classList.remove('on'); }; b.addEventListener('touchend', sol); b.addEventListener('touchcancel', sol); });
    zona = e => { if (e.touches.length && !e.target.closest('.mx-manche,.mx-botoes,button')) { const t = e.touches[0]; if (arr) { st.cx += (t.clientX - arr[0]) * .01; st.cy += (t.clientY - arr[1]) * .01; } arr = [t.clientX, t.clientY]; } };
    raiz.addEventListener('touchmove', zona, { passive: true }); raiz.addEventListener('touchend', () => { arr = null; });
  }
  let rato = null; const md = e => { if (e.button === 0 && raiz && raiz.contains(e.target) && !e.target.closest('button,.mx-tela')) rato = [e.clientX, e.clientY]; }, mm = e => { if (rato) { st.cx += (e.clientX - rato[0]) * .006; st.cy += (e.clientY - rato[1]) * .006; rato = [e.clientX, e.clientY]; } }, mu = () => { rato = null; };
  addEventListener('mousedown', md); addEventListener('mousemove', mm); addEventListener('mouseup', mu);
  const ler = () => {
    const k = (...c) => c.some(x => tq.has(x)), c = { x: (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), y: (k('KeyS', 'ArrowDown') ? 1 : 0) - (k('KeyW', 'ArrowUp') ? 1 : 0), cx: st.cx, cy: st.cy,
      passe: k('KeyJ', 'KeyZ'), chute: k('KeyK', 'KeyX', 'Space'), lanca: k('KeyL', 'KeyC'), enfia: k('KeyI', 'KeyV'), correr: k('ShiftLeft', 'ShiftRight'), troca: k('KeyQ'), usar: k('KeyE', 'Enter'), carro: k('KeyF'), menu: k('Escape', 'KeyP'), mapa: k('KeyM'), acel: k('KeyW', 'ArrowUp'), freio: k('KeyS', 'ArrowDown'), pad: false };
    st.cx = st.cy = 0; if (man) { c.x += st.jx; c.y += st.jy; for (const b in st.bt) if (st.bt[b]) c[b] = true; if (st.jy < -.3) c.acel = true; if (st.jy > .5) c.freio = true; }
    if (navigator.getGamepads) for (const p of navigator.getGamepads()) { if (!p) continue; const P = W.WFM && W.WFM.Pad, IDX = { x: 0, o: 1, q: 2, t: 3, l1: 4, r1: 5, l2: 6, r2: 7, sel: 8, start: 9, cima: 12, baixo: 13, esq: 14, dir: 15 }, cru = n => P ? P.b(p, n) : !!(p.buttons[IDX[n]] && (p.buttons[IDX[n]].pressed || p.buttons[IDX[n]].value > .4)), ok = !P || P.livre(), b = n => ok && cru(n), ax = i => Math.abs(p.axes[i] || 0) > .18 ? p.axes[i] : 0; if (P) P.usou();
      c.x += ax(0) + (cru('dir') ? 1 : 0) - (cru('esq') ? 1 : 0); c.y += ax(1) + (cru('baixo') ? 1 : 0) - (cru('cima') ? 1 : 0); c.cx += ax(2) * .05; c.cy += ax(3) * .05; if (b('x')) c.passe = c.usar = true; if (b('o')) c.lanca = true; if (b('q')) c.chute = true; if (b('t')) c.enfia = c.carro = true; if (b('l1')) c.troca = true; if (b('r1')) c.correr = true; if (b('r2')) c.acel = true; if (b('l2')) c.freio = true; if (cru('start')) c.menu = true; if (b('sel')) c.mapa = true; c.pad = true;
      if (b('r2') || b('l2')) c.gatilho = true; }
    const m = Math.hypot(c.x, c.y); if (m > 1) { c.x /= m; c.y /= m; } const novo = {}; for (const q of ['passe', 'chute', 'lanca', 'enfia', 'troca', 'usar', 'carro', 'menu', 'mapa']) novo[q] = c[q] && !ant[q]; ant = { ...c }; c.novo = novo; return c;
  };
  const fechar = () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); removeEventListener('mousedown', md); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); };
  const vibrar = (f, ms) => { if (navigator.getGamepads) for (const p of navigator.getGamepads()) if (p && p.vibrationActuator && p.vibrationActuator.playEffect) p.vibrationActuator.playEffect('dual-rumble', { duration: ms || 300, strongMagnitude: f || .6, weakMagnitude: (f || .6) * .6 }).catch(() => {}); };
  return { ler, fechar, vibrar, toque };
}
WF.Controles = Controles;
})(window);
