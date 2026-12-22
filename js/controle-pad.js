/* CONTROLE (GAMEPAD): botões configuráveis, navegação dos menus pelo controle e a tela "Configurar controle".
   Os jogos (arcade, futsal, mundo aberto) leem os botões por WFM.Pad.b(p, 'x'); fora do jogo, o direcional anda pelos botões da tela. */
(function (raiz) {
  'use strict';
  const WF = raiz.WFM = raiz.WFM || {}; if (typeof document === 'undefined') return;
  const PADRAO = { x: 0, o: 1, q: 2, t: 3, l1: 4, r1: 5, l2: 6, r2: 7, sel: 8, start: 9, cima: 12, baixo: 13, esq: 14, dir: 15 };
  const PASSOS = [['x', '✕ (A no Xbox)', 'o botão de baixo', 'Passe · sem a bola, pressionar · confirmar nos menus'], ['o', '○ (B no Xbox)', 'o botão da direita', 'Cruzar · sem a bola, carrinho · voltar nos menus'], ['q', '▢ (X no Xbox)', 'o botão da esquerda', 'Chute · sem a bola, chamar um colega para pressionar'], ['t', '△ (Y no Xbox)', 'o botão de cima', 'Enfiada · sem a bola, goleiro sai'], ['l1', 'L1 (LB no Xbox)', 'o botão de ombro da esquerda', 'Trocar de jogador · aba anterior nos menus'], ['r1', 'R1 (RB no Xbox)', 'o botão de ombro da direita', 'Correr · próxima aba nos menus'], ['r2', 'R2 (RT no Xbox)', 'o gatilho da direita', 'Finta'], ['l2', 'L2 (LT no Xbox)', 'o gatilho da esquerda', 'Correr (outro jeito)'], ['start', 'START / OPTIONS (☰ no Xbox)', 'o botão de pausa', 'Pausar o jogo']];
  const lerMapa = () => { try { const s = JSON.parse(localStorage.getItem('wfm_pad') || 'null'); if (s && s.mapa) return s; } catch (e) { /* sem acesso */ } return null; };
  let salvo = lerMapa(); const Pad = WF.Pad = { mapa: { ...PADRAO, ...(salvo ? salvo.mapa : {}) }, jogoT: -1e9, trava: 0, PADRAO, PASSOS };
  Pad.pads = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected);
  Pad.b = (p, nome) => { const i = Pad.mapa[nome]; const k = p && i !== undefined && i >= 0 ? p.buttons[i] : null; return !!k && (k.pressed || k.value > .5); };
  Pad.livre = () => performance.now() > Pad.trava; // depois de um clique no menu, o jogo só volta a ler os botões quando a pessoa solta
  Pad.usou = () => { Pad.jogoT = performance.now(); }; // os jogos avisam que estão lendo o controle
  Pad.conectado = () => Pad.pads().length > 0;
  Pad.salvar = mapa => { Pad.mapa = { ...PADRAO, ...mapa }; try { localStorage.setItem('wfm_pad', JSON.stringify({ mapa: Pad.mapa, id: (Pad.pads()[0] || {}).id || '' })); } catch (e) { /* sem espaço */ } salvo = lerMapa(); };
  Pad.restaurar = () => { Pad.mapa = { ...PADRAO }; try { localStorage.removeItem('wfm_pad'); } catch (e) { /* sem acesso */ } salvo = null; };
  Pad.nome = n => ({ x: '✕', o: '○', q: '▢', t: '△', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', start: 'START' })[n] || n;

  // ---------- tela de configuração: aperte cada botão quando o jogo pedir ----------
  let cfgAberta = null;
  Pad.configurar = aoFim => {
    if (cfgAberta) return; const el = document.createElement('div'); el.className = 'pad-cfg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Configurar controle'); document.body.appendChild(el);
    const novo = {}, usados = new Set(); let i = 0, antes = null, raf = 0, espera = performance.now() + 500;
    const pinta = () => { if (i >= PASSOS.length) { el.innerHTML = `<div class="pad-caixa"><h2>🎮 Controle configurado!</h2><p>Os botões ficaram assim:</p><ul class="pad-lista">${PASSOS.map(([k, n, , f]) => `<li><b>${n.split(' ')[0]}</b> botão ${novo[k] === undefined ? '— (não usado)' : novo[k]} <span>${f}</span></li>`).join('')}</ul><div class="acoes"><button class="btn ouro" data-ok>Pronto</button><button class="btn" data-de>Fazer de novo</button></div></div>`; el.querySelector('[data-ok]').onclick = fim; el.querySelector('[data-de]').onclick = () => { i = 0; usados.clear(); for (const k in novo) delete novo[k]; espera = performance.now() + 400; pinta(); }; foco(el.querySelector('[data-ok]')); return; }
      const [, n, onde, f] = PASSOS[i]; el.innerHTML = `<div class="pad-caixa"><p class="pad-passo">Botão ${i + 1} de ${PASSOS.length}</p><h2>Aperte ${esc(n)}</h2><p>É ${esc(onde)} do controle.</p><p class="pad-faz">${esc(f)}</p><div class="pad-barra"><i style="width:${Math.round(i / PASSOS.length * 100)}%"></i></div><div class="acoes"><button class="btn" data-pula>Pular este</button><button class="btn" data-sai>Cancelar</button></div><p class="pad-dica">${Pad.conectado() ? 'Controle encontrado. Aperte o botão pedido.' : '⚠️ Nenhum controle encontrado. Ligue o controle e aperte qualquer botão.'}</p></div>`;
      el.querySelector('[data-pula]').onclick = () => { i++; espera = performance.now() + 250; pinta(); }; el.querySelector('[data-sai]').onclick = () => fechar(false); };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const fechar = ok => { cancelAnimationFrame(raf); el.remove(); cfgAberta = null; Pad.trava = performance.now() + 500; if (aoFim) aoFim(ok); };
    const fim = () => { Pad.salvar(novo); fechar(true); };
    const laco = () => { raf = requestAnimationFrame(laco); const p = Pad.pads()[0]; if (!p) { antes = null; return; } const agora = p.buttons.map(b => b.pressed || b.value > .5);
      if (i >= PASSOS.length) { if (antes && performance.now() > espera) { const k = agora.findIndex((v, n) => v && !antes[n]); if (k >= 0 && k === (novo.x === undefined ? 0 : novo.x)) { antes = agora; return fim(); } if (k >= 0 && k === (novo.o === undefined ? 1 : novo.o)) { const r = el.querySelector('[data-de]'); if (r) r.click(); } } antes = agora; return; } // na tela final: ✕ confirma, ○ refaz
      if (antes && performance.now() > espera) { const k = agora.findIndex((v, n) => v && !antes[n] && !usados.has(n)); if (k >= 0) { novo[PASSOS[i][0]] = k; usados.add(k); i++; espera = performance.now() + 250; pinta(); } }
      antes = agora; };
    cfgAberta = el; pinta(); laco();
  };

  // ---------- navegação dos menus pelo controle ----------
  const SEL = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"]), tr[data-id], tr[data-ver], [data-tl], [data-of], [data-musica], th';
  const visivel = e => { if (e.disabled || e.closest('[hidden]') || e.closest('[aria-hidden="true"]')) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return e === document.activeElement && r.width > 1; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; };
  const SOBRE = ['.pad-cfg', '#modal:not([hidden])', '.arc-menu:not([hidden])', '.fs-menu:not([hidden])', '#maPn:not([hidden])'];
  const escopo = () => { for (const s of SOBRE) { const e = document.querySelector(s); if (e && e.getClientRects().length) return { e, sobre: true }; } return { e: document.getElementById('app') || document.body, sobre: false }; };
  const alvos = r => [...r.querySelectorAll(SEL)].filter(e => (e.tagName !== 'TH' || getComputedStyle(e).cursor === 'pointer') && visivel(e));
  let atual = null; const foco = e => { if (!e) return; if (atual && atual !== e) atual.classList.remove('pad-foco'); atual = e; e.classList.add('pad-foco'); try { e.focus({ preventScroll: true }); } catch (x) { /* nada */ } e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  const centro = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
  const andar = (dx, dy, R) => {
    const v = alvos(R); if (!v.length) return; if (!atual || !R.contains(atual) || !visivel(atual)) return foco(v.find(e => e.matches('[data-go], .ouro, .btn.ouro')) || v[0]);
    const [x0, y0] = centro(atual); let m = null; for (const e of v) { if (e === atual) continue; const [x, y] = centro(e), ax = x - x0, ay = y - y0, frente = ax * dx + ay * dy; if (frente < 4) continue; const lado = Math.abs(ax * dy - ay * dx), s = frente + lado * 2.4; if (!m || s < m.s) m = { e, s }; } if (m) foco(m.e);
    else { const sc = rolavel(atual); if (sc) sc.scrollBy({ top: dy * 120, left: dx * 120 }); }
  };
  const rolavel = e => { for (let p = e && e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (p.scrollHeight > p.clientHeight + 4 || p.scrollWidth > p.clientWidth + 4)) return p; } return document.scrollingElement; };
  const ativar = () => { const e = atual; if (!e || !e.isConnected) return; Pad.trava = performance.now() + 450;
    if (e.tagName === 'SELECT') { const n = e.options.length; if (n) { e.selectedIndex = (e.selectedIndex + 1) % n; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } return; }
    if (e.tagName === 'INPUT' && /^(checkbox|radio)$/.test(e.type)) { e.click(); return; } if (e.tagName === 'INPUT' && e.type === 'range') return; if (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') { e.focus(); return; }
    e.click(); };
  const ajustar = (e, d) => { if (!e) return false; if (e.tagName === 'INPUT' && e.type === 'range') { const s = +e.step || 1; e.value = Math.min(+e.max || 100, Math.max(+e.min || 0, +e.value + d * s)); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; } if (e.tagName === 'SELECT' && e.options.length) { e.selectedIndex = (e.selectedIndex + d + e.options.length) % e.options.length; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; } return false; };
  const voltar = R => { Pad.trava = performance.now() + 450; if (R.matches && R.matches('.arc-menu') && R.dataset.modo === 'pausa') { const g = R.querySelector('[data-go]'); if (g) { g.click(); return; } } const v = alvos(R), b = v.find(e => /^(✕|×)$/.test(e.textContent.trim()) || e.matches('[data-x], [data-x3], [data-sai], .ma-x, [aria-label="Fechar"]')) || v.find(e => /^(←|⬅|‹)?\s*(Voltar|Fechar|Cancelar|Sair|Continuar|Menu|Início|Inicio)\b/i.test(e.textContent.trim()) || /Voltar|Fechar/i.test(e.getAttribute('aria-label') || '')); if (b) { b.click(); return; } document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); };
  const aba = (d, R) => { const g0 = [...R.querySelectorAll('.pf-abas button')].filter(visivel), g = g0.length ? g0 : [...R.querySelectorAll('[role=tab], .abas button, .tabs button, .seg button, [aria-pressed]')].filter(visivel); if (!g.length) return; let i = g.findIndex(e => e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.classList.contains('on') || e.classList.contains('ativa')); i = ((i < 0 ? 0 : i + d) + g.length) % g.length; Pad.trava = performance.now() + 450; g[i].click(); foco(g[i]); };
  let ant = {}, rep = 0, tRep = 0, pendente = false;
  const laco = t => {
    requestAnimationFrame(laco); if ((t | 0) % 8 === 0) legenda(); if (cfgAberta) return; const p = Pad.pads()[0]; if (!p) { ant = {}; return; } modoTec = false;
    const R = escopo(), jogo = performance.now() - Pad.jogoT < 300; if (jogo && !R.sobre) { ant = {}; if (atual) { atual.classList.remove('pad-foco'); atual = null; } return; } // em campo o controle é do jogo
    if (pendente && !jogo) { pendente = false; return Pad.configurar(); }
    if (!atual || !R.e.contains(atual) || !atual.isConnected || (t | 0) % 6 === 0 && !visivel(atual)) { const v = alvos(R.e); if (v.length) foco(v.find(e => e.matches('[data-go], .btn.ouro')) || v[0]); } // o foco já começa no botão principal
    const ax = (p.axes[0] || 0), ay = (p.axes[1] || 0), b = n => Pad.b(p, n), k = { cima: b('cima') || ay < -.55, baixo: b('baixo') || ay > .55, esq: b('esq') || ax < -.55, dir: b('dir') || ax > .55, x: b('x'), o: b('o'), l1: b('l1'), r1: b('r1') }, novo = n => k[n] && !ant[n];
    const dir = k.cima ? [0, -1] : k.baixo ? [0, 1] : k.esq ? [-1, 0] : k.dir ? [1, 0] : null;
    if (dir) { const pri = !(ant.cima || ant.baixo || ant.esq || ant.dir); if (pri || t - tRep > (rep > 2 ? 90 : 170)) { if (pri) { rep = 0; tRep = t + 200; } else { rep++; tRep = t; } if (dir[1] === 0 && atual && R.e.contains(atual) && ajustar(atual, dir[0])) { /* ajustou o valor */ } else andar(dir[0], dir[1], R.e); } } else rep = 0;
    if (novo('x')) { if (!atual || !R.e.contains(atual) || !visivel(atual)) andar(0, 1, R.e); else ativar(); }
    if (novo('o')) voltar(R.e); if (novo('l1')) aba(-1, R.e); if (novo('r1')) aba(1, R.e);
    const sy = p.axes[3] || 0; if (Math.abs(sy) > .3) { const sc = rolavel(atual || R.e) || document.scrollingElement; sc.scrollBy(0, sy * 14); }
    ant = k;
  };
  addEventListener('gamepadconnected', e => { const p = e.gamepad; if (!p) return; const av = document.getElementById('aviso'); const fora = p.mapping !== 'standard' && !salvo; if (av) { av.textContent = fora ? '🎮 Controle conectado. Vamos configurar os botões dele.' : '🎮 Controle conectado. Use o direcional para andar nos menus e ✕ para escolher.'; av.classList.add('on'); setTimeout(() => av.classList.remove('on'), 3500); } if (fora) pendente = true; });
  // ---------- teclado nos menus: setas andam entre os botões, Enter confirma, Esc volta, Q e E trocam de aba ----------
  const JOGOS = '.arcade, .fs-jogo, .ma-jogo, #pen, #ent, .pad-cfg'; let modoTec = false;
  const emJogo = R => !R.sobre && !!document.querySelector(JOGOS);
  addEventListener('keydown', e => {
    if (!e.isTrusted || cfgAberta || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return; const R = escopo(); if (emJogo(R)) return;
    const t = e.target, campo = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(checkbox|radio|button)$/.test(t.type || '') || t.isContentEditable), d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if (d) { if (campo) return; e.preventDefault(); modoTec = true; if (!atual || !R.e.contains(atual) || !visivel(atual)) { const v = alvos(R.e); if (v.length) foco(v.find(x => x.matches('[data-go], .btn.ouro, .t-hero')) || v[0]); } else andar(d[0], d[1], R.e); return; }
    if (campo) return;
    if (e.code === 'KeyQ' || e.code === 'KeyE') { modoTec = true; aba(e.code === 'KeyQ' ? -1 : 1, R.e); return; }
    if (e.code === 'Escape' || e.code === 'Backspace') { if (R.e.matches('.arc-menu, .fs-menu')) return; e.preventDefault(); modoTec = true; voltar(R.e); return; }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && atual && R.e.contains(atual) && !/^(BUTTON|A|SUMMARY|INPUT)$/.test(atual.tagName)) { e.preventDefault(); ativar(); }
  });
  // legenda no rodapé com os botões, como nos jogos de videogame
  let leg = null, legH = '';
  const legenda = () => { if (!document.body) return; const pad = Pad.conectado(), R = escopo(), mostra = (pad || modoTec) && !emJogo(R) && !cfgAberta;
    if (!leg) { leg = document.createElement('div'); leg.className = 'pad-legenda'; leg.setAttribute('aria-hidden', 'true'); document.body.appendChild(leg); }
    const abas = !!R.e.querySelector('.pf-abas button, .abas button, [role=tab]'), h = !mostra ? '' : pad ? `<span><i class="pl-a">A</i>Confirmar</span><span><i class="pl-b">B</i>Voltar</span>${abas ? '<span><i class="pl-o">LB</i><i class="pl-o">RB</i>Abas</span>' : ''}<span><i class="pl-d">✥</i>Navegar</span>` : `<span><i class="pl-k">Enter</i>Confirmar</span><span><i class="pl-k">Esc</i>Voltar</span>${abas ? '<span><i class="pl-k">Q</i><i class="pl-k">E</i>Abas</span>' : ''}<span><i class="pl-k">← ↑ → ↓</i>Navegar</span>`;
    if (h !== legH) { legH = h; leg.innerHTML = h; } leg.classList.toggle('on', !!h); };
  addEventListener('mousedown', () => { modoTec = false; if (atual) { atual.classList.remove('pad-foco'); atual = null; } }, true);
  requestAnimationFrame(laco);
})(typeof window !== 'undefined' ? window : globalThis);
