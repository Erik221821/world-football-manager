/* CONTROLE (GAMEPAD): botões configuráveis, navegação dos menus pelo controle e a tela "Configurar controle".
   Os jogos (arcade, futsal, mundo aberto) leem os botões por WFM.Pad.b(p, 'x'); fora do jogo, o direcional anda pelos botões da tela. */
(function (raiz) {
  'use strict';
  const WF = raiz.WFM = raiz.WFM || {};
  // passos dos números ajustados pelo controle: uns 5% do valor, num número redondo (100 → 5; 12.000 → 500); valores pequenos andam de 1 em 1
  const passo = (v, escala, st) => { st = +st > 0 ? +st : 1; const b = Math.max(Math.abs(+v || 0), Math.abs(+escala || 0)); if (b < 50) return st; const a = b * .05, p = Math.pow(10, Math.floor(Math.log10(a))), c = [1, 2, 5, 10].map(k => k * p).sort((x, y) => Math.abs(Math.log(x / a)) - Math.abs(Math.log(y / a)))[0]; return Math.max(st, c); };
  const vazio = x => x === undefined || x === null || x === '' || isNaN(+x);
  const proximo = (v, d, o) => { o = o || {}; const mn = vazio(o.min) ? -Infinity : +o.min, mx = vazio(o.max) ? Infinity : +o.max, lim = n => Math.min(mx, Math.max(mn, n)); if (vazio(v)) return String(lim(!vazio(o.ref) ? +o.ref : isFinite(mn) ? mn : 0)); // campo vazio: começa na dica do campo
    v = +v; const p = passo(v, +v ? 0 : o.escala, o.step) * (o.mult || 1), dec = Math.min(6, (String(o.step || '').split('.')[1] || '').length); let n = d > 0 ? Math.floor(v / p + 1e-9) * p + p : Math.ceil(v / p - 1e-9) * p - p; return String(lim(+n.toFixed(dec))); };
  const PadNum = { passo, proximo }; if (typeof document === 'undefined') { WF.Pad = WF.Pad || { num: PadNum }; return; }
  const PADRAO = { x: 0, o: 1, q: 2, t: 3, l1: 4, r1: 5, l2: 6, r2: 7, sel: 8, start: 9, cima: 12, baixo: 13, esq: 14, dir: 15 };
  const PASSOS = [['x', '✕ (A no Xbox)', 'o botão de baixo', 'Passe · sem a bola, pressionar · confirmar nos menus'], ['o', '○ (B no Xbox)', 'o botão da direita', 'Cruzar · sem a bola, carrinho · voltar nos menus'], ['q', '▢ (X no Xbox)', 'o botão da esquerda', 'Chute · sem a bola, chamar um colega para pressionar'], ['t', '△ (Y no Xbox)', 'o botão de cima', 'Enfiada · sem a bola, goleiro sai'], ['l1', 'L1 (LB no Xbox)', 'o botão de ombro da esquerda', 'Trocar de jogador · aba anterior nos menus'], ['r1', 'R1 (RB no Xbox)', 'o botão de ombro da direita', 'Correr · próxima aba nos menus'], ['r2', 'R2 (RT no Xbox)', 'o gatilho da direita', 'Finta'], ['l2', 'L2 (LT no Xbox)', 'o gatilho da esquerda', 'Correr (outro jeito)'], ['start', 'START / OPTIONS (☰ no Xbox)', 'o botão de pausa', 'Pausar o jogo']];
  const lerMapa = () => { try { const s = JSON.parse(localStorage.getItem('wfm_pad') || 'null'); if (s && s.mapa) return s; } catch (e) { /* sem acesso */ } return null; };
  let salvo = lerMapa(); const Pad = WF.Pad = { num: PadNum, mapa: { ...PADRAO, ...(salvo ? salvo.mapa : {}) }, jogoT: -1e9, trava: 0, PADRAO, PASSOS };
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
  // ✕ escolhe · ○ volta · direcional anda · ✕ num número/barra entra no modo de ajuste (◀▶ muda, L2/R2 muda rápido) · lista abre numa janela · texto abre o teclado na tela
  // △ e ▢ são atalhos da tela (data-pad-t / data-pad-q; nas janelas: o botão dourado e o verde) · L1/R1 abas · L2/R2 sub-abas · START menu
  const SEL = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"]), tr[data-id], tr[data-ver], [data-tl], [data-of], [data-musica], th';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const visivel = (e, longe) => { if (e.disabled || e.closest('[hidden]') || e.closest('[aria-hidden="true"]')) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; if (!longe && (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth)) return e === document.activeElement && r.width > 1; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; };
  const JOGOS = '.arcade, .fs-jogo, .ma-jogo, #pen, #ent, .pad-cfg', PROPRIAS = '.pad-tec, .pad-opcoes, .pad-menu', DIALOGO = 'dialog[open], [role=dialog], [aria-modal="true"]';
  const SOBRE = ['#modal:not([hidden])', '.arc-menu:not([hidden])', '.fs-menu:not([hidden])', '#maPn:not([hidden])'];
  const aberta = e => { if (!e.isConnected || !e.getClientRects().length || e.closest('[hidden], [aria-hidden="true"]')) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .05; };
  const zDe = e => { for (let p = e; p && p !== document.body; p = p.parentElement) { const z = parseInt(getComputedStyle(p).zIndex, 10); if (z) return z; } return 0; };
  const alvos = (r, longe) => [...r.querySelectorAll(SEL)].filter(e => (e.tagName !== 'TH' || getComputedStyle(e).cursor === 'pointer') && visivel(e, longe));
  // qualquer camada por cima da tela (apresentações, ligações, TV, janelas novas) entra sozinha: elemento fixo grande, com botões, fora das partidas
  const camadas = () => { const v = [], area = innerWidth * innerHeight; for (const e of new Set([...document.body.children, ...document.querySelectorAll(DIALOGO)])) {
    if (e.id === 'app' || e.id === 'modal' || e === leg || e === bolhaEl || e.tagName === 'SCRIPT' || e.closest('#modal, ' + JOGOS) || e.querySelector(JOGOS) || !aberta(e)) continue;
    if (getComputedStyle(e).position !== 'fixed' && !e.matches(DIALOGO)) continue; const r = e.getBoundingClientRect(); if (r.width * r.height < area * .2 || !alvos(e).length) continue; v.push(e); } return v; };
  const escopo = () => { const p = [...document.querySelectorAll(PROPRIAS)].pop(); if (p) return { e: p, sobre: true };
    let m = null, mz = -1e9; for (const s of SOBRE) { const e = document.querySelector(s); if (e && e.getClientRects().length) { const z = zDe(e); if (z > mz) { m = e; mz = z; } } }
    for (const e of camadas()) { const z = zDe(e); if (z >= mz) { m = e; mz = z; } }
    return m ? { e: m, sobre: true } : { e: document.getElementById('app') || document.body, sobre: false }; };
  // o foco é lembrado por camada: a tela redesenhada (ou a janela que fecha) devolve o foco ao mesmo botão
  let atual = null, escAnt = null, modoTec = false; const marcaDe = new Map();
  const assinatura = e => { const a = [...e.attributes].filter(x => x.name === 'id' || x.name === 'name' || x.name === 'aria-label' || x.name.startsWith('data-')).map(x => x.name + '=' + x.value).join('|'); return e.tagName + '|' + (a || e.textContent.trim().slice(0, 40)); };
  const campoTxt = e => e.tagName === 'TEXTAREA' || e.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|reset|color|file|image)$/.test(e.type);
  const foco = e => { if (!e) return; if (atual && atual !== e) atual.classList.remove('pad-foco', 'pad-edita'); if (ed && ed.e !== e) sairEd(false); atual = e; e.classList.add('pad-foco'); if (escAnt && escAnt.contains(e)) marcaDe.set(escAnt, assinatura(e));
    if (campoTxt(e) && !modoTec) { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); } else try { e.focus({ preventScroll: true }); } catch (x) { /* nada */ } // no controle, campo de texto não ganha o foco de verdade: o teclado do celular não abre sozinho
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  const centro = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
  const andar = (dx, dy, R) => {
    const v = alvos(R); if (!v.length) return; if (!atual || !R.contains(atual) || !visivel(atual)) return foco(v.find(e => e.matches('[data-go], .ouro, .btn.ouro')) || v[0]);
    const [x0, y0] = centro(atual), melhor = l => { let m = null; for (const e of l) { if (e === atual) continue; const [x, y] = centro(e), ax = x - x0, ay = y - y0, frente = ax * dx + ay * dy; if (frente < 4) continue; const lado = Math.abs(ax * dy - ay * dx), s = frente + lado * 2.4; if (!m || s < m.s) m = { e, s }; } return m; };
    const m = melhor(v) || melhor(alvos(R, true).filter(e => !v.includes(e))); // nada à vista naquela direção: procura fora da tela e rola até lá
    if (m) foco(m.e); else { const sc = rolavel(atual, dy ? 'y' : 'x'); if (sc) sc.scrollBy({ top: dy * 120, left: dx * 120 }); }
  };
  const naLinha = (dx, R) => { if (!atual) return false; const [x0, y0, r0] = centro(atual); return alvos(R).some(e => { if (e === atual) return false; const [x, y, r] = centro(e); return (x - x0) * dx > 4 && Math.abs(y - y0) < (r0.height + r.height) / 2; }); };
  const rolavel = (e, eixo) => { for (let p = e && e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p), y = /(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 4, x = /(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 4; if (eixo === 'y' ? y : eixo === 'x' ? x : y || x) return p; } return document.scrollingElement; };
  const disparar = (e, fim) => { e.dispatchEvent(new Event('input', { bubbles: true })); if (fim) e.dispatchEvent(new Event('change', { bubbles: true })); };

  // ---------- números, barras e cores: ajustar com o direcional ----------
  const barra = e => !!e && e.tagName === 'INPUT' && e.type === 'range', ajustavel = e => !!e && (e.tagName === 'SELECT' || e.tagName === 'INPUT' && /^(number|range|color)$/.test(e.type));
  const CORES = ['#ffffff', '#111111', '#d62828', '#f77f00', '#fcbf49', '#2a9d3f', '#0b6e4f', '#1d4ed8', '#4cc9f0', '#14213d', '#7b2cbf', '#e5609b', '#8d5524', '#9ca3af'];
  let ed = null, pendMuda = null, tMuda = 0, bolhaEl = null, bolhaAte = 0;
  const mudar = (e, d, mult) => { const v0 = e.value; mult = mult || 1;
    if (e.tagName === 'SELECT') { if (!e.options.length) return false; let i = e.selectedIndex; for (let k = 0; k < e.options.length; k++) { i = (i + d + e.options.length) % e.options.length; if (!e.options[i].disabled) break; } e.selectedIndex = i; disparar(e, true); mostraBolha(e); return true; }
    if (e.type === 'range') { const mn = e.min === '' ? 0 : +e.min, mx = e.max === '' ? 100 : +e.max, st = +e.step || 1, p = mult > 1 ? Math.max(st, Math.round((mx - mn) / 10 / st) * st) : st; e.value = Math.min(mx, Math.max(mn, +e.value + d * p)); }
    else if (e.type === 'color') { const i = CORES.indexOf(e.value.toLowerCase()); e.value = CORES[((i < 0 ? 0 : i + d) + CORES.length) % CORES.length]; }
    else e.value = Pad.num.proximo(e.value, d, { min: e.min, max: e.max, step: e.step === 'any' ? '' : e.step, ref: e.placeholder, escala: e.dataset.escala || e.placeholder, mult });
    if (e.value === v0) return true; disparar(e, false); if (ed && ed.e === e) ed.mudou = true; else { pendMuda = e; tMuda = performance.now() + 550; } mostraBolha(e); return true; };
  const editar = e => { ed = { e, antes: e.value, mudou: false }; e.classList.add('pad-edita'); mostraBolha(e, true); };
  const sairEd = desfaz => { if (!ed) return; const { e, antes, mudou } = ed; ed = null; e.classList.remove('pad-edita'); if (desfaz && e.value !== antes) { e.value = antes; disparar(e, true); } else if (mudou && e.isConnected) disparar(e, true); bolhaAte = 0; mostraBolha(null); };
  const textoValor = e => e.tagName === 'SELECT' ? (e.options[e.selectedIndex] || {}).textContent || '' : e.type === 'color' ? '' : e.value === '' ? '—' : (+e.value).toLocaleString('pt-BR');
  const mostraBolha = (e, fixa) => { if (!e) { if (bolhaEl && !ed) bolhaEl.classList.remove('on'); return; }
    if (!bolhaEl) { bolhaEl = document.createElement('div'); bolhaEl.className = 'pad-bolha'; bolhaEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(bolhaEl); }
    const r = e.getBoundingClientRect(), cor = e.type === 'color' ? `<i style="background:${esc(e.value)}"></i>` : ''; bolhaEl.innerHTML = `<b>◀</b>${cor}<span>${esc(textoValor(e))}</span><b>▶</b>`;
    bolhaEl.style.left = Math.round(Math.min(innerWidth - 60, Math.max(60, r.left + r.width / 2))) + 'px'; const cima = r.top > 64; bolhaEl.style.top = Math.round(cima ? r.top - 8 : r.bottom + 8) + 'px'; bolhaEl.classList.toggle('baixo', !cima); bolhaEl.classList.add('on'); bolhaAte = fixa || ed ? 0 : performance.now() + 1100; };

  // ---------- janelas próprias do controle: lista de opções, teclado na tela e menu ----------
  const rotulo = e => { const l = e.closest('label'); if (l) { const c = l.cloneNode(true); c.querySelectorAll('select, input, textarea, small, output, button').forEach(x => x.remove()); const t = c.textContent.replace(/\s+/g, ' ').trim(); if (t) return t; } return e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.title || 'Escolha'; };
  const janela = (cls, titulo, miolo, rodape) => { const el = document.createElement('div'); el.className = 'pad-jan ' + cls; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', titulo); el.innerHTML = `<div class="pad-caixa"><h2>${esc(titulo)}</h2>${miolo}<div class="acoes">${rodape}</div></div>`; document.body.appendChild(el); el.addEventListener('click', ev => { if (ev.target === el) fechaJan(el); }); return el; };
  const fechaJan = el => { if (el.aoFechar) el.aoFechar(); el.remove(); Pad.trava = performance.now() + 400; };
  const abrirLista = s => { const bt = o => `<button type="button" class="btn${o.selected ? ' on ouro' : ''}" data-o="${o.index}" ${o.disabled ? 'disabled' : ''}>${esc(o.textContent)}</button>`; let h = '';
    for (const c of s.children) { if (c.tagName === 'OPTGROUP') { h += `<h3>${esc(c.label)}</h3>`; for (const o of c.children) h += bt(o); } else if (c.tagName === 'OPTION') h += bt(c); }
    const el = janela('pad-opcoes', rotulo(s), `<div class="pad-ops">${h}</div>`, '<button type="button" class="btn" data-sai>Cancelar</button>');
    el.querySelector('.pad-caixa').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.o !== undefined) { const n = +b.dataset.o; fechaJan(el); if (s.selectedIndex !== n) { s.selectedIndex = n; disparar(s, true); } } else fechaJan(el); });
    foco(el.querySelector('[data-o].on') || el.querySelector('[data-o]:not([disabled])')); };
  const LINHAS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKLÇ', 'ZXCVBNM-.\'', 'ÁÉÍÓÚÃÕÂÊÔ'];
  const abrirTeclado = inp => { const antes = inp.value, max = inp.maxLength > 0 ? inp.maxLength : 60; let txt = antes, caixa = 'auto';
    const el = janela('pad-tec', rotulo(inp), `<div class="pad-tec-txt"><span></span><i aria-hidden="true"></i></div><div class="pad-teclas">${LINHAS.map(l => `<div>${[...l].map(c => `<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>`).join('')}<div class="pad-tec-esp"><button type="button" data-k="mai">⇧ Maiúsc.</button><button type="button" data-k="esp" data-pad-t>Espaço</button><button type="button" data-k="apaga" data-pad-q>⌫ Apagar</button></div></div>`, '<button type="button" class="btn" data-sai>Cancelar</button><button type="button" class="btn ouro" data-k="ok">✔ Pronto</button>');
    const pinta = () => { const mai = caixa === 'MAI' || caixa === 'auto' && (!txt || / $/.test(txt)); el.querySelectorAll('[data-c]').forEach(b => { b.textContent = mai ? b.dataset.c : b.dataset.c.toLowerCase(); }); el.querySelector('.pad-tec-txt span').textContent = txt; const m = el.querySelector('[data-k=mai]'); m.classList.toggle('on', caixa === 'MAI'); m.textContent = caixa === 'MAI' ? '⇧ MAIÚSC.' : caixa === 'min' ? '⇧ minúsc.' : '⇧ Maiúsc.'; };
    const poe = v => { txt = v.slice(0, max); inp.value = txt; disparar(inp, false); pinta(); };
    const tec = ev => { if (!el.isConnected) return removeEventListener('keydown', tec, true); if (ev.ctrlKey || ev.altKey || ev.metaKey) return; const naTecla = ev.target && el.contains(ev.target) && ev.target.tagName === 'BUTTON';
      if (ev.key.length === 1) { ev.preventDefault(); poe(txt + ev.key); } else if (ev.key === 'Backspace') { ev.preventDefault(); poe(txt.slice(0, -1)); } else if (ev.key === 'Enter' && !naTecla) { ev.preventDefault(); fim(true); } else if (ev.key === 'Escape') { ev.preventDefault(); fim(false); } };
    const fim = ok => { if (!el.isConnected) return; removeEventListener('keydown', tec, true); fechaJan(el); if (!ok && inp.value !== antes) { inp.value = antes; disparar(inp, true); } else if (ok && txt !== antes) disparar(inp, true); };
    el.aoFechar = () => removeEventListener('keydown', tec, true);
    el.querySelector('.pad-caixa').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const k = b.dataset.k; if (b.dataset.c !== undefined) { poe(txt + b.textContent); } else if (k === 'mai') { caixa = caixa === 'auto' ? 'MAI' : caixa === 'MAI' ? 'min' : 'auto'; pinta(); } else if (k === 'esp') poe(txt + ' '); else if (k === 'apaga') poe(txt.slice(0, -1)); else if (k === 'ok') fim(true); else if (b.hasAttribute('data-sai')) fim(false); });
    addEventListener('keydown', tec, true); pinta(); foco(el.querySelector('[data-c="A"]')); el.pronto = () => fim(true); };
  const TAB_SEL = ['.pf-abas button', 'nav.abas button', '.sv-abas button', '[role=tablist] button', '[role=tab]'], SUB_SEL = ['.subabas button'];
  const grupo = (R, ls) => { for (const s of ls) { const g = [...R.querySelectorAll(s)].filter(e => !e.disabled && e.getClientRects().length && !e.closest('[hidden]')); if (g.length > 1) return g; } return null; };
  const ligado = e => e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-current') === 'true' || e.classList.contains('on') || e.classList.contains('ativa');
  const abrirMenu = () => { const app = document.getElementById('app') || document.body, abas = grupo(app, TAB_SEL) || [], subs = grupo(app, SUB_SEL) || [];
    const bt = (b, i, k) => `<button type="button" class="btn${ligado(b) ? ' on' : ''}" data-${k}="${i}">${esc(b.textContent.replace(/\s+/g, ' ').trim())}</button>`;
    const el = janela('pad-menu', 'Menu', `${abas.length ? `<h3>Ir para</h3><div class="pad-ops">${abas.map((b, i) => bt(b, i, 'm')).join('')}</div>` : ''}${subs.length ? `<h3>Nesta seção</h3><div class="pad-ops">${subs.map((b, i) => bt(b, i, 's')).join('')}</div>` : ''}<p class="pad-dica-menu">Dica: <b>L1</b>/<b>R1</b> trocam de aba sem abrir o menu.</p>`, '<button type="button" class="btn" data-k="topo">⬆ Ir para o topo</button><button type="button" class="btn" data-k="cfg">🎮 Configurar controle</button><button type="button" class="btn ouro" data-sai>Continuar</button>');
    el.querySelector('.pad-caixa').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; fechaJan(el); const k = b.dataset.k;
      const vai = x => { const sg = assinatura(x); x.click(); marcaDe.set(app, sg); }; if (b.dataset.m !== undefined) vai(abas[+b.dataset.m]); else if (b.dataset.s !== undefined) vai(subs[+b.dataset.s]); else if (k === 'cfg') Pad.configurar(); else if (k === 'topo') { scrollTo(0, 0); const r = rolavel(atual); if (r) r.scrollTop = 0; const v = alvos(app); if (v[0]) marcaDe.set(app, assinatura(v[0])); if (atual) atual.classList.remove('pad-foco'); atual = null; } });
    foco(el.querySelector('[data-m].on, [data-s].on') || el.querySelector('[data-sai]')); };

  // ---------- ações ----------
  const ativar = () => { const e = atual; if (!e || !e.isConnected) return; Pad.trava = performance.now() + 450;
    if (e.tagName === 'SELECT') return abrirLista(e);
    if (e.tagName === 'INPUT' && /^(number|range|color)$/.test(e.type)) return ed && ed.e === e ? sairEd(false) : editar(e);
    if (e.tagName === 'INPUT' && /^(checkbox|radio)$/.test(e.type)) return e.click();
    if (campoTxt(e)) return abrirTeclado(e);
    e.click(); };
  const voltar = R => { Pad.trava = performance.now() + 450; if (ed) return sairEd(true); if (R.matches && R.matches('.arc-menu') && R.dataset.modo === 'pausa') { const g = R.querySelector('[data-go]'); if (g) { g.click(); return; } } const v = alvos(R), b = v.find(e => /^(✕|×)$/.test(e.textContent.trim()) || e.matches('[data-x], [data-x3], [data-sai], .ma-x, [aria-label="Fechar"]')) || v.find(e => /^(←|⬅|‹)?\s*(Voltar|Fechar|Cancelar|Sair|Continuar|Menu|Início|Inicio)\b/i.test(e.textContent.trim()) || /Voltar|Fechar/i.test(e.getAttribute('aria-label') || '')); if (b) { b.click(); return; } document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); };
  const aba = (d, R, sub) => { const g = sub ? grupo(R, SUB_SEL) : grupo(R, TAB_SEL) || grupo(R, SUB_SEL); if (!g) return false; let i = g.findIndex(ligado); i = ((i < 0 ? 0 : i + d) + g.length) % g.length; Pad.trava = performance.now() + 450; const x = g[i], sg = assinatura(x); x.click(); if (x.isConnected) foco(x); else { marcaDe.set(R, sg); if (atual) atual.classList.remove('pad-foco'); atual = null; } return true; };
  const atalho = (R, q) => { if (!R) return null; const v = [...R.querySelectorAll(SEL)].filter(e => !e.disabled && e.getClientRects().length && !e.closest('[hidden], [aria-hidden="true"]')), a = v.find(e => e.matches(q ? '[data-pad-q]' : '[data-pad-t]')); if (a) return a; if (R.id === 'app' || R === document.body || R.matches(PROPRIAS + ', .arc-menu, .fs-menu')) return null; const c = v.filter(e => e.matches(q ? '.btn.verde' : '.btn.ouro') && e.closest('.acoes')); return c.length ? c[c.length - 1] : null; };
  const limpar = e => { if (e.tagName === 'INPUT' && e.type === 'number' && !e.required && e.value !== '') { e.value = ''; disparar(e, false); if (ed) ed.mudou = true; mostraBolha(e); } };

  let ant = {}, rep = 0, tRep = 0, pendente = false;
  const laco = t => {
    requestAnimationFrame(laco); if ((t | 0) % 8 === 0) legenda(); if (pendMuda && performance.now() > tMuda) { if (pendMuda.isConnected) pendMuda.dispatchEvent(new Event('change', { bubbles: true })); pendMuda = null; } if (bolhaAte && performance.now() > bolhaAte) { bolhaAte = 0; mostraBolha(null); }
    if (cfgAberta) return; const p = Pad.pads()[0]; if (!p) { ant = {}; return; } modoTec = false;
    const R = escopo(), jogo = performance.now() - Pad.jogoT < 300; if (jogo && !R.sobre) { ant = {}; if (atual) { atual.classList.remove('pad-foco'); atual = null; } sairEd(false); return; } // em campo o controle é do jogo
    if (pendente && !jogo) { pendente = false; return Pad.configurar(); }
    if (R.e !== escAnt) { if (escAnt && !aberta(escAnt)) marcaDe.delete(escAnt); escAnt = R.e; if (atual && !R.e.contains(atual)) { atual.classList.remove('pad-foco'); atual = null; } sairEd(false); }
    if (ed && (!ed.e.isConnected || ed.e !== atual)) sairEd(false);
    if (!atual || !R.e.contains(atual) || !atual.isConnected || (t | 0) % 6 === 0 && !visivel(atual)) { const v = alvos(R.e), m = marcaDe.get(R.e); if (v.length) foco((m && v.find(e => assinatura(e) === m)) || v.find(e => e.matches('[data-go], .btn.ouro')) || (v.includes(document.activeElement) ? document.activeElement : null) || v.find(e => e.closest('main, .pagina')) || v[0]); } // o foco volta ao mesmo botão ou começa no principal
    const ax = (p.axes[0] || 0), ay = (p.axes[1] || 0), b = n => Pad.b(p, n), k = { cima: b('cima') || ay < -.55, baixo: b('baixo') || ay > .55, esq: b('esq') || ax < -.55, dir: b('dir') || ax > .55, x: b('x'), o: b('o'), t: b('t'), q: b('q'), l1: b('l1'), r1: b('r1'), l2: b('l2'), r2: b('r2'), start: b('start') }, novo = n => k[n] && !ant[n];
    const dir = k.cima ? [0, -1] : k.baixo ? [0, 1] : k.esq ? [-1, 0] : k.dir ? [1, 0] : null, aqui = atual && R.e.contains(atual) ? atual : null, mult = rep > 24 ? 5 : rep > 10 ? 2 : 1;
    if (dir) { const pri = !(ant.cima || ant.baixo || ant.esq || ant.dir); if (pri || t - tRep > (rep > 2 ? (ed ? 70 : 90) : 170)) { if (pri) { rep = 0; tRep = t + 200; } else { rep++; tRep = t; }
      if (ed) mudar(ed.e, dir[0] || -dir[1], mult); // no modo de ajuste: → e ↑ aumentam, ← e ↓ diminuem; segurar acelera
      else if (dir[1] === 0 && barra(aqui) && !naLinha(dir[0], R.e)) mudar(aqui, dir[0], mult); // barra deslizante sozinha na linha: ◀▶ já muda o valor (lista, número e cor pedem ✕ antes, para o direcional não mudar nada sem querer)
      else andar(dir[0], dir[1], R.e); } } else rep = 0;
    const gat = k.l2 ? -1 : k.r2 ? 1 : 0; // L2/R2: passo grande no valor; fora dele, sub-abas
    if (gat && (novo('l2') || novo('r2') || rep === 0 && t - tRep > 160)) { const alvo = ed ? ed.e : ajustavel(aqui) && aqui.tagName !== 'SELECT' ? aqui : null; if (alvo) { mudar(alvo, gat, 10); tRep = t; } else if (novo('l2') || novo('r2')) aba(gat, R.e, true); }
    if (novo('x')) { if (!aqui || !visivel(aqui)) andar(0, 1, R.e); else ativar(); }
    if (novo('o')) voltar(R.e); if (novo('l1')) aba(-1, R.e); if (novo('r1')) aba(1, R.e);
    if (novo('t') && !ed) { const a = atalho(R.e, false); if (a) { Pad.trava = performance.now() + 450; a.click(); } }
    if (novo('q')) { if (ed) limpar(ed.e); else { const a = atalho(R.e, true); if (a) { Pad.trava = performance.now() + 450; a.click(); } } }
    if (novo('start')) { const tec = R.e.matches('.pad-tec') ? R.e : null; if (ed) sairEd(false); else if (tec) tec.pronto(); else if (R.e.matches('.pad-menu')) fechaJan(R.e); else if (!R.sobre) { Pad.trava = performance.now() + 450; abrirMenu(); } }
    const sy = p.axes[3] || 0; if (Math.abs(sy) > .3) { const sc = rolavel(atual || R.e, 'y') || document.scrollingElement; sc.scrollBy(0, sy * 14); }
    ant = k;
  };
  addEventListener('gamepadconnected', e => { const p = e.gamepad; if (!p) return; const av = document.getElementById('aviso'); const fora = p.mapping !== 'standard' && !salvo; if (av) { av.textContent = fora ? '🎮 Controle conectado. Vamos configurar os botões dele.' : '🎮 Controle conectado. Use o direcional para andar nos menus e ✕ para escolher.'; av.classList.add('on'); setTimeout(() => av.classList.remove('on'), 3500); } if (fora) pendente = true; });
  // ---------- teclado nos menus: setas andam entre os botões, Enter confirma, Esc volta, Q e E trocam de aba ----------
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
  // ---------- legenda no rodapé com os botões, como nos jogos de videogame ----------
  let leg = null, legH = '';
  const BOTOES = { ps: { x: ['✕', 'pl-cruz'], o: ['○', 'pl-bola'], t: ['△', 'pl-tri'], q: ['▢', 'pl-quad'], l1: ['L1', 'pl-o'], r1: ['R1', 'pl-o'], l2: ['L2', 'pl-o'], r2: ['R2', 'pl-o'], start: ['START', 'pl-o pl-st'] }, xb: { x: ['A', 'pl-a'], o: ['B', 'pl-b'], t: ['Y', 'pl-y'], q: ['X', 'pl-xx'], l1: ['LB', 'pl-o'], r1: ['RB', 'pl-o'], l2: ['LT', 'pl-o'], r2: ['RT', 'pl-o'], start: ['☰', 'pl-o'] } };
  const curto = s => { s = s.replace(/\s+/g, ' ').trim(); return s.length > 24 ? s.slice(0, 23) + '…' : s; };
  const legenda = () => { if (!document.body) return; const pp = Pad.pads()[0], pad = !!pp; if (!pad && !modoTec) { if (legH) { legH = ''; leg.innerHTML = ''; leg.classList.remove('on'); } return; } const R = escopo(), mostra = !emJogo(R) && !cfgAberta;
    if (!leg) { leg = document.createElement('div'); leg.className = 'pad-legenda'; leg.setAttribute('aria-hidden', 'true'); document.body.appendChild(leg); }
    let h = '';
    if (mostra && pad) { const B = BOTOES[/xbox|xinput|045e/i.test(pp.id || '') ? 'xb' : 'ps'], it = [], i = (ks, txt, extra) => it.push(`<span${extra ? ' class="pl-extra"' : ''}>${ks.map(k => B[k] ? `<i class="${B[k][1]}">${B[k][0]}</i>` : `<i class="pl-d">${k}</i>`).join('')}${esc(txt)}</span>`);
      const a = atual && R.e.contains(atual) ? atual : null;
      if (ed) { i(['◀▶'], 'Ajustar'); if (ed.e.type !== 'color') i(['l2', 'r2'], 'Rápido'); i(['x'], 'OK'); i(['o'], 'Desfazer'); if (ed.e.type === 'number' && !ed.e.required) i(['q'], 'Apagar', 1); }
      else if (R.e.matches('.pad-tec')) { i(['x'], 'Digitar'); i(['q'], 'Apagar'); i(['t'], 'Espaço'); i(['start'], 'Pronto'); i(['o'], 'Cancelar'); }
      else { i(['x'], !a ? 'Escolher' : a.tagName === 'SELECT' ? 'Abrir lista' : ajustavel(a) ? 'Ajustar' : campoTxt(a) ? 'Escrever' : 'Escolher'); i(['o'], 'Voltar');
        if (barra(a) && !naLinha(1, R.e) && !naLinha(-1, R.e)) i(['◀▶'], 'Mudar');
        const tt = atalho(R.e, false), tq = atalho(R.e, true); if (tt) i(['t'], curto(tt.getAttribute('aria-label') || tt.textContent)); if (tq) i(['q'], curto(tq.getAttribute('aria-label') || tq.textContent));
        const ab = grupo(R.e, TAB_SEL), sb = grupo(R.e, SUB_SEL); if (ab || sb) i(['l1', 'r1'], 'Abas', 1); if (ab && sb) i(['l2', 'r2'], 'Sub-abas', 1); if (!R.sobre) i(['start'], 'Menu', 1); }
      h = it.join(''); }
    else if (mostra) { const abas = !!(grupo(R.e, TAB_SEL) || grupo(R.e, SUB_SEL)); h = `<span><i class="pl-k">Enter</i>Confirmar</span><span><i class="pl-k">Esc</i>Voltar</span>${abas ? '<span><i class="pl-k">Q</i><i class="pl-k">E</i>Abas</span>' : ''}<span><i class="pl-k">← ↑ → ↓</i>Navegar</span>`; }
    if (h !== legH) { legH = h; leg.innerHTML = h; } leg.classList.toggle('on', !!h);
    if (h && atual && atual.isConnected) { const a = atual.getBoundingClientRect(), l = leg.getBoundingClientRect(), cobre = a.bottom > innerHeight - l.height - 24 && a.right > l.left && a.left < l.right; leg.classList.toggle('topo', cobre); } }; // a legenda sobe quando cobriria o botão escolhido
  addEventListener('mousedown', () => { modoTec = false; sairEd(false); if (atual) { atual.classList.remove('pad-foco'); atual = null; } }, true);
  Pad.nav = { escopo, alvos, get atual() { return atual; }, get editando() { return ed ? ed.e : null; } }; // para os testes e para depurar
  requestAnimationFrame(laco);
})(typeof window !== 'undefined' ? window : globalThis);
