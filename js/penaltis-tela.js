/* Tela interativa da disputa de pênaltis. As regras e o sorteio ficam em penaltis.js e motor.js. */
(function (raiz) {
'use strict';
const { Visual: V, Som, Goleiro: GK, Motor: M } = raiz.WFM, ZONAS = ['Alto esquerda', 'Alto centro', 'Alto direita', 'Baixo esquerda', 'Baixo centro', 'Baixo direita'], LADOS = ['Esquerda', 'Centro', 'Direita'];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TXT = { GOL: 'GOL!', DEFENDIDO: 'DEFENDEU!', TRAVE: 'NA TRAVE!', FORA: 'PARA FORA!' };
// op = { cfg, disputa, humanos: {CASA: nome|null, FORA}, opcoes, aoCobrar(), aoFim() }
function abrir(el, op) {
  const d = op.disputa, kit = V.uniformes(op.cfg, op.opcoes.daltonico), time = { CASA: op.cfg.casa.time, FORA: op.cfg.fora.time }; let vivo = true, anim = null, passo = 0;
  el.innerHTML = `<section class="penaltis"><header class="placar-pen"></header><div class="pen-palco"><canvas width="900" height="480"></canvas><div class="pen-3d"></div><div class="pen-zonas"></div><div class="pen-aviso" hidden></div></div><div class="pen-acao painel"></div></section>`;
  const $ = s => el.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), acao = $('.pen-acao'), zonas = $('.pen-zonas');
  // ---------- cena em 3D: cobrança sempre no gol da direita, com a câmera atrás de quem bate ----------
  let leitor = null; const lin = { CASA: 0, FORA: 0 }, P = new Map(), co = { P, bola: { x: 94, y: 34, z: 0 }, evento: { tipo: 'PENALTI' }, posse: 'CASA', torcida: { CASA: .4, FORA: .4 }, painel: { g: '0 x 0', t: 'PÊNALTIS' } };
  try { if (raiz.WFM.Leitor3D && op.opcoes.pen3D !== false) leitor = new raiz.WFM.Leitor3D($('.pen-3d'), op.cfg, { daltonico: op.opcoes.daltonico, camera: 'penalti' }); } catch (e) { leitor = null; } el.querySelector('.penaltis').classList.toggle('tem3d', !!leitor);
  if (leitor) for (const L of ['CASA', 'FORA']) d.cfg[L].forEach(q => { const gol = q === d.cfg.goleiros[L]; P.set(q.j.id, { id: q.j.id, lado: L, j: q.j, slot: [gol ? 'GOL' : 'MEI'], x: 52.5, y: 34, vel: 0, dir: 0, passo: 0, acao: null, ta: 0, lado_m: 1 }); });
  function destino(r) { // onde a bola cruza a linha do gol, em metros
    const h = M.hash(d.cfg.seed, 'alvo', d.hist.length) % 100 / 100, l = r.zona % 3 - 1, alto = r.zona < 3; let y = 34 + l * (2.35 + h * .75) + (l ? 0 : (h - .5) * .7), z = alto ? 1.55 + h * .55 : .3 + h * .35;
    if (r.resultado === 'FORA') { if (l && !alto) y = 34 + l * (4.15 + h * .6); else z = 2.85 + h * .7; } else if (r.resultado === 'TRAVE') { if (l) y = 34 + l * 3.66; else z = 2.44; } return { y, z };
  }
  function preparar3D(p) { // quem espera fica abraçado no meio-campo; cobrador e goleiro nos seus lugares
    if (!leitor) return; let n = { CASA: 0, FORA: 0 }; for (const a of P.values()) { a.vel = 0; a.ta = 0; a.salto = null; const i = n[a.lado]++; if (a.id === p.cobrador.j.id) Object.assign(a, { x: 91.3, y: 33.1, dir: .3, acao: null }); else if (a.id === p.goleiro.j.id) Object.assign(a, { x: 104.6, y: 34, dir: Math.PI, acao: null }); else Object.assign(a, { x: 54, y: a.lado === 'CASA' ? 20 + i * 1.15 : 37 + i * 1.15, dir: 0, acao: 'abraco' }); }
    Object.assign(co.bola, { x: 94, y: 34, z: 0 }); co.evento = { tipo: 'PENALTI', time: p.time }; co.posse = p.time;
  }
  function mover3D(a, dt) { // a = { t: segundos desde a partida do cobrador, p, r }
    const c = P.get(a.p.cobrador.j.id), g = P.get(a.p.goleiro.j.id), r = a.r, B = co.bola; for (const x of P.values()) x.ta += dt; if (!r) { g.y = 34 + Math.sin(passo * 1.7) * .35; return; }
    const T0 = .95, T = .46, q = a.alvo = a.alvo || destino(r), tg = T * .955, defende = r.resultado === 'DEFENDIDO', yk = 34 + (q.y - 34) * .955, zk = Math.max(.15, q.z);
    if (a.t < T0) { const k = a.t / T0; c.x = 91.3 + 2.15 * k; c.y = 33.1 + .62 * k; c.vel = 4.4; c.passo += dt * 10; c.dir = .28; }
    else { c.vel = 0; if (!a.foi) { a.foi = true; c.acao = 'chuta'; c.ta = 0; } const t = a.t - T0; if (c.acao === 'chuta' && t > .3) c.acao = null; if (t > .15 && t < 1) { c.y -= dt * 2.1; c.x += dt * .5; } /* abre para a câmera ver o gol */
      if (!a.pulou && t > .08) { a.pulou = true; g.y = 34; g.salto = GK.plano(34, yk, zk, defende, defende ? undefined : r.lado - 1); g.salto.v = 1 / (tg - .08); g.acao = g.salto.parado ? 'defende' : 'mergulha'; g.lado_m = g.salto.s; g.ta = t - .08; }
      if (t <= tg || !defende && t <= T) { const k = t / T; B.x = 94 + 11 * k; B.y = 34 + (q.y - 34) * k; B.z = q.z * k + Math.sin(Math.PI * Math.min(1, k)) * .32; if (defende && t > tg - dt) { B.y = yk; B.z = zk; } }
      else { const v = t - (defende ? tg : T); if (!a.ver) a.ver = { vx: 0, vy: 0, vz: 0, h: M.hash(d.cfg.seed, 'rebote', d.hist.length) % 100 / 100 }; const w = a.ver; if (!w.on) { w.on = true; const l = Math.sign(q.y - 34) || 1; if (defende) Object.assign(w, { vx: -3.5 - w.h * 4, vy: l * (3 + w.h * 4), vz: 2.5 }); else if (r.resultado === 'TRAVE') Object.assign(w, Math.abs(q.y - 34) > 3 ? { vx: -8, vy: -l * 2.5, vz: 1 } : { vx: -6, vy: l * 1.5, vz: 4 }); else if (r.resultado === 'GOL') Object.assign(w, { vx: 9, vy: (q.y - 34) * .9, vz: 0 }); else Object.assign(w, { vx: 22, vy: (q.y - 34) * 2, vz: 3 }); }
        B.x += w.vx * dt; B.y += w.vy * dt; w.vz -= 9.8 * dt; B.z += w.vz * dt; if (B.z < 0) { B.z = 0; w.vz *= -.45; w.vx *= .8; w.vy *= .8; } if (r.resultado === 'GOL' && B.x > 106.55) { B.x = 106.55; w.vx = 0; w.vy *= .6; }
        if (v > .25 && !a.festa) { a.festa = true; const gol = r.resultado === 'GOL', feliz = gol ? a.p.time : a.p.rival; co.evento = gol ? { tipo: 'GOL', time: a.p.time } : { tipo: 'DEFESA', time: a.p.rival }; c.ta = 0; c.acao = gol ? 'comemora' : 'lamenta'; for (const x of P.values()) if (x !== c && x !== g) { x.ta = 0; x.acao = x.lado === feliz ? 'comemora' : 'abraco'; } } }
    }
  }
  function cena3D(a, dt) {
    if (a.p) mover3D(a, dt); const r = a.r, fim = r && a.festa, feliz = fim ? (r.resultado === 'GOL' ? a.p.time : a.p.rival) : null; for (const L of ['CASA', 'FORA']) co.torcida[L] += ((fim ? (L === feliz ? 1 : .05) : r ? .6 : .4) - co.torcida[L]) * Math.min(1, dt * 4);
    co.painel = { g: `${d.placar.CASA} x ${d.placar.FORA}`, t: 'PÊNALTIS' }; leitor.desenhar(co, dt);
    if (zonas.firstChild) { const A = leitor.projetar(105, 34 - 3.66, 2.44), Z = leitor.projetar(105, 34 + 3.66, 0), s = zonas.style; s.left = A[0] * 100 + '%'; s.top = A[1] * 100 + '%'; s.width = (Z[0] - A[0]) * 100 + '%'; s.height = (Z[1] - A[1]) * 100 + '%'; }
  }
  function placar() {
    const linha = L => { const h = d.hist.filter(x => x.time === L), n = Math.max(d.serie, d.n.CASA, d.n.FORA); return `<div class="pen-linha">${V.escudo(time[L], 34)}<b>${esc(time[L].nome)}</b><span class="pen-bolas">${Array.from({ length: n }, (_, i) => `<i class="${h[i] ? (h[i].resultado === 'GOL' ? 'ok' : 'erro') : ''}" title="${h[i] ? h[i].resultado : 'a cobrar'}">${h[i] ? (h[i].resultado === 'GOL' ? '✓' : '✕') : ''}</i>`).join('')}</span><strong>${d.placar[L]}</strong></div>`; };
    $('.placar-pen').innerHTML = linha('CASA') + linha('FORA');
  }
  // torcida atrás do gol: metade de cada time, pulando conforme o lance
  const gente = []; for (let l = 0; l < 11; l++) for (let i = 0; i < 47; i++) { const q = (l * 47 + i) * 7919 % 1009; if (q % 11) gente.push({ x: i * 19.6 + (l % 2) * 9 - 4 + q % 5, y: 34 + l * 25, e: .78 + l * .035, L: i < 24 ? 'CASA' : 'FORA', f: q % 63 / 10, c: q % 10, s: q % 5 }); }
  const animo = { CASA: .3, FORA: .3 };
  function torcida(a) {
    const r = a.r, fim = r && a.k > .66, feliz = fim ? (r.resultado === 'GOL' ? a.p.time : a.p.rival) : null;
    for (const L of ['CASA', 'FORA']) { const alvo = fim ? (L === feliz ? 1 : .04) : r ? .5 : .28; animo[L] += (alvo - animo[L]) * .12; }
    for (const t of gente) {
      const v = animo[t.L], K = kit[t.L], j = Math.abs(Math.sin(passo * (3 + v * 5) + t.f)) * (2 + v * 17), x = t.x, y = t.y - j, w = 15 * t.e; g.fillStyle = t.c < 6 ? K.camisa : t.c < 8 ? K.detalhe : ['#d9d4c7', '#6d7986'][t.c - 8]; g.fillRect(x - w / 2, y, w, 19 * t.e);
      g.fillStyle = V.PELE[t.s]; g.beginPath(); g.arc(x, y - 5 * t.e, 5.6 * t.e, 0, 7); g.fill(); if (v > .6) { g.fillRect(x - w * .72, y - 15 * t.e, 3.4, 18 * t.e); g.fillRect(x + w * .5, y - 15 * t.e, 3.4, 18 * t.e); }
    }
    for (let i = 0; i < 8; i++) { const L = i < 4 ? 'CASA' : 'FORA', v = animo[L], K = kit[L], x = 50 + i * 112, y = 120 + (i % 3) * 42; g.save(); g.translate(x, y); g.rotate(Math.sin(passo * (1.8 + v * 3) + i) * (.12 + v * .4)); g.fillStyle = '#d8d2c0'; g.fillRect(-1.5, -78, 3, 82); for (let k = 0; k < 2; k++) { g.fillStyle = k ? K.detalhe : K.camisa; g.beginPath(); for (let n = 0; n <= 6; n++) g.lineTo(n * 10, -78 + k * 18 + Math.sin(passo * 7 + n + i) * n * .8); for (let n = 6; n >= 0; n--) g.lineTo(n * 10, -60 + k * 18 + Math.sin(passo * 7 + n + i) * n * .8); g.fill(); } g.restore(); }
    g.fillStyle = 'rgba(8,18,28,.28)'; g.fillRect(0, 0, 900, 318); if (feliz && Math.random() < .5) { g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const t = gente[Math.floor(Math.random() * gente.length)]; g.beginPath(); g.arc(t.x, t.y, 7, 0, 7); g.fill(); } }
  }
  function cena(a) { // a = {k: 0..1, r: resultado, p: cobrança}
    const W = 900, H = 480, c = g.createLinearGradient(0, 0, 0, 260); c.addColorStop(0, '#0c1826'); c.addColorStop(1, '#22364a'); g.fillStyle = c; g.fillRect(0, 0, W, H);
    torcida(a);
    g.fillStyle = '#2a7a45'; g.fillRect(0, 318, W, 162); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 9; i += 2) g.fillRect(i * 100, 318, 100, 162);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 330); g.lineTo(W, 330); g.moveTo(90, 330); g.lineTo(20, 392); g.lineTo(880, 392); g.lineTo(810, 330); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); for (let x = 210; x <= 690; x += 16) { g.moveTo(x, 110); g.lineTo(x + (450 - x) * .06, 322); } for (let y = 110; y <= 322; y += 15) { g.moveTo(210, y); g.lineTo(690, y); } g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(210, 332); g.lineTo(210, 108); g.lineTo(690, 108); g.lineTo(690, 332); g.stroke();
    const p = a.p; if (!p) return; const k = a.k, r = a.r, voo = Math.max(0, Math.min(1, (k - .35) / .3)), cor = kit[p.rival].gol;
    // destino da bola
    let bx = 450, by = 442, bt = 10;
    if (r) { const l = r.zona % 3, alto = r.zona < 3; let dx = [270, 450, 630][l], dy = alto ? 150 : 285; if (r.resultado === 'FORA') { dx = [150, 450, 750][l]; dy = alto || l === 1 ? 62 : 290; } if (r.resultado === 'TRAVE') { dx = [210, 450, 690][l]; dy = l === 1 ? 108 : alto ? 150 : 270; } bx += (dx - 450) * voo; by += (dy - 442) * voo - Math.sin(voo * Math.PI) * 22; bt = 10 - 4 * voo; const v = Math.max(0, (k - .65) / .35); if (v && r.resultado === 'DEFENDIDO') { bx += (l === 0 ? -70 : l === 2 ? 70 : 30) * v; by += 60 * v; } if (v && r.resultado === 'TRAVE') { bx += (450 - dx) * .4 * v + (l === 1 ? 40 * v : 0); by += 90 * v; } if (v && r.resultado === 'GOL') by += (300 - dy) * Math.min(1, v * 1.2); }
    // goleiro
    const pulo = r ? Math.max(0, Math.min(1, (k - .38) / .27)) : 0, lado = r ? r.lado - 1 : 0, alto = r && r.zona < 3 && r.acertou; g.save(); const pega = r && r.resultado === 'DEFENDIDO', gz = r ? (pega ? alto : !(r.zona < 3)) : false, ang = lado ? lado * (gz ? .95 : 1.4) : 0, mx = lado ? (r && r.resultado !== 'DEFENDIDO' && r.zona % 3 === r.lado ? 130 : 180) : pega ? 0 : r ? 46 : 0, my = gz ? 150 : lado ? 285 : alto ? 150 : 205; /* as luvas ficam a 150 px dos pés */ const px = 450 + (lado ? lado * mx - Math.sin(ang) * 150 : mx) * pulo + (r ? 0 : Math.sin(passo * 2) * 14), py = 330 + (lado ? my + Math.cos(ang) * 150 - 330 : my + 150 - 330 > 0 ? 0 : my + 150 - 330) * pulo; g.translate(px, py); g.rotate(ang * pulo); g.lineCap = 'round';
    const pele = V.PELE[p.goleiro.j.pele || 0]; g.strokeStyle = '#1a1f28'; g.lineWidth = 15; g.beginPath(); g.moveTo(-9, -52); g.lineTo(-15, -6); g.moveTo(9, -52); g.lineTo(15, -6); g.stroke(); g.strokeStyle = cor; g.lineWidth = 12; const br = r ? pulo : .25; g.beginPath(); g.moveTo(-18, -98); g.lineTo(-40 + 22 * br, -78 - 70 * br); g.moveTo(18, -98); g.lineTo(40 - 22 * br, -78 - 70 * br); g.stroke();
    g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * (40 - 22 * br), -78 - 70 * br, 9, 0, 7); g.fill(); } g.fillStyle = cor; g.beginPath(); g.roundRect(-24, -108, 48, 60, 12); g.fill(); g.fillStyle = pele; g.beginPath(); g.arc(0, -124, 15, 0, 7); g.fill(); g.fillStyle = V.CABELO[p.goleiro.j.cabelo || 0]; g.beginPath(); g.arc(0, -128, 15, Math.PI, 0); g.fill(); g.restore();
    // bola e cobrador (de costas)
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(bx, Math.min(450, 452 - voo * 118), bt, bt * .35, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, bt, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#222'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(bx + Math.cos(k * 20 + i * 2.1) * bt * .5, by + Math.sin(k * 20 + i * 2.1) * bt * .5, bt * .2, 0, 7); g.fill(); }
    const cor2 = r ? Math.min(1, k / .35) : 0, x = 330 + 88 * cor2, b = Math.sin(cor2 * 14) * 14 * (cor2 < 1 ? 1 : 0), ck = p.cobrador === d.cfg.goleiros[p.time] ? { camisa: kit[p.time].gol, detalhe: '#1a1f28' } : kit[p.time]; g.save(); g.translate(x, 476 - 8 * cor2); g.scale(1.05, 1.05); g.lineCap = 'round'; g.strokeStyle = V.PELE[p.cobrador.j.pele || 0]; g.lineWidth = 16; g.beginPath(); g.moveTo(-11, -62); g.lineTo(-13 - b, -8); g.moveTo(11, -62); g.lineTo(13 + b + (cor2 === 1 && k < .6 ? 24 : 0), -8 - (cor2 === 1 && k < .6 ? 16 : 0)); g.stroke(); g.lineWidth = 11; g.beginPath(); g.moveTo(-24, -116); g.lineTo(-38, -80 + b); g.moveTo(24, -116); g.lineTo(38, -80 - b); g.stroke();
    g.fillStyle = ck.detalhe; g.beginPath(); g.roundRect(-24, -78, 48, 28, 6); g.fill(); g.fillStyle = ck.camisa; g.beginPath(); g.roundRect(-28, -130, 56, 60, 12); g.fill(); g.fillStyle = V.contraste(ck.camisa); g.font = '800 28px Arial'; g.textAlign = 'center'; g.fillText(p.cobrador.j.num, 0, -90); g.fillStyle = V.PELE[p.cobrador.j.pele || 0]; g.beginPath(); g.arc(0, -146, 17, 0, 7); g.fill(); g.fillStyle = V.CABELO[p.cobrador.j.cabelo || 0]; g.beginPath(); g.arc(0, -149, 17, 0, 7); g.fill(); g.restore();
  }
  let atual = { k: 0, p: null, r: null }, ult = performance.now();
  (function laco(t) { if (!vivo || !document.contains(cv)) { vivo = false; if (leitor) { leitor.fechar(); leitor = null; } return; } const dt = Math.max(0, Math.min(.05, (t - ult) / 1000 || 0)); ult = t; passo += dt; if (anim) anim(dt); if (leitor) cena3D(atual, dt); else cena(atual); requestAnimationFrame(laco); })(ult);
  function escolherZonas(nomes, aoMudar, sel) {
    zonas.className = 'pen-zonas ' + (nomes.length === 3 ? 'tres' : 'seis'); let v = sel === undefined ? null : sel;
    zonas.innerHTML = nomes.map((n, i) => `<button type="button" data-i="${i}" aria-label="${n}" title="${n}">${nomes.length === 3 ? `<span>${n}</span>` : '<i></i>'}</button>`).join('');
    zonas.onclick = e => { const b = e.target.closest('button'); if (!b) return; v = +b.dataset.i; zonas.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); aoMudar(v); };
  }
  const info = p => `<p class="pen-info"><b>${p.subita ? 'Morte súbita' : 'Cobrança ' + p.numero}</b> · ${esc(time[p.time].nome)}${p.decisiva ? ' · <em>Cobrança decisiva</em>' : ''}${p.cobrador && p.cobrador.nervo ? ` · 💓 <em>${esc(p.cobrador.nome || (p.cobrador.j || {}).nome || 'O cobrador')} está nervoso</em>` : ''}</p>`;
  function dica(j) { const n = ['esquerdo', 'central', 'direito'], i = j.tend.indexOf(Math.max(...j.tend)); return `Olheiro: ${esc(j.nome)} bate ${j.tend[i]}% no ${i === 1 ? 'meio' : 'canto ' + n[i]}.`; }
  const avancado = !!op.opcoes.penAvancado, pular = () => '<button class="btn mini" data-resto>Simular o resto da disputa</button>';
  const ligarPular = () => { acao.querySelector('[data-resto]').onclick = () => { d.simularAteFim(); op.aoCobrar && op.aoCobrar(); placar(); terminar(); }; };
  function cobrador(p, pronto) {
    let z = null, parar = null;
    if (!avancado) { // simples: um toque no gol e a bola parte
      acao.innerHTML = info(p) + `<h3>${esc(p.cobrador.j.nome)} na bola</h3><p>Toque no gol, no lugar onde quer chutar.</p>` + pular(); ligarPular(); return escolherZonas(ZONAS, v => pronto({ zona: v, forca: 65, timing: null }));
    }
    acao.innerHTML = info(p) + `<h3>${esc(p.cobrador.j.nome)} na bola</h3><p>Finalização ${p.cobrador.j.attr.fin} · Frieza ${p.cobrador.j.attr.fri} · ${esc(p.cobrador.j.pers)}. Escolha uma das 6 zonas do gol.</p><label class="campo">Força <input type="range" min="20" max="100" value="65" id="pen-forca"><output>65</output></label><div class="timing" hidden><i></i><b></b></div><button class="btn ouro" id="pen-bater" disabled>Cobrar</button>`;
    const bt = $('#pen-bater'), f = $('#pen-forca'); f.oninput = () => f.nextElementSibling.textContent = f.value;
    escolherZonas(ZONAS, v => { z = v; bt.disabled = false; });
    bt.onclick = () => {
      const barra = $('.timing'), m = barra.querySelector('b');
      if (!parar) { barra.hidden = false; bt.textContent = 'Parar no centro!'; let t = 0; parar = { v: 0 }; anim = dt => { t += dt; parar.v = Math.sin(t * (3.2 + f.value / 40)); m.style.left = 50 + parar.v * 48 + '%'; }; return; }
      anim = null; pronto({ zona: z, forca: +f.value, timing: Math.max(0, 1 - Math.abs(parar.v) * 1.35) });
    };
  }
  function goleiro(p, pronto) {
    if (!avancado) { acao.innerHTML = info(p) + `<h3>Você é ${esc(p.goleiro.j.nome)}, no gol</h3><p>Toque no lado para onde quer pular. ${dica(p.cobrador.j)}</p>` + pular(); ligarPular(); return escolherZonas(LADOS, v => pronto({ lado: v, esperar: false })); }
    acao.innerHTML = info(p) + `<h3>${esc(p.goleiro.j.nome)} no gol</h3><p>Reflexo ${p.goleiro.j.attr.ref} · Pênaltis ${p.goleiro.j.attr.pen}. ${dica(p.cobrador.j)}</p><label class="campo caixa"><input type="checkbox" id="pen-esperar"> Esperar um instante (lê chutes fracos, defende um pouco menos)</label><button class="btn ouro" id="pen-pular" disabled>Pular</button>`;
    let l = null; const b = $('#pen-pular'); escolherZonas(LADOS, v => { l = v; b.disabled = false; }); b.onclick = () => pronto({ lado: l, esperar: $('#pen-esperar').checked });
  }
  function passar(nome, txt, ok) { zonas.innerHTML = ''; acao.innerHTML = `<h3>Passe o aparelho para ${esc(nome)}</h3><p>${txt}</p><button class="btn ouro">Estou pronto</button>`; el.classList.add('coberto'); acao.querySelector('button').onclick = () => { el.classList.remove('coberto'); ok(); }; }
  function revelar(p, e, f) {
    zonas.innerHTML = ''; acao.innerHTML = info(p) + `<h3>${esc(p.cobrador.j.nome)} parte para a bola...</h3>`; const r = d.cobrar(e, f); op.aoCobrar && op.aoCobrar();
    preparar3D(p); atual = { k: 0, t: 0, p, r }; let bateu = false, revelou = false, esperar = 0; const av = $('.pen-aviso'); Som.apito();
    anim = dt => {
      atual.t += dt; atual.k = leitor ? Math.min(1, atual.t < .95 ? atual.t / .95 * .35 : .35 + (atual.t - .95) / 1.9 * .65) : Math.min(1, atual.k + dt / 1.35); if (!bateu && atual.k >= .35) { bateu = true; Som.chute(); }
      if (!revelou && (leitor ? atual.festa : atual.k > .66)) { revelou = true; av.hidden = false; av.textContent = TXT[r.resultado]; av.className = 'pen-aviso ' + (r.resultado === 'GOL' ? 'ok' : 'erro'); (r.resultado === 'GOL' ? Som.gol : Som.uuh)(); placar(); }
      if (atual.k >= 1 && (esperar += dt) > .9) { anim = null; av.hidden = true; proxima(); }
    };
  }
  function proxima() {
    placar(); const p = d.proximo(); if (!p) return terminar();
    preparar3D(p); atual = { k: 0, p, r: null }; const hc = op.humanos[p.time], hg = op.humanos[p.rival], ia = d.ia();
    const bate = ok => hc ? cobrador(p, ok) : ok(ia.esc), pega = ok => hg ? goleiro(p, ok) : ok(ia.def);
    if (hc && hg) passar(hc, `${esc(hg)}, não vale olhar! Agora é a escolha do cobrador.`, () => bate(e => passar(hg, 'A escolha do cobrador está guardada. Escolha o lado do goleiro.', () => pega(f => revelar(p, e, f)))));
    else if (hc || hg) bate(e => pega(f => revelar(p, e, f)));
    else { zonas.innerHTML = ''; acao.innerHTML = info(p); let t = 0; anim = dt => { if ((t += dt) > .35) { anim = null; revelar(p, ia.esc, ia.def); } }; }
  }
  function terminar() {
    const v = time[d.vencedor]; zonas.innerHTML = ''; if (leitor) { co.evento = { tipo: 'GOL', time: d.vencedor }; atual = { k: 0, p: null, r: null }; for (const a of P.values()) { a.ta = 0; a.vel = 0; a.acao = a.lado === d.vencedor ? 'comemora' : 'lamenta'; } } Som.gol(); acao.innerHTML = `<h3>${esc(v.nome)} vence nos pênaltis: ${d.placar.CASA} a ${d.placar.FORA}</h3><button class="btn ouro">Continuar</button>`;
    acao.querySelector('button').onclick = () => { vivo = false; op.aoFim(d); };
  }
  proxima();
}
raiz.WFM.PenaltisTela = { abrir };
})(window);
