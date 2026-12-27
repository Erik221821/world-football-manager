/* FESTAS: apresentação de cada título (uma por campeonato) e do técnico no clube novo.
   Só animação: não muda nada na carreira. Todos os desenhos são genéricos. */
(function (W) {
'use strict';
const Som = W.WFM.Som, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
/* campeonato: [cor 1, cor 2, cenário, efeito, entrada da taça, chamada, frase final] */
const TEMA = {
  A: ['#0b7a3e', '#f7d117', 'estadio', 'fogos', 'sobe', 'O Brasil tem um novo dono', 'Campeão em pontos corridos: o melhor do ano inteiro.'],
  B: ['#12508f', '#9fe0ff', 'faixas', 'papel', 'lado', 'De volta ao lugar de gente grande', 'O acesso veio com taça.'],
  C: ['#8a3b12', '#ffb35c', 'raios', 'serpentina', 'cai', 'Estrada, calor e muita luta', 'Quem viaja junto levanta junto.'],
  D: ['#5b2a86', '#ffd86b', 'ondas', 'baloes', 'zoom', 'O primeiro degrau é de ouro', 'Todo gigante começou assim.'],
  ING: ['#3d0f5c', '#43f0b4', 'cidade', 'laser', 'gira', 'A ilha inteira ouviu', 'Campeão na liga mais disputada do mundo.'],
  ESP: ['#b3122a', '#ffc72c', 'sol', 'petalas', 'sobe', 'Noite de festa na Espanha', 'Com a bola no pé e a taça na mão.'],
  ITA: ['#0a5f3c', '#e8313f', 'cortina', 'fumaca', 'luz', 'Um título de mestre', 'Defender também é arte.'],
  ALE: ['#14161a', '#e02b2b', 'faixas', 'faiscas', 'gira', 'Força, precisão e festa', 'A salva de prata é sua.'],
  FRA: ['#12337a', '#f0d48a', 'cidade', 'estrelas', 'luz', 'Luzes acesas em Paris', 'Classe do começo ao fim.'],
  POR: ['#0d6b45', '#e63946', 'ondas', 'fogos', 'lado', 'O mar trouxe a taça', 'Campeão em Portugal.'],
  ARG: ['#4ea3d9', '#ffffff', 'estadio', 'serpentina', 'cai', 'Papel picado até o chão', 'A hinchada não vai dormir.'],
  SAU: ['#0b5d3b', '#e9c46a', 'sol', 'moedas', 'zoom', 'Ouro no deserto', 'Reinado confirmado.'],
  EUA: ['#16264f', '#f04e4e', 'holofotes', 'estrelas', 'cai', 'Show time', 'Campeão de costa a costa.'],
  HOL: ['#d9571a', '#fff0dc', 'ondas', 'petalas', 'gira', 'A onda laranja passou', 'Futebol total, taça total.'],
  TUR: ['#a3121f', '#ffe3a3', 'ceu', 'faiscas', 'zoom', 'Entre dois continentes, um campeão', 'O caldeirão ferveu.'],
  MEX: ['#0f7a4f', '#ff5d8f', 'raios', 'bandeirinhas', 'lado', 'Que toque o mariachi', 'A festa vai até o amanhecer.'],
  copa: ['#0b3f8a', '#ffd23f', 'holofotes', 'papel', 'zoom', 'Do norte ao sul, só sobrou um', 'A copa mais democrática tem dono.'],
  lib: ['#7a1020', '#f1c40f', 'montanha', 'fumaca', 'sobe', 'A glória eterna', 'Altitude, pressão e coração: a América é sua.'],
  sula: ['#0e4d92', '#f26a3d', 'montanha', 'faiscas', 'lado', 'A grande conquista', 'Da fase de grupos ao topo do continente.'],
  ucl: ['#0a1550', '#bcd4ff', 'ceu', 'estrelas', 'luz', 'A noite das estrelas', 'A Europa inteira de pé.'],
  uel: ['#1b1b1f', '#ff7a1a', 'holofotes', 'fumaca', 'gira', 'Quinta-feira de gala', 'A taça mais pesada está com você.'],
  conc: ['#0f5c8c', '#c9f24b', 'globo', 'laser', 'cai', 'Do Alasca ao Panamá', 'O campeão da Concacaf.'],
  afc: ['#0a2f6b', '#37d5ff', 'globo', 'fogos', 'zoom', 'O leste se curva', 'O melhor de um continente gigante.'],
  inter: ['#11304d', '#f7d774', 'globo', 'moedas', 'gira', 'Continentes frente a frente', 'Um só clube no topo.'],
  mdc: ['#101010', '#e9b949', 'globo', 'fogos', 'luz', 'O planeta é seu', 'Campeão do mundo entre clubes.'],
  mundial: ['#101010', '#e9b949', 'globo', 'papel', 'sobe', 'O planeta é seu', 'Campeão do mundo entre clubes.'],
  cm: ['#0b6b3a', '#ffd700', 'globo', 'tudo', 'sobe', 'Um país inteiro na rua', 'Campeão do mundo. Para sempre.'],
  fac: ['#9c1c2b', '#f5f1e6', 'faixas', 'fumaca', 'sobe', 'A copa mais antiga', 'História escrita em cada fase.'],
  rey: ['#7c1430', '#f3c64b', 'cortina', 'moedas', 'cai', 'Digno de um rei', 'A coroa mudou de cabeça.'],
  cit: ['#0c6e54', '#f4f4f4', 'cidade', 'petalas', 'zoom', 'Mata-mata à italiana', 'Frieza de campeão.'],
  dfb: ['#1d1d1d', '#f4c430', 'raios', 'papel', 'luz', 'Berlim é o destino', 'Noventa minutos, um dono.'],
  cam: ['#0b3f8a', '#ffd23f', 'montanha', 'fogos', 'sobe', 'A América tem dono', 'Da Patagônia ao Caribe, só uma seleção canta.'],
  eur: ['#12307a', '#e8eefc', 'cidade', 'estrelas', 'luz', 'A Europa aos seus pés', 'Um mês de futebol, uma nação em festa.'],
  can: ['#0f6b35', '#f6b511', 'sol', 'bandeirinhas', 'gira', 'O tambor não para', 'O continente inteiro dança.'],
  asi: ['#7d1230', '#f0d48a', 'ceu', 'fogos', 'zoom', 'A maior festa do leste', 'De Tóquio a Riade, um só campeão.'],
  ouro: ['#7a5a08', '#ffe27a', 'holofotes', 'moedas', 'cai', 'Vale ouro', 'A taça brilha do seu lado.'],
  nlu: ['#1d2e5e', '#7fd6ff', 'faixas', 'laser', 'lado', 'Nação contra nação', 'A melhor da Liga das Nações.'],
  nlc: ['#0c4a6e', '#c9f24b', 'raios', 'papel', 'gira', 'Três Américas, um dono', 'Campeão da Liga das Nações.'],
  cfr: ['#1b3f94', '#ee3a43', 'sol', 'bandeirinhas', 'gira', 'A copa do povo francês', 'De aldeia em aldeia até a taça.'],
  tpt: ['#14633b', '#f2d13c', 'estadio', 'baloes', 'lado', 'Festa no relvado', 'A Taça é da casa.'],
  car: ['#2c7fb8', '#fff3b0', 'ondas', 'fogos', 'zoom', 'De Ushuaia a La Quiaca', 'Um país atravessado pela bola.'],
  ksc: ['#0d4f3c', '#f1d48a', 'cortina', 'estrelas', 'lado', 'Noite de realeza', 'Taça entregue pelas mãos do rei.'],
  uso: ['#1d2f6f', '#ff6161', 'cidade', 'serpentina', 'sobe', 'Aberta para todos, ganha por um', 'A copa mais velha da América.'],
  knv: ['#c94a12', '#cfe8ff', 'faixas', 'baloes', 'luz', 'Roterdã em festa', 'O último a cair foi o adversário.'],
  tkp: ['#8e1626', '#ffffff', 'ceu', 'laser', 'cai', 'Barulho até de manhã', 'A copa ficou em boas mãos.']
};
const PADRAO = ['#15426b', '#f2b705', 'holofotes', 'papel', 'zoom', 'É campeão', 'Uma conquista para a história.'];

// ---------- partículas ----------
function efeito(tela, tipo, cores) {
  const g = tela.getContext('2d'), P = []; let vivo = true, t = 0, ult = performance.now(), prox = 0; const R = Math.random, cor = () => cores[Math.floor(R() * cores.length)];
  const medir = () => { tela.width = tela.clientWidth; tela.height = tela.clientHeight; }; medir(); const L = () => tela.width, A = () => tela.height;
  const tipos = tipo === 'tudo' ? ['fogos', 'papel', 'estrelas', 'serpentina'] : [tipo];
  const nasce = {
    fogos() { const x = L() * (.12 + R() * .76), y = A() * (.1 + R() * .4), c = cor(), n = 46; for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = 90 + R() * 150; P.push({ k: 'f', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 95, vida: 1.5, v0: 1.5, c, r: 2.6 }); } return .42; },
    papel() { for (let i = 0; i < 3; i++) P.push({ k: 'q', x: R() * L(), y: -12, vx: (R() - .5) * 60, vy: 90 + R() * 90, g: 12, vida: 9, c: cor(), r: 5 + R() * 5, a: R() * 6, va: (R() - .5) * 9 }); return .03; },
    serpentina() { P.push({ k: 's', x: R() * L(), y: -30, vx: (R() - .5) * 50, vy: 120 + R() * 70, g: 0, vida: 9, c: cor(), r: 3, a: R() * 6, va: 4 + R() * 3 }); return .07; },
    estrelas() { P.push({ k: 'e', x: R() * L(), y: R() * A(), vx: 0, vy: -8, g: 0, vida: 1.6, v0: 1.6, c: cor(), r: 4 + R() * 11, a: R() * 3, va: 1 }); return .035; },
    petalas() { P.push({ k: 'p', x: R() * L() * 1.2, y: -12, vx: -40 - R() * 40, vy: 55 + R() * 50, g: 0, vida: 14, c: cor(), r: 6 + R() * 6, a: R() * 6, va: 1.6 }); return .05; },
    baloes() { P.push({ k: 'b', x: R() * L(), y: A() + 30, vx: (R() - .5) * 24, vy: -80 - R() * 70, g: 0, vida: 14, c: cor(), r: 13 + R() * 12, a: R() * 6, va: 1 }); return .16; },
    faiscas() { for (const x of [.12, .88]) for (let i = 0; i < 3; i++) P.push({ k: 'f', x: L() * x, y: A() * .98, vx: (R() - .5) * 170, vy: -300 - R() * 320, g: 420, vida: 1.5, v0: 1.5, c: cor(), r: 2 }); return .018; },
    fumaca() { const e = R() < .5; P.push({ k: 'n', x: e ? -30 : L() + 30, y: A() * (.72 + R() * .3), vx: (e ? 1 : -1) * (50 + R() * 70), vy: -22 - R() * 22, g: 0, vida: 5, v0: 5, c: cor(), r: 34 + R() * 46 }); return .07; },
    moedas() { P.push({ k: 'm', x: R() * L(), y: -14, vx: (R() - .5) * 30, vy: 150 + R() * 130, g: 90, vida: 7, c: R() < .7 ? '#f5c73c' : cor(), r: 8 + R() * 5, a: R() * 6, va: 7 }); return .045; },
    laser() { if (P.length < 9) P.push({ k: 'l', x: R() < .5 ? 0 : L(), y: A(), vx: 0, vy: 0, g: 0, vida: .85, v0: .85, c: cor(), r: 2, a: -R() * 1.7 - .7, va: (R() - .5) * 1.6 }); return .06; },
    bandeirinhas() { for (let i = 0; i < 2; i++) P.push({ k: 't', x: R() * L(), y: -14, vx: Math.sin(t) * 40, vy: 70 + R() * 60, g: 0, vida: 14, c: cor(), r: 9 + R() * 7, a: 0, va: 2.4 }); return .06; }
  };
  const desenha = {
    f(p, o) { g.globalAlpha = o; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }, q(p) { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.abs(Math.cos(p.a * 1.7)) + .15); g.fillRect(-p.r / 2, -p.r, p.r, p.r * 1.7); g.restore(); },
    s(p) { g.strokeStyle = p.c; g.lineWidth = p.r; g.beginPath(); for (let i = 0; i < 12; i++) g.lineTo(p.x + Math.sin(p.a + i * .8) * 9, p.y - i * 7); g.stroke(); },
    e(p, o) { g.globalAlpha = Math.sin(o * Math.PI); const r = p.r; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .22 : r; g.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } g.fill(); },
    p(p) { g.save(); g.translate(p.x + Math.sin(p.a) * 18, p.y); g.rotate(p.a); g.beginPath(); g.ellipse(0, 0, p.r, p.r * .5, 0, 0, 7); g.fill(); g.restore(); },
    b(p) { const x = p.x + Math.sin(p.a) * 10; g.globalAlpha = .92; g.beginPath(); g.ellipse(x, p.y, p.r * .86, p.r, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, p.y + p.r); g.lineTo(x, p.y + p.r * 2.4); g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(x - p.r * .3, p.y - p.r * .35, p.r * .16, p.r * .28, .5, 0, 7); g.fill(); },
    n(p, o) { const k = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (1.9 - o)); g.globalAlpha = o * .42; k.addColorStop(0, p.c); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(p.x - p.r * 2, p.y - p.r * 2, p.r * 4, p.r * 4); },
    m(p) { g.save(); g.translate(p.x, p.y); g.scale(Math.abs(Math.cos(p.a)) + .08, 1); g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,50,0,.5)'; g.lineWidth = 2; g.stroke(); g.restore(); },
    l(p, o) { g.globalAlpha = o * .8; g.strokeStyle = p.c; g.lineWidth = p.r + 1; const d = Math.hypot(L(), A()), a = p.x ? Math.PI - p.a : p.a; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); g.stroke(); },
    t(p) { const x = p.x + Math.sin(p.a) * 22; g.beginPath(); g.moveTo(x - p.r, p.y); g.lineTo(x + p.r, p.y); g.lineTo(x, p.y + p.r * 1.6); g.fill(); }
  };
  (function laco(agora) {
    if (!vivo || !tela.isConnected) return; const dt = Math.min(.05, Math.max(0, (agora - ult) / 1000 || 0)); ult = agora; t += dt; if (Math.abs(tela.clientWidth - tela.width) > 2) medir(); g.globalAlpha = 1; g.clearRect(0, 0, L(), A());
    if ((prox -= dt) <= 0 && P.length < 460) prox = Math.min(...tipos.map(k => nasce[k]()));
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a = (p.a || 0) + (p.va || 0) * dt; p.vida -= dt; if (p.vida <= 0 || p.y > A() + 80 || p.y < -90) { P.splice(i, 1); continue; } g.globalAlpha = 1; g.fillStyle = p.c; desenha[p.k](p, p.v0 ? p.vida / p.v0 : 1); }
    requestAnimationFrame(laco);
  })(ult);
  return () => { vivo = false; };
}
const cena = { globo: '<svg viewBox="0 0 200 200"><g fill="none" stroke="currentColor" stroke-width=".8"><circle cx="100" cy="100" r="92"/><ellipse cx="100" cy="100" rx="60" ry="92"/><ellipse cx="100" cy="100" rx="24" ry="92"/><path d="M8 100h184M20 55h160M20 145h160M44 26h112M44 174h112"/></g></svg>', cidade: '<svg viewBox="0 0 400 120" preserveAspectRatio="none"><path fill="currentColor" d="M0 120V70h22V50h20v34h16V36h14V20h8v16h14v48h18V58h30v30h12V30l14-22 14 22v58h18V64h26v22h14V44h24v40h16V24h10V8h6v16h10v62h20V56h28v30h14V40h22v44h30v36z"/></svg>', montanha: '<svg viewBox="0 0 400 120" preserveAspectRatio="none"><path fill="currentColor" d="M0 120V84l46-44 26 22 48-54 40 46 28-20 42 44 46-62 50 58 30-24 44 40v30z"/></svg>', estadio: '<svg viewBox="0 0 400 120" preserveAspectRatio="none"><path fill="currentColor" d="M0 120V34Q200 92 400 34v86z"/><path fill="none" stroke="currentColor" stroke-width="3" d="M30 44V4M370 44V4M18 6h24M358 6h24"/></svg>' };

function abrir(el, tempo, aoMostrar, aoFim) { // moldura comum: pular, continuar, tecla Enter e movimento reduzido
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, b = el.querySelector('button'); document.body.appendChild(el); let pronto = false, para = null;
  const mostra = () => { if (pronto) return; pronto = true; el.classList.add('pronto'); b.textContent = 'Continuar'; aoMostrar(); }, tm = setTimeout(mostra, calmo ? 0 : tempo); b.focus({ preventScroll: true });
  b.onclick = () => { if (!pronto) { clearTimeout(tm); return mostra(); } if (para) para(); el.remove(); aoFim(); }; return f => { if (calmo) return; para = f(); };
}
const Festas = {
  TEMA, efeito,
  titulo(o) { // { comp, nomeComp, taca, escudo, time, tecnico, ano, total, aoFim }
    const [c1, c2, fundo, fx, entra, lema, fim] = TEMA[o.comp] || PADRAO, el = document.createElement('div'); el.className = `intro festa cena-${fundo} entra-${entra}`; el.style.setProperty('--c1', c1); el.style.setProperty('--c2', c2); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${o.time.nome} campeão: ${o.nomeComp}`);
    el.innerHTML = `<div class="cenario" aria-hidden="true">${cena[fundo] || ''}</div><canvas></canvas><div class="chamada"><p>${esc(o.nomeComp)}</p><h2>${esc(lema)}</h2></div><div class="podio"><div class="taca-festa">${o.taca}</div><p class="rotulo">${esc(o.nomeComp)} ${o.ano}</p><h2>${esc(o.time.nome)}<br>é campeão!</h2><div class="quem-ganhou">${o.escudo}<span><b>${esc(o.tecnico)}</b>${esc(fim)}${o.total > 1 ? `<br>É a ${o.total}ª vez na história do clube.` : o.total === 1 ? '<br>É a primeira vez na história!' : ''}</span></div></div><button class="btn ouro">Pular</button>`;
    Som.fanfarra(Object.keys(TEMA).indexOf(o.comp) + 1, .25); const liga = abrir(el, 2600, () => { const i = Object.keys(TEMA).indexOf(o.comp) + 1; Som.fanfarra(i, 1); Som.gol(); const Mu = W.WFM.Musica, vale = () => el.isConnected, antiga = () => Mu.classico(i % 2 ? 'aida' : 'gloria', 18, .9); if (Mu) setTimeout(() => vale() && Mu.momento('titulo', { reserva: antiga, vale }), 1700); }, () => { if (W.WFM.Musica) W.WFM.Musica.fimMomento('titulo', 1.6); o.aoFim(); }); liga(() => efeito(el.querySelector('canvas'), fx, [c1, c2, o.time.cor, o.time.cor2, '#ffffff']));
  },
  homenagem(o) { // despedida de quem se aposenta no clube: { x, time, escudo, camisa, pos, opcoes, escolher, aoFim }
    const x = o.x, el = document.createElement('div'), n = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`, frases = [`Obrigado, ${x.nome.split(' ').pop()}!`, 'Ídolo não se aposenta', `Eterno camisa ${x.num}`], anos = Math.max(1, +x.anos || 1);
    el.className = 'intro homenagem pronto'; el.style.setProperty('--c1', o.time.cor); el.style.setProperty('--c2', o.time.cor2); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Homenagem a ${x.nome}`);
    el.innerHTML = `<div class="cenario" aria-hidden="true">${cena.estadio}</div><canvas></canvas><div class="faixas-h" aria-hidden="true">${frases.map(f => `<span>${esc(f)}</span>`).join('')}</div><div class="gente-h" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="--k:${i * 37 % 11};--p:${['#f1c9a5', '#8d5a3b', '#5b3a26', '#d9a47a'][i % 4]}"></i>`).join('')}</div><div class="podio"><p class="rotulo">${x.fiel ? 'Um clube só, a vida toda' : 'Fim de uma bela carreira'}</p><div class="dupla">${o.camisa}<div class="ficha-posse">${o.escudo}<div class="num-h">${n(+x.jogos, 'jogos')}${x.gols ? n(+x.gols, 'gols') : ''}${n(anos, anos > 1 ? 'temporadas' : 'temporada')}</div></div></div><h2>${esc(x.nome)}</h2><p class="txt-h">${esc(o.pos)}, ${+x.idade} anos, se aposenta no <b>${esc(o.time.nome)}</b>. Como o clube vai se despedir?</p><div class="ops-h">${o.opcoes.map(([k, t, d]) => `<button class="contrato" data-h="${k}"><strong>${esc(t)}</strong><small>${esc(d)}</small></button>`).join('')}</div></div>`;
    document.body.appendChild(el); const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, M = W.WFM.Musica, tela = el.querySelector('canvas'); let para = calmo ? null : efeito(tela, 'petalas', [o.time.cor, o.time.cor2, '#ffffff']); if (M) M.classico('valsa', 24, .8); el.querySelector('[data-h]').focus({ preventScroll: true });
    el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => {
      const txt = o.escolher(b.dataset.h), p = el.querySelector('.ops-h'); if (para) para(); para = calmo ? null : efeito(tela, 'tudo', [o.time.cor, o.time.cor2, '#ffffff', '#f2b705']); Som.gol(); el.classList.add('feita'); el.querySelector('.txt-h').textContent = txt; p.innerHTML = '<button class="btn ouro">Continuar</button>';
      p.firstChild.onclick = () => { if (para) para(); el.remove(); o.aoFim(); }; p.firstChild.focus({ preventScroll: true });
    });
  },
  capa(o) { // primeira página do jornal quando alguém troca o clube pelo rival
    const el = document.createElement('div'); el.className = 'intro capa-jornal'; el.style.setProperty('--c1', o.para.cor); el.style.setProperty('--c2', o.para.cor2); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Capa do jornal: ${o.nome} no rival`); const n = esc(o.nome.split(' ').pop().toUpperCase());
    el.innerHTML = `<article class="folha"><header><span>Edição especial</span><h1>${esc(o.veiculo || 'Jornal da Bola')}</h1><span>Temporada ${esc(o.ano)}</span></header><h2>${o.mau ? `${n} vai para o rival!` : `${n} trocou o rival por nós!`}</h2><div class="foto-j">${o.camisa}<div class="rota-j">${o.escudoDe}<i>➜</i>${o.escudoPara}</div></div><div class="cols"><p><b>${esc(o.nome)}</b>, ${esc(o.pos)}, ${+o.idade} anos e geral ${+o.g}, saiu do ${esc(o.de.nome)} e já vestiu a camisa do ${esc(o.para.nome)}${o.preco ? `, em um negócio de ${esc(o.preco)}` : ', sem custo'}.</p><p>${o.mau ? `A torcida do ${esc(o.de.nome)} não perdoa e promete vaias no próximo clássico.` : `A torcida do ${esc(o.para.nome)} já canta o nome do reforço. Do outro lado, só revolta.`}</p></div></article><button class="btn ouro">Pular</button>`;
    abrir(el, 900, () => { if (o.mau) Som.uuh(); else Som.fanfarra(7, .5); }, o.aoFim);
  },
  posse(o) { // técnico novo no clube ou na seleção: { time, escudo, camisa, tecnico, rotulo, frase, linhas, aoFim }
    if (W.WFM.CenasTela && !W.WFM.Direcao.calmo()) return void W.WFM.CenasTela.posse(o, o.aoFim); // em 3D, pelo túnel; daqui para baixo é a versão sem 3D
    const el = document.createElement('div'); el.className = 'intro posse ' + (o.selecao ? 'da-selecao' : ''); el.style.setProperty('--c1', o.time.cor); el.style.setProperty('--c2', o.time.cor2); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${o.tecnico} assume: ${o.time.nome}`);
    el.innerHTML = `<div class="cenario" aria-hidden="true">${cena.estadio}</div><canvas></canvas><div class="porta e" aria-hidden="true"></div><div class="porta d" aria-hidden="true"></div><div class="chamada">${o.escudo}</div><div class="podio"><p class="rotulo">${esc(o.rotulo)}</p><div class="dupla">${o.camisa}<div class="ficha-posse">${o.escudo}<ul>${o.linhas.map(([a, b]) => `<li><small>${esc(a)}</small><b>${esc(b)}</b></li>`).join('')}</ul></div></div><h2>${esc(o.tecnico)}</h2><p>novo técnico: <b>${esc(o.time.nome)}</b></p><p>“${esc(o.frase)}”</p></div><button class="btn ouro">Pular</button>`;
    const liga = abrir(el, 2100, () => Som.fanfarra(40, .6), o.aoFim); liga(() => efeito(el.querySelector('canvas'), o.grande ? 'papel' : 'estrelas', [o.time.cor, o.time.cor2, '#ffffff', '#f2b705']));
  }
};
W.WFM.Festas = Festas;
})(window);
