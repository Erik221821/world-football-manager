/* ENTRADA EM CAMPO: chegada dos ônibus e, depois, uma sequência sorteada pelo jogo e pelo tipo de competição:
   aquecimento, saída do túnel com as crianças, hinos, escalação animada da TV, cumprimentos, mosaico da torcida,
   bandeira gigante da competição, foto oficial, fogos e papel picado e o sorteio com os capitães.
   As câmeras levam o selo da emissora do jogo (tv-graficos.js). Usa o leitor 3D; sem ele, a partida começa direto. */
(function (W) {
'use strict';
const WF = W.WFM, V = WF.Visual, Som = WF.Som, M = WF.Motor, I = WF.Identidade, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// o = { cfg, opcoes, rotulo, nomeComp, aoFim }
function abrir(el, o) {
  const cfg = o.cfg, A = cfg.casa.time, B = cfg.fora.time; let leitor; el.innerHTML = `<main class="entrada"><section class="palco"></section><div class="ent-flash" aria-hidden="true"></div><div class="ent-placar">${V.escudo(A, 44)}<span><small>${esc(o.rotulo)}</small><b>${esc(A.nome)} <i>x</i> ${esc(B.nome)}</b></span>${V.escudo(B, 44)}</div><div class="ent-parte"></div><div class="ent-letra" aria-live="polite"></div><div class="ent-rumo" aria-live="polite" hidden></div><div class="ent-botoes"><button class="btn" data-prox title="Pular esta parte (espaço)">Pular ⏭</button><button class="btn ouro" data-ja>Ir para o jogo</button></div></main>`;
  const $ = s => el.querySelector(s), palco = $('.palco'); try { leitor = new WF.Leitor3D(palco, cfg, { daltonico: o.opcoes.daltonico, camera: 'livre' }); } catch (e) { setTimeout(o.aoFim, 0); return () => {}; }
  const nar = new WF.Narrador(cfg), P = new Map(), T = { CASA: [], FORA: [] }, co = { P, bola: { x: 52.5, y: 34, z: 0 }, evento: { tipo: 'ENTRADA' }, posse: 'CASA', torcida: { CASA: .45, FORA: .4 }, painel: { g: 'x', t: 'HOJE' } }; let vivo = true, fase = -1, t = 0, ult = performance.now(), tempos = [], durF = 0;
  for (const L of ['CASA', 'FORA']) { const c = cfg[L.toLowerCase()], f = M.FORMACOES[c.formacao] ? c.formacao : '4-3-3', J = id => c.time.jogadores.find(j => j.id === id), ids = c.titulares ? M.completar(c.time, c.titulares, f) : M.escalar(c.time, f); M.FORMACOES[f].forEach((s, i) => { const j = J(ids[i]); if (!j) return; const a = { id: j.id, lado: L, j, slot: s, x: 52.5, y: 34, vel: 0, dir: 0, passo: i, acao: null, ta: 0, lado_m: 1 }; P.set(j.id, a); T[L].push(a); }); }
  const anda = (a, x, y, v, dt, vira) => { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), p = d > .03 ? Math.min(d, v * dt) : 0; if (p) { a.x += dx / d * p; a.y += dy / d * p; } a.vel += ((dt ? p / dt : 0) - a.vel) * Math.min(1, dt * 9); a.passo += p * 1.5; const al = a.vel > .5 ? Math.atan2(dy, dx) : vira === undefined ? a.dir : vira; let q = al - a.dir; q = Math.atan2(Math.sin(q), Math.cos(q)); a.dir += q * Math.min(1, dt * 8); return d < .1; };
  const cam = (de, para, fov, corta) => { const v = leitor.livre; leitor.livre = { de, para, fov, corta: corta || !!v && v.corta }; }, parte = (n, s) => { $('.ent-parte').innerHTML = `<b>${esc(n)}</b>${s ? `<span>${esc(s)}</span>` : ''}`; }, letra = s => { $('.ent-letra').textContent = s; };
  const PI2 = Math.PI / 2, nomeOrg = A.organizada || 'A torcida', selec = A.selecao, hinos = selec ? [A, B].map(x => ({ H: I.hinoPais(x), time: x })) : [{ H: I.hino(cfg.comp && cfg.comp !== 'liga' && cfg.comp !== 'pre' ? cfg.comp : WF.Dados.DIVISOES[cfg.div] || 'amistoso'), nome: o.nomeComp }];
  // quem mais aparece: o trio de arbitragem, as crianças que entram de mãos dadas e os preparadores do aquecimento
  const YL = 43.5, cer = leitor.cerimonia((A.selecao && !cfg.comp ? 'Amistoso' : o.nomeComp) || 'Amistoso'), trio = leitor.trio(), CR = { CASA: [], FORA: [] }, PREP = { CASA: [], FORA: [] }, NL = ['CASA', 'FORA'], sinal = L => L === 'CASA' ? 1 : -1, some = a => { a.alt = -60; }, mostra = a => { a.alt = 0; }, extra = (id, papel, lado, kit, n) => { const a = { id, papel, lado, kit, slot: ['MEI'], j: { nome: '', num: '', pele: n * 7 % 5, cabelo: n * 5 % 4 }, x: 52.5, y: 34, vel: 0, dir: 0, passo: 0, acao: null, ta: n * .7, lado_m: 1, alt: -60 }; P.set(id, a); return a; };
  for (const a of trio) { a.alt = -60; P.set(a.id, a); } for (const L of NL) { T[L].forEach((a, i) => CR[L].push(extra('cri' + L + i, 'crianca', L, null, i + (L === 'CASA' ? 1 : 14)))); const c = leitor.kit[L]; PREP[L] = [0, 1].map(i => extra('prep' + L + i, 'tecnico', L, { camisa: i ? '#3a4552' : '#1d2630', detalhe: c.camisa, calcao: '#1a2027', meia: '#1a2027', gol: '#1d2630' }, i * 3 + 2)); }
  const va = (k, n) => M.hash(cfg.seed || 1, A.id, B.id, 'versao', k) % n, lugar = (L, i) => 52.5 - sinal(L) * (2.9 + i * 1.28), nomeJuiz = (cfg.arbitro || {}).nome;
  const fileira = () => { trio.forEach((a, i) => { mostra(a); a.x = 52.5 + [0, -1.25, 1.25][i]; a.y = YL; a.vel = 0; a.dir = Math.PI / 2; a.acao = i ? 'sentido' : 'bolanamao'; }); for (const L of NL) { PREP[L].forEach(some); T[L].forEach((a, i) => { mostra(a); a.x = lugar(L, i); a.y = YL; a.vel = 0; a.dir = Math.PI / 2; const c = CR[L][i]; mostra(c); c.x = a.x; c.y = YL + .85; c.vel = 0; c.dir = Math.PI / 2; c.acao = 'sentido'; }); } }, naMao = () => { const a = trio[0], c = Math.cos(a.dir), d = Math.sin(a.dir); co.bola.x = a.x + c * .42 - d * .42; co.bola.y = a.y + d * .42 + c * .42; co.bola.z = 1.28; };
  const aquecer = { nome: 'aquecer',
    ini() {
      this.v = va('aquecer', 3); durF = this.v === 1 ? 20 : 17; parte('Aquecimento', this.v === 1 ? 'Corrida leve em duplas e depois os treinos' : this.v === 2 ? 'Os goleiros começam o trabalho' : `${A.nome} à esquerda, ${B.nome} à direita`); letra(this.v === 1 ? 'Corrida leve em duplas para soltar as pernas.' : nar.ambiente(0)); cer.visible = false; trio.forEach(some); co.olho = undefined; this.n = -1; this.r = { CASA: { k: 0, f: 0 }, FORA: { k: 1, f: .5 } }; this.tiro = { CASA: 0, FORA: 1.6 }; co.torcida.CASA = .5; co.torcida.FORA = .4;
      const c = []; for (const L of NL) { const s = sinal(L), X = d => 52.5 - s * d; for (let i = 0; i < 6; i++) c.push(['cone', X(8 + i * 2.1), 57.5 + i % 2 * 1.3]); for (let i = 0; i < 3; i++) c.push(['barra', X(24 + i * 1.6), 57.5]); c.push(['escada', X(15), 13]); for (const q of [-1, 1]) c.push(['cone', X(37), 34 + q * 7]); } leitor.cones(c).visible = true;
      for (const L of NL) {
        const s = sinal(L), X = d => 52.5 - s * d; CR[L].forEach(some); PREP[L].forEach(mostra); let k = 0; T[L].forEach(a => { mostra(a); a.acao = a.salto = null; a.vel = 0; a.ta = k * 1.3; a.n = a.slot[0] === 'GOL' ? -1 : k++; const n = a.n; a.b = n < 0 ? [X(51.3), 34] : n < 4 ? (n === 3 ? [X(14), 24] : [X(14) + Math.cos(n * 2.094 + .5) * 4.4, 24 + Math.sin(n * 2.094 + .5) * 4.4]) : n < 7 ? [X(11 + (n - 4) * 2.3), 50] : n === 7 ? [X(7), 58] : [X(26), 34 + (n === 8 ? -5 : 5)]; a.x = a.b[0]; a.y = a.b[1]; a.dir = n < 0 ? (s > 0 ? 0 : Math.PI) : n > 3 && n < 7 ? Math.PI / 2 : n > 7 ? (s > 0 ? Math.PI : 0) : 0; if (n > 3 && n < 7) a.acao = 'alonga'; });
        if (this.v === 1) T[L].filter(a => a.n >= 0).forEach((a, i) => { a.acao = null; a.x = X(Math.max(1.5, 6 - Math.floor(i / 2) * 1.5)); a.y = 57 + i % 2 * 1.2; a.dir = s > 0 ? Math.PI : 0; });
        const [p, q] = PREP[L]; p.x = X(7.6); p.y = 51.6; p.dir = s > 0 ? Math.PI : 0; p.acao = 'orienta'; q.x = X(30); q.y = 25; q.dir = s > 0 ? 2.4 : .7; q.acao = 'aplaude';
      }
    },
    anda(dt) {
      co.bolas = []; if (this.v === 1 && t < 8) { // corrida leve em duplas pela lateral e depois cada um vai para o seu treino
        for (const L of NL) { const s = sinal(L), X = d => 52.5 - s * d, d0 = 6 + Math.min(t, 6.5) * 4.2; T[L].forEach(a => { a.ta += dt; if (a.n < 0) { a.dir = s > 0 ? 0 : Math.PI; return; } const k = Math.floor(a.n / 2); if (t < 6.5) anda(a, X(Math.max(1.5, d0 - k * 1.5)), 57 + a.n % 2 * 1.2, 4.6, dt); else anda(a, a.b[0], a.b[1], 5.4, dt, a.n > 3 && a.n < 7 ? Math.PI / 2 : undefined); if (t > 7.6 && a.n > 3 && a.n < 7) a.acao = 'alonga'; }); PREP[L].forEach(a => a.ta += dt); }
        const x = -(6 + Math.min(t, 6.5) * 4.2); if (t < 4.6) cam([x + 3.4, 1.8, 29.5], [x - 1, 1.3, 23.4], 40, t < dt * 1.5); else { if (this.n !== -2) { this.n = -2; cam([0, 14, 44], [0, 0, 12], 48, true); letra(`${nomeOrg} já ocupa as arquibancadas e canta durante o aquecimento.`); } } co.bola.x = -200; co.bola.z = -3; return;
      }
      if (this.n === -2) this.n = -1; for (const L of NL) {
        const s = sinal(L), v = T[L], G = v.find(a => a.n < 0), R = v.filter(a => a.n >= 0 && a.n < 3), meio = v.find(a => a.n === 3), w = this.r[L], ses = v.find(a => a.n === 7); for (const a of v) a.ta += dt; for (const a of PREP[L]) a.ta += dt;
        // roda de bobinho: três tocam e um corre atrás
        if (R.length === 3 && meio) { const de = R[w.k % 3], para = R[(w.k + 1 + (Math.floor(w.k / 3) % 2)) % 3]; w.f += dt / .95; const f = Math.min(1, w.f), bx = de.x + (para.x - de.x) * f, by = de.y + (para.y - de.y) * f; co.bolas.push({ x: bx, y: by, z: 0 }); for (const a of R) { const d = Math.atan2(by - a.y, bx - a.x), q = Math.atan2(Math.sin(d - a.dir), Math.cos(d - a.dir)); a.dir += q * Math.min(1, dt * 9); a.vel *= .8; if (a.acao && a.ta > .5) a.acao = null; } if (w.f >= 1.12) { w.k = R.indexOf(para); if (Math.random() < .5) w.k += 3; w.f = 0; para.acao = 'chuta'; para.forca = .35; para.ta = 0; if (this.n === 0) Som.chute(); } anda(meio, (bx + meio.b[0]) / 2, (by + meio.b[1]) / 2, 4.6, dt); }
        // corrida entre os cones
        if (ses) { const d = Math.abs(52.5 - ses.x) / 1, alvo = ses.volta ? 7 : 21; if (Math.abs(d - alvo) < .4) ses.volta = !ses.volta; anda(ses, 52.5 - s * (ses.volta ? 7 : 21), 58.15 + Math.sin(ses.x * 1.5) * 1.5, 4.4, dt); }
        // finalizações: um de cada vez, com o goleiro trabalhando
        const c = v.filter(a => a.n > 7), per = 3.2, q = (t + this.tiro[L]) % per, n = Math.floor((t + this.tiro[L]) / per), a = c[n % Math.max(1, c.length)], l = n * 7 % 3 ? 1 : -1, bx = 52.5 - s * 36, by = 34 + (a && a.n === 8 ? -2.5 : 2.5); if (a) {
          if (q < 1.45) { if (a.acao !== 'chuta' || a.ta > .5) a.acao = null; anda(a, bx + s * .55, by, q < .35 ? 2 : 6.2, dt); co.bolas.push({ x: bx, y: by, z: 0 }); w.foi = false; if (G && G.acao && G.ta > 1.5) { G.acao = null; } } else { if (!w.foi) { w.foi = true; a.acao = 'chuta'; a.forca = 1; a.ta = 0; if (this.n === 2) Som.chute(); } const f = Math.min(1, (q - 1.45) / .72), gx = 52.5 - s * 51.4, gy = 34 + l * 2.5, cai = Math.max(0, q - 2.17); co.bolas.push({ x: bx + (gx - bx) * f + s * cai * 3, y: by + (gy - by) * f + l * cai * 1.5, z: f < 1 ? Math.sin(f * 2.2) * 1.15 : Math.max(0, .93 - cai * 2.4) }); if (G && f > .42 && G.acao !== 'mergulha') { G.acao = 'mergulha'; G.ta = 0; G.lado_m = l; G.salto = { gy: 34, y: gy, z: .95, s: l, v: 2.6 }; } if (a.ta > .55) { a.acao = null; anda(a, a.b[0], a.b[1], 3.4, dt); } }
          for (const x of c) if (x !== a) anda(x, x.b[0], x.b[1], 3.4, dt, s > 0 ? Math.PI : 0);
        } if (G && !G.acao) { G.dir = s > 0 ? 0 : Math.PI; anda(G, G.b[0], 34, 3, dt, G.dir); }
      }
      const T0 = this.v === 1 ? [8, 11.5, 15.5] : [4.4, 8.6, 13], cc = T0.filter(x => t >= x).length, novo = cc !== this.n, f = t - [0, ...T0][cc], corta = this.v === 2 ? [2, 0, 1, 3][cc] : this.v === 1 ? [1, 2, 0, 3][cc] : cc; this.n = cc; if (corta === 0) cam([-23 + f * 1.1, 2 + f * .12, -1.5], [-14, 1, -10], 36, novo); else if (corta === 1) { cam([-19 + f * 1.5, 1.7, 22.5], [-14.2 + f * .5, 1.25, 16], 36, novo); if (novo) letra('Alongamento caprichado para ninguém se machucar.'); } else if (corta === 2) { cam([-57.2, 2.7, 4.5 - f * .5], [-40, 1.1, -.5], 44, novo); if (novo) letra(nar.ambiente(2) || 'O goleiro também entra no clima.'); } else { cam([26 - f * 3, 13 + f, 37], [-3 - f * 2, 2, -8], 46, novo); if (novo) letra(`Do outro lado, ${B.nome} também esquenta os motores.`); } co.bola.x = -200; co.bola.y = 34; co.bola.z = -3; co.olho = co.bolas[0];
    }, fim() { co.bolas = []; co.olho = undefined; leitor.cones([]).visible = false; for (const L of NL) PREP[L].forEach(some); }
  };
  const entrar = { nome: 'entrar',
    ini() {
      durF = 30; parte('Entrada em campo', nomeJuiz ? `Árbitro: ${nomeJuiz}` : nomeOrg + ' recebe o time'); letra(`“${(A.canto || ['', '']).slice(0, 2).join(' / ')}”`); Som.gol(); if (WF.Musica) WF.Musica.canto(M.hash(A.id, 'coro'), 1.1); cer.visible = true; leitor.lona.visible = true; this.pegou = 0; this.c = 0; co.olho = null;
      trio.forEach((a, i) => { mostra(a); a.x = 52.5 + [0, -.95, .95][i]; a.y = 73.4 + (i ? .7 : 0); a.dir = -Math.PI / 2; a.vel = 0; a.acao = null; a.foi = false; }); for (const L of NL) T[L].forEach((a, i) => { const s = sinal(L), c = CR[L][i]; mostra(a); mostra(c); a.salto = null; a.x = 52.5 - s * .85; a.y = 76.2 + i * 1.55; a.dir = -Math.PI / 2; a.vel = 0; a.foi = false; a.acao = 'maodada'; a.mao = -s; c.x = a.x - s * 1; c.y = a.y; c.dir = a.dir; c.vel = 0; c.acao = 'maodada'; c.mao = s; });
      co.bola.x = 53.65; co.bola.y = 65; co.bola.z = 1.12; this.v = va('entrar', 2); this.ceu = this.v; if (this.v) { cam([5.5, 1.5, 30.5], [0, 1.6, 41], 40, true); co.torcida.CASA = 1; } else cam([-3, 3, 24], [3, 27, -52], 52, true); if (!this.v) leitor.soltarFogos({ ceu: 13, chao: 5.5, forte: 1.3, lugares: [[-5.6, 37], [5.6, 37], [-5.6, 31], [5.6, 31]] });
    },
    anda(dt) {
      const v = 2.45; if (t < 2.6 && !this.ceu) { cam([-3 + t, 3, 24], [3, 27, -52], 52); co.torcida.CASA = 1; return; } if (!this.ceu) { this.ceu = 1; t = 0; cam([4.8, 1.75, 25.5], [0, 1.35, 38], 38, true); } if (t > 6.6 && !this.c) { this.c = 1; for (const a of [...trio, ...T.CASA, ...T.FORA, ...CR.CASA, ...CR.FORA]) a.y -= 9.5; cam([-13, 11, 31], [0, .8, 13], 42, true); letra('De mãos dadas com as crianças, os times entram em campo.'); } if (t > 10.2 && this.c === 1) { this.c = 2; cam([12, 1.9, 20], [4, 1.3, 11], 38, true); letra(`“${(A.canto || ['', '', '', '']).slice(2).join(' / ')}”`); }
      if (!this.c && this.v) cam([5.5 - t * .5, 1.5 + t * .05, 30.5 - t * .5], [0, 1.6, 41 - t * 1.1], 40); else if (!this.c) cam([4.8 - t * .35, 1.75 + t * .08, 25.5 - t * .9], [0, 1.35, 36.5 - t * 1.2], 38); else if (this.c === 1) cam([-13 + (t - 6.6) * 1.4, 11, 31], [0, .8, 12], 42); else cam([12 - (t - 10.2) * 1.2, 1.9, 20], [4 - (t - 10.2) * .6, 1.3, 10], 38);
      let todos = true; const segue = (a, cx, x, y) => { if (!a.foi && a.y > y + 7) { anda(a, cx, y + 6.5, v, dt); todos = false; } else { a.foi = true; if (!anda(a, x, y, v, dt, Math.PI / 2)) todos = false; } };
      trio.forEach((a, i) => segue(a, 52.5 + [0, -.95, .95][i], 52.5 + [0, -1.25, 1.25][i], YL)); const J = trio[0]; if (!this.pegou && J.y < 66.3) { this.pegou = .01; J.acao = 'bolanamao'; } if (this.pegou) { const x = co.bola.x, y = co.bola.y, z = co.bola.z; naMao(); this.pegou = Math.min(1, this.pegou + dt * 2.4); const k = this.pegou; co.bola.x = x + (co.bola.x - x) * k; co.bola.y = y + (co.bola.y - y) * k; co.bola.z = z + (co.bola.z - z) * k; }
      for (const L of NL) { const s = sinal(L); T[L].forEach((a, i) => { segue(a, 52.5 - s * .85, lugar(L, i), YL); const c = CR[L][i], perto = a.foi && Math.hypot(a.x - lugar(L, i), a.y - YL) < 1.1; if (perto) { a.acao = null; c.acao = null; if (!anda(c, a.x, YL + .85, 1.6, dt, Math.PI / 2)) todos = false; } else { const d = a.dir, e = a.mao; anda(c, a.x - Math.sin(d) * e * .98, a.y + Math.cos(d) * e * .98, v * 1.25, dt, d); } }); }
      co.torcida.CASA = .95; co.torcida.FORA = .7; if (todos && t < durF - .8) t = durF - .8;
    }
  };
  const doHino = (h, n) => ({
    ini() { cer.visible = true; leitor.lona.visible = true; co.olho = null; co.torcida.CASA = h.time === B ? .3 : .42; co.torcida.FORA = h.time === B ? .6 : .35; const r = WF.Musica && Som.ligado() ? WF.Musica.hino(h.H) : { dur: 32 * 60 / h.H.bpm, verso: 8 * 60 / h.H.bpm }; durF = r.dur; this.v = r.verso; this.k = -1; parte(h.time ? `Hino: ${h.time.nome}` : `Hino: ${h.nome}`, `“${h.H.titulo}”`); fileira(); for (const L of NL) T[L].forEach((a, i) => { const canta = !h.time || h.time === (L === 'CASA' ? A : B); a.acao = canta ? 'hino' : 'sentido'; if (h.time && canta && i % 3) CR[L][i].acao = 'hino'; }); this.g = 0; },
    anda(dt) { for (const a of P.values()) { a.ta += dt; a.vel = 0; } naMao(); graficosHino(this, h, n); const ul = h.H.letra.length - 1, k = Math.min(ul, Math.floor(t / this.v)), f = t / this.v % 1; if (k !== this.k) { this.k = k; letra('♪ ' + h.H.letra[k]); this.novo = true; } const c = h.time ? (h.time === A ? -1 : 1) : k % 2 ? 1 : -1, x0 = c * 17, x1 = c * 3.5; if (k === ul) cam([0, 8 + f * 5, 37 + f * 5], [0, 1.4, 9], 40, this.novo); else if (k === 0 && !h.time) cam([-16 + f * 8, 3, 24], [-3, 1.3, 9.5], 36, this.novo); else if (k === 2 && leitor.lug.length) cam([c * (6 - f * 8), 5, -22], [c * (2 - f * 6), 7.5, -50], 36, this.novo); else cam([x0 + (x1 - x0) * f, 2.3, 16.5], [x0 + (x1 - x0) * f - c * .9, 1.85, 9.5], 34, this.novo); this.novo = false; }
  });
  const sorteio = { nome: 'sorteio', // os capitães vão até o juiz, apertam a mão dele, se cumprimentam e se abraçam; depois a moeda e cada um no seu lugar
    ini() { limpar(); if (tvg) tvg.limpa(); durF = 16.5; parte('Capitães e sorteio', nomeJuiz ? `${nomeJuiz} chama os capitães` : 'O juiz chama os capitães'); letra('Os capitães vão até o juiz no centro do campo.'); fileira(); cer.visible = true; leitor.lona.visible = false; co.olho = undefined; this.cap = {}; for (const L of NL) { this.cap[L] = T[L].filter(a => a.slot[0] !== 'GOL').sort((a, b) => b.j.idade + M.geral(b.j) - a.j.idade - M.geral(a.j))[0]; T[L].forEach(a => a.acao = null); CR[L].forEach((c, i) => { c.acao = 'acena'; c.ta = i * .3; }); } const a = this.cap.CASA, b = this.cap.FORA, j = trio[0]; a.x = 49.5; a.y = 36; b.x = 55.5; b.y = 36; j.x = 52.5; j.y = 36.6; j.dir = -Math.PI / 2; trio[1].acao = trio[2].acao = null; co.torcida.CASA = .7; co.torcida.FORA = .55; this.c = 0; this.m = leitor.moeda ? leitor.moeda() : null; this.lado = M.hash(cfg.seed || 1, 'moeda') % 2 ? a : b; cam([-3.6, 2.1, -6.6], [0, 1.4, .6], 36, true); },
    anda(dt) {
      const a = this.cap.CASA, b = this.cap.FORA, j = trio[0], JY = 33.3, base = x => { const q = x.slot; return x.lado === 'CASA' ? [Math.min(50.5, q[1] * .62 + 3), q[2]] : [Math.max(54.5, 105 - q[1] * .62 - 3), 68 - q[2]]; }, nm = x => x.j && x.j.nome ? x.j.nome.split(' ').slice(-1)[0] : 'o capitão', mira = (x, y) => Math.atan2(y.y - x.y, y.x - x.x), aperta = (x, on) => { if (on && x.acao !== 'cumprimenta') { x.acao = 'cumprimenta'; x.ta = 0; } else if (!on && x.acao === 'cumprimenta') x.acao = null; }, m = this.m; for (const x of P.values()) x.ta += dt;
      const ev = (n, fn) => { if (this.c < n) { this.c = n; fn(); } };
      if (t < 11.6) {
        anda(j, 52.5, JY, 2.4, dt, t < 2.6 ? Math.PI / 2 : t < 4.4 ? mira(j, a) : t < 6.2 ? mira(j, b) : Math.PI / 2);
        if (t < 6.2) { anda(a, 51.75, 34.35, 2.4, dt, mira(a, j)); anda(b, 53.25, 34.35, 2.4, dt, mira(b, j)); }
        else if (t < 7.6) { anda(a, 51.9, 34.4, 1.2, dt, 0); anda(b, 53.1, 34.4, 1.2, dt, Math.PI); }
        else if (t < 9) { anda(a, 52.22, 34.4, 1.2, dt, 0); anda(b, 52.78, 34.4, 1.2, dt, Math.PI); }
        else { anda(a, 51.7, 34.5, 1.6, dt, mira(a, j)); anda(b, 53.3, 34.5, 1.6, dt, mira(b, j)); }
        aperta(a, t > 2.6 && t < 4.4 || t > 6.4 && t < 7.6); aperta(b, t > 4.4 && t < 6.2 || t > 6.4 && t < 7.6); if (t < 6.2) aperta(j, t > 2.6 && t < 4.4 || t > 4.4 && t < 6.2); else if (j.acao === 'cumprimenta') j.acao = null;
        if (t > 4.38 && t < 4.42) j.ta = 0; if (t < 6.2 && !j.acao) j.acao = 'bolanamao'; else if (t >= 6.2 && j.acao === 'bolanamao') j.acao = null; for (const x of [a, b]) { if (t > 7.6 && t < 9) x.acao = 'abraco'; else if (x.acao === 'abraco') x.acao = null; }
        if (t < 2.6) cam([-3.6 + t * .5, 2.1, -6.6], [0, 1.4, .6], 36);
        else if (t < 4.4) ev(1, () => { letra(`${nm(a)} aperta a mão do árbitro.`); cam([-3.6, 1.8, -3.5], [-.3, 1.35, -.1], 32, true); });
        else if (t < 6.2) ev(2, () => { letra(`${nm(b)} cumprimenta o árbitro.`); cam([3.6, 1.8, -3.5], [.3, 1.35, -.1], 32, true); });
        else if (t < 9) { ev(3, () => { letra('Os dois capitães se cumprimentam e se abraçam.'); cam([.4, 1.7, 3.7], [0, 1.4, .3], 30, true); co.torcida.CASA = .8; co.torcida.FORA = .7; }); cam([.4 + (t - 6.2) * .25, 1.7, 3.7 - (t - 6.2) * .12], [0, 1.4, .3], 30); }
        else { ev(4, () => { letra('Moeda para o alto!'); cam([5.6, 2.2, 5.2], [0, 1.6, -.4], 34, true); }); const q = t - 9.3; if (m) { m.visible = q > 0 && q < 2.3; if (q > 0) { const f = Math.min(q, 1.25), h = 1.25 + 7.2 * f - 5.8 * f * f; m.position.set(0, Math.max(.01, h), JY - 34 + .35); m.rotation.x = q < 1.25 ? q * 31 : Math.PI / 2; m.rotation.z = q < 1.25 ? q * 2 : 0; } } if (q > 0 && q < 1.2) j.acao = 'ergue'; else if (q >= 1.4) { j.acao = 'aponta'; ev(5, () => letra(`Deu ${this.lado === a ? 'cara' : 'coroa'}: ${nm(this.lado)} escolhe o lado do campo.`)); } }
        if (j.acao !== 'bolanamao') { co.bola.x = 52.5; co.bola.y = 34; co.bola.z = 0; } else naMao();
      }
      else if (this.c < 6) { this.c = 6; co.gesto = 1; j.acao = a.acao = b.acao = null; if (m) m.visible = false; letra('Tudo pronto. Vai começar!'); cam([0, 17, 45], [0, 0, -2], 44, true); leitor.soltarFogos({ ceu: 6, chao: 3.5, forte: 1.9 }); co.torcida.CASA = 1; co.torcida.FORA = .85; Som.gol(); }
      if (t > 14 && this.c === 6) { this.c = 7; cam([0, 3, 26], [0, 27, -52], 52, true); letra('Fogos no céu. A festa está completa!'); }
      if (t > 15.6 && this.c === 7) { this.c = 8; Som.apito(1); letra('O árbitro apita: vai começar!'); }
      for (const L of NL) { T[L].forEach(x => { if (t > (x === a || x === b ? 11.6 : .8)) { const [X, Y] = base(x); anda(x, X, Y, 4.6, dt, L === 'CASA' ? 0 : Math.PI); } }); CR[L].forEach((c, i) => { if (t > 1.2) { c.acao = null; anda(c, 52.5 - sinal(L) * 1.2, 80, 3.5 + i % 3 * .3, dt); if (c.y > 76) some(c); } }); } if (t > 11.6) { anda(j, 52.5 - .6, 34.6, 3, dt, 0); if (t > 15.4) j.acao = 'apita'; co.bola.x = 52.5; co.bola.y = 34; co.bola.z = 0; } if (t > 5) { anda(trio[1], 34, 69, 5, dt, -Math.PI / 2); anda(trio[2], 71, -1, 6.5, dt, Math.PI / 2); }
    }, fim() { co.gesto = 0; cer.visible = false; if (this.m) this.m.visible = false; }
  };
  // chegada: a polícia abre caminho, o ônibus para com a porta de frente para o corredor e a delegação desce de agasalho até o túnel
  const R3 = leitor.RUA || { z: 104.6, tunel: 14, pare: 9 }, xT = R3.tunel, cx = x => x + 52.5, cy = z => z + 34, fixo = (lista, papel, kit, n0) => lista.map(([x, z, d], i) => { const a = extra(papel.slice(0, 3) + n0 + i, papel, 'CASA', kit, i + n0); a.px = cx(x); a.py = cy(z); a.pd = d; return a; });
  const POL = fixo([[xT - 6.5, 102.1, PI2 + .2], [xT + 6.5, 102.1, PI2 - .2], [3.5, 101.9, PI2 + .3], [24.5, 101.9, PI2 - .3], [-8, 101.9, PI2], [36, 101.9, PI2], [6, 114.7, -PI2]], 'policial', { camisa: '#1b2f57', detalhe: '#c8e03a', calcao: '#131c33', meia: '#131c33', gol: '#1b2f57' }, 3);
  const SEG = fixo([[xT - 2.05, 98.6, .4], [xT + 2.05, 99.0, Math.PI - .4], [xT - 3.3, 102.7, PI2], [xT + 3.3, 102.7, PI2]], 'tecnico', { camisa: '#15181d', detalhe: '#15181d', calcao: '#15181d', meia: '#15181d', gol: '#15181d' }, 10); // seguranças de terno ao longo do tapete
  const agas = L => AG[L] = AG[L] || T[L].map((a, i) => { const k = leitor.kit[L], b = extra('ag' + L + i, 'tecnico', L, { camisa: k.camisa, detalhe: k.detalhe, calcao: '#1a2129', meia: '#1a2129', gol: k.camisa }, i); b.j = { nome: '', num: '', pele: a.j.pele, cabelo: a.j.cabelo }; return b; }), AG = {};
  const daRua = L => {
    const t0 = L === 'CASA' ? A : B, FIM = R3.pare, dura = 13; return { nome: 'rua',
      ini() {
        durF = dura; this.bus = leitor.rua(); leitor.cidade(); leitor.comboio(); leitor.mostrarRua(true); for (const k in this.bus) this.bus[k].visible = k === L; this.b = this.bus[L]; leitor.portaOnibus(L, 0); cer.visible = false; for (const a of P.values()) { a.alt = -60; a.acao = a.salto = null; a.vel = 0; } this.v = agas(L); this.v.forEach((a, i) => { a.k = 0; a.sai = 4.1 + i * .5; a.alt = -60; a.fila = i % 2 ? .3 : -.3; }); for (const a of [...POL, ...SEG]) { a.alt = 0; a.x = a.px; a.y = a.py; a.dir = a.pd; a.acao = 'sentido'; } SEG[0].acao = 'orienta';
        co.bola.x = 52.5; co.bola.y = 34; co.bola.z = 0; parte(`Chegada: ${t0.nome}`, t0.selecao ? 'A seleção chega com escolta policial' : L === 'CASA' ? 'O time da casa chega com escolta policial' : 'O visitante chega com escolta policial'); letra('As sirenes abrem caminho até o portão do estádio.'); co.torcida.CASA = L === 'CASA' ? .95 : .45; co.torcida.FORA = L === 'CASA' ? .3 : .95; this.c = 0; Som.sirene && Som.sirene(3.6); cam([25, 3.1, 113.4], [-71, 1.8, 106], 46, true);
      },
      anda(dt) {
        const q = Math.min(1, t / 3.8), e = 1 - (1 - q) * (1 - q), x = -78 + (78 + FIM) * e, solta = M.clamp((t - 2.6) / 3, 0, 1) ** 2 * (3 - 2 * M.clamp((t - 2.6) / 3, 0, 1)) * 19; this.b.position.x = x; this.b.position.y = q < 1 ? Math.abs(Math.sin(t * 14)) * .025 : 0; leitor.moverRua(x, solta, q < 1 ? 1 : 0, dt); leitor.portaOnibus(L, M.clamp((t - 3.7) / .45, 0, 1)); for (const a of POL) a.ta += dt; for (const a of SEG) a.ta += dt;
        if (t < 3.6) cam([25, 3.1 + t * .12, 113.4], [x + 7, 1.8, 106], 46); else if (t < 9) { if (this.c < 1) { this.c = 1; cam([xT + 1.1, 3.3, 93.6], [xT - .4, 1.5, 103.2], 50, true); letra(t0.selecao ? 'A delegação desce do ônibus.' : L === 'CASA' ? 'A torcida faz um corredor e canta para receber o time.' : `${t0.nome} desce do ônibus debaixo de barulho.`); } const f = (t - 3.6) / 5.4; cam([xT + 1.1, 3.3 - f * .35, 93.6 + f * .5], [xT - .2, 1.45, 103.2 - f * 2.6], 50); } else { if (this.c < 2) { this.c = 2; cam([31, 9.2, 122.5], [12, 2.4, 97], 46, true); letra('Policiais e seguranças fecham o corredor. Tudo pronto para o espetáculo.'); } const f = (t - 9) / 4; cam([31 - f * 4, 9.2 - f * .8, 122.5 + f], [12 + f * .8, 2.3, 97 - f * .4], 46); }
        const R = [[xT, 102.2], [xT, 95.4], [xT, 90.6], [xT, 83]]; for (const a of this.v) { if (t < a.sai) continue; if (a.alt < 0) { if (a.k) continue; a.alt = .42; a.x = cx(xT + a.fila * .5); a.y = cy(R3.z - 1.05); a.dir = -PI2; } a.alt = Math.max(0, a.alt - dt * 1.1); const p = R[a.k]; if (!p) { a.alt = -60; a.acao = null; continue; } a.ta += dt; a.acao = a.k === 1 && this.v.indexOf(a) % 3 === 1 ? 'acena' : null; if (anda(a, cx(p[0] + (a.k < 2 ? a.fila : 0)), cy(p[1]), 2.6, dt)) a.k++; }
      },
      fim() { for (const k in this.bus) this.bus[k].visible = false; for (const a of [...this.v, ...POL, ...SEG]) { a.alt = -60; a.acao = null; } leitor.portaOnibus(L, 0); leitor.mostrarRua(false); }
    };
  };
  // ---------- a TV: selo do canal nas câmeras, abertura e escalação animada (tv-graficos.js) ----------
  const tvg = WF.TVG ? WF.TVG(palco, { A, B, kit: leitor.kit, cfg, nome: id => { const a = P.get(id); return a && a.j ? a.j.nome : ''; }, num: id => { const a = P.get(id); return a && a.j ? a.j.num : ''; }, resumo: () => null, comp: o.nomeComp, estadio: A.estadio, clima: '', entrada: true, tecnico: L => tecnicoDe(L) }) : null;
  // durante o hino a TV mostra a escalação de cada time (11 na formação, técnico e reservas) e depois a tabela do campeonato
  const CK = () => { try { const C = WF.UI && WF.UI.C, K = WF.Carreira; return C && K && C.temporada ? { C, K } : null; } catch (e) { return null; } };
  function tabelaDados() {
    const ck = CK(); if (!ck) return null; const { C, K } = ck, ids = [A.id, B.id], tm = id => K.time(C, id), titulo = o.nomeComp || 'Campeonato';
    try {
      const linhas = rows => { const pos = rows.map((r, i) => ids.includes(r.id) ? i : -1).filter(i => i >= 0); if (!pos.length) return null; const ver = new Set([0, 1, 2]); pos.forEach(i => { ver.add(i - 1); ver.add(i); ver.add(i + 1); }); const L = [...ver].filter(i => i >= 0 && i < rows.length).sort((x, y) => x - y).slice(0, 9), out = []; L.forEach((i, k) => { if (k && i > L[k - 1] + 1) out.push({ gap: 1 }); const r = rows[i]; out.push({ pos: i + 1, time: tm(r.id), p: r.p, j: r.j, sg: r.sg !== undefined ? r.sg : r.gp - r.gc, eu: ids.includes(r.id) }); }); return out; };
      if ((!cfg.comp || cfg.comp === 'liga') && cfg.div) { const l = linhas(K.tabela(C, cfg.div)); return l && { titulo, linhas: l }; }
      const F = compId && C[compId]; if (!Array.isArray(F) || !F.length) return null;
      for (let i = F.length - 1; i >= 0; i--) { const f = F[i];
        if (f.conf) { const c = f.conf.find(x => ids.includes(x.a) && ids.includes(x.b)) || (i === F.length - 1 && f.conf.find(x => ids.includes(x.a) || ids.includes(x.b))); if (c) { const lista = f.conf.length > 8 ? [c, ...f.conf.filter(x => x !== c).slice(0, 7)] : f.conf; return { titulo, sub: f.nome, chave: lista.map(x => ({ a: tm(x.a), b: tm(x.b), v: x.vencedor, eu: x === c })) }; } }
        else if (f.grupos) { const g = f.grupos.findIndex(x => ids.some(id => x.ids.includes(id))); if (g >= 0 && K.tabelaGrupo) { const l = linhas(K.tabelaGrupo(C, compId, g)); return l && { titulo, sub: f.grupos[g].nome, linhas: l }; } }
      }
    } catch (e) { return null; } return null;
  }
  let TAB; const tecnicoDe = L => { const ck = CK(), t0 = L === 'CASA' ? A : B; try { return ck && ck.K.tecnico ? ck.K.tecnico(ck.C, t0.id) || '' : t0.tecnico || ''; } catch (e) { return ''; } };
  function graficosHino(p, h, n) { // p: a parte do hino; dois hinos (seleções): cada um mostra o seu time; um hino só: casa, visitante e tabela
    if (!tvg) return; if (TAB === undefined) TAB = tabelaDados(); const D = durF, um = !h.time, lado = h.time === B ? 'FORA' : 'CASA', ultimo = n === hinos.length - 1, seg = Math.min(9, D * (um ? .3 : .5));
    if (p.g === 0 && t > 1) { p.g = 1; tvg.escalacao(lado, seg); }
    else if (p.g === 1 && um && t > 1.6 + seg) { p.g = 2; tvg.escalacao('FORA', seg); }
    else if (p.g >= 1 && p.g < 3 && ultimo && TAB && t > (um ? 2.2 + seg * 2 : 1.6 + seg) && t < D - 2.5) { p.g = 3; tvg.tabela(TAB, Math.min(8, D - t - .8)); }
  }
  const R0 = cfg.regras || {}, compId = cfg.comp && cfg.comp !== 'liga' ? String(cfg.comp) : '', continental = /^(ucl|uel|lib|sula|conc|afc|mdc|inter|mundial)$/.test(compId), final = !!R0.decisivo, classico = !!R0.classico, h0 = M.hash(cfg.seed || 1, 'roteiro');
  const flash = () => { const f = $('.ent-flash'); if (!f) return; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); };
  let pano = null, papel = null, VOL = null; const limpar = () => { if (pano) pano.g.visible = false; if (VOL) VOL.forEach(some); }, emFila = () => { fileira(); for (const L of NL) T[L].forEach((a, i) => { a.acao = 'sentido'; a.ta = i * .7; a.salto = null; }); };
  const voluntarios = () => VOL = VOL || Array.from({ length: 20 }, (_, i) => extra('vol' + i, 'tecnico', 'CASA', { camisa: '#eef1f4', detalhe: leitor.kit.CASA.camisa, calcao: '#1d2630', meia: '#1d2630', gol: '#eef1f4' }, i + 30));
  // ---------- a viagem do visitante (viagem3d.js): saída com a torcida, estrada ou avião, e o desembarque na cidade do adversário ----------
  const PAIS = t => { try { return t.selecao ? t.id : t.pais || (WF.Dados.LIGAS[t.div] || {}).pais || ''; } catch (e) { return ''; } };
  const longe = WF.Entrada && WF.Entrada.viagem ? WF.Entrada.viagem === 'aviao' : selec || continental || /^(cm|mdc|mundial|inter|elcon|eleur|elafr|elasi|elcnc|eloce|cam|eur|can|asi|ouro|nlu|nlc|fifa)$/.test(compId) || PAIS(A) !== PAIS(B) || !(A.rival === B.id || B.rival === A.id) && M.hash(A.id, B.id, 'distancia') % 3 === 0;
  const casaHumano = (() => { const ck = CK(); if (!ck) return false; const H0 = ck.C.humanos || [], eh = id => H0.some(h => h.clube === id || h.selecao === id); return eh(A.id) && !eh(B.id); })();
  const viaja = !!leitor.viagem && !casaHumano; let VG = null, TOR = null, PROV = null;
  const kB = leitor.kit.FORA, kA = leitor.kit.CASA, OXv = () => VG.OX, Lg = (a, lx, lz) => { a.x = OXv() + lx + 52.5; a.y = lz + 34; }, andaL = (a, lx, lz, v, dt, vira) => anda(a, OXv() + lx + 52.5, lz + 34, v, dt, vira), camL = (de, para, fov, corta) => cam([de[0] + OXv(), de[1], de[2]], [para[0] + OXv(), para[1], para[2]], fov, corta);
  const torcedores = () => { TOR = TOR || Array.from({ length: 16 }, (_, i) => extra('tv' + i, 'tecnico', 'FORA', { camisa: i % 5 === 4 ? kB.detalhe : kB.camisa, detalhe: i % 5 === 4 ? kB.camisa : kB.detalhe, calcao: '#2a3340', meia: '#2a3340', gol: kB.camisa }, i + 40)); PROV = PROV || Array.from({ length: 4 }, (_, i) => extra('pv' + i, 'tecnico', 'CASA', { camisa: kA.camisa, detalhe: kA.detalhe, calcao: '#2a3340', meia: '#2a3340', gol: kA.camisa }, i + 60)); };
  const preparaViagem = () => { VG = leitor.viagem(); VG.limpar(); VG.mostrar(true); torcedores(); cer.visible = false; leitor.lona.visible = false; for (const a of P.values()) { a.alt = -60; a.acao = a.salto = null; a.vel = 0; } co.bolas = []; co.olho = undefined; co.bola.x = -5000; co.bola.z = -3; co.torcida.CASA = .25; co.torcida.FORA = .9; };
  const fimViagem = () => { if (VG) VG.mostrar(false); for (const a of [...(TOR || []), ...(PROV || []), ...(AG.FORA || [])]) { a.alt = -60; a.acao = null; } };
  const festa = (lista, i0) => lista.forEach((a, i) => { a.acao = ['acena', 'aplaude', 'comemora', 'acena'][(i + i0) % 4]; a.ta = i * .37; });
  const fila = (lx0, lz0, lz1, front) => { const s = VG.LUGAR; void s; TOR.forEach((a, k) => { const side = k % 2 ? 1 : -1, col = (k >> 1) % 4, row = k >> 3; mostra(a); Lg(a, lx0 + side * (1.9 + row * .95), lz0 + (lz1 - lz0) * col / 3); a.dir = side > 0 ? Math.PI : 0; }); festa(TOR, 0); [0, 3, 5, 6].forEach((k, i) => { const a = TOR[k]; VG.bandeira(i, a.x - 52.5 - OXv() + (k % 2 ? .4 : -.4), a.y - 34, k % 2 ? Math.PI : 0); }); VG.faixa(0, `VAI, ${B.sigla || B.nome}!`, kB.camisa, kB.detalhe, lx0 + 4.6, 1.7, (lz0 + lz1) / 2, Math.PI / 2); VG.faixa(1, `${B.nome.toUpperCase()} ATÉ O FIM`, kB.detalhe, kB.camisa, lx0 - 4.6, 1.7, (lz0 + lz1) / 2, -Math.PI / 2); void front; };
  const naCerca = (prov, txt) => { const Z = VG.LUGAR.cerca + 1.4; TOR.forEach((a, k) => { mostra(a); Lg(a, -32 + k * 2.1 + (k % 2) * .4, Z + (k % 2) * 1.1); a.dir = -Math.PI / 2; }); festa(TOR, 1); [1, 4, 8, 12, 14].forEach((k, i) => VG.bandeira(i, -32 + k * 2.1, Z + .6, -Math.PI / 2)); VG.faixa(0, txt, kB.camisa, kB.detalhe, -24, 1.25, VG.LUGAR.cerca - .1, 0); VG.faixa(1, `${(B.nome || '').toUpperCase()}, ESTAMOS JUNTOS`, kB.detalhe, kB.camisa, -6, 1.25, VG.LUGAR.cerca - .1, 0);
    if (prov) { PROV.forEach((a, i) => { mostra(a); Lg(a, 4 + i * 1.6, Z + .4); a.dir = -Math.PI / 2; a.acao = i % 2 ? 'aponta' : 'acena'; a.ta = i * .5; }); VG.bandeira(8, 6, Z + .7, -Math.PI / 2); VG.bandeira(9, 9.5, Z + .7, -Math.PI / 2); VG.faixa(2, `AQUI É ${A.sigla || A.nome}!`, kA.camisa, kA.detalhe, 8, 1.25, VG.LUGAR.cerca - .1, 0); } };
  const viagemIda = { nome: 'viagem-ida',
    ini() { preparaViagem(); this.v = va('ida', 2); const Lc = VG.LUGAR, ag = agas('FORA'); this.ag = ag; durF = 9.5;
      if (longe) { this.modo = 'aviao'; const av = VG.aviao, px = -20; av.visible = true; av.position.set(px, 0, Lc.patio); av.rotation.set(0, 0, 0); VG.escada.visible = true; VG.escada.position.set(px + 9.2, 0, Lc.patio + 2); this.porta = px + 9.2;
        ag.forEach((a, i) => { a.alt = -60; a.sai = .3 + i * .42; a.k = 0; }); naCerca(false, 'BOA VIAGEM!'); parte(`Embarque: ${B.nome}`, B.selecao ? 'A seleção viaja de avião' : `De avião para enfrentar o ${A.nome}`); letra('A torcida foi até o aeroporto se despedir do time.');
        if (this.v) camL([-34, 4, -507], [-12, 2.2, -532], 44, true); else camL([-3.5, 1.7, Lc.patio + 13], [this.porta, 2.3, Lc.patio + 1], 40, true); }
      else { this.modo = 'onibus'; const o = this.o = va('origem', 2) ? 'hotel' : 'ct', sx = Lc[o], fr = o === 'hotel' ? -13.7 : -12.7; this.sx = sx; this.fr = fr; const b = VG.bus; b.visible = true; b.position.set(sx - 5, 0, Lc.rua); b.rotation.set(0, 0, 0);
        ag.forEach((a, i) => { a.alt = -60; a.sai = .2 + i * .34; a.k = 0; }); fila(sx, fr + 2.2, 0, fr); parte(`Saída: ${B.nome}`, o === 'hotel' ? 'Da concentração no hotel para a estrada' : 'Do CT do clube para a estrada'); letra(o === 'hotel' ? 'Os torcedores fazem festa na porta da concentração.' : 'A torcida faz um corredor na porta do CT para apoiar o time.');
        if (this.v) camL([sx + 1.1, 2, 1], [sx - .3, 1.6, fr], 46, true); else camL([sx - 6, 2.2, fr + 3], [sx + 1, 1.5, 2], 44, true); } },
    anda(dt) {
      const Lc = VG.LUGAR; VG.anda(dt); for (const a of [...TOR, ...PROV]) a.ta += dt;
      for (const a of this.ag) { if (t < a.sai || a.k === 9) continue; a.ta += dt;
        if (this.modo === 'aviao') { const pe = Lc.patio + 4.9, topo = Lc.patio + 2.05, x = this.porta + (a.k ? 0 : (this.ag.indexOf(a) % 2 ? .3 : -.3)); if (a.alt < -1) { mostra(a); Lg(a, this.porta + .3, -527.5); a.k = 0; } if (!a.k) { if (andaL(a, x, pe, 1.8, dt)) a.k = 1; } else { andaL(a, this.porta, topo, 1.3, dt, -Math.PI / 2); const zl = a.y - 34; a.alt = M.clamp((pe - zl) / (pe - topo), 0, 1) * VG.soleira; if (zl < topo + .15) { a.alt = -60; a.k = 9; } } }
        else { if (a.alt < -1) { mostra(a); Lg(a, this.sx + (this.ag.indexOf(a) % 2 ? .35 : -.35), this.fr + .3); } if (andaL(a, this.sx, Lc.rua - 1.55, 2.9, dt)) { a.alt = -60; a.k = 9; } } }
      if (this.modo === 'onibus' && t > 8.2) VG.bus.position.x += (t - 8.2) * 7 * dt;
      const meio = 4.6; if (t > meio && !this.c) { this.c = 1; if (this.modo === 'aviao') { if (this.v) camL([-3.5, 1.7, Lc.patio + 13], [this.porta, 2.3, Lc.patio + 1], 40, true); else camL([-34, 4, -507], [-12, 2.2, -532], 44, true); letra(`Embarque confirmado. Destino: a casa do ${A.nome}.`); } else { if (this.v) camL([this.sx + 16, 7, 15], [this.sx - 2, 1.4, -3], 46, true); else camL([this.sx + 1.1, 2, 1], [this.sx - .3, 1.6, this.fr], 46, true); letra('Bandeiras, faixas e gritos: o time vai embalado.'); } }
    }, fim() { this.c = 0; fimViagem(); }
  };
  const viagemTrajeto = { nome: 'viagem-trajeto',
    ini() { preparaViagem(); this.v = va('trajeto', 2); durF = longe && VG.cruzeiro ? 14.6 : 9; this.c = 0; const Lc = VG.LUGAR;
      if (longe) { VG.aviao.visible = true; VG.aviao.position.set(-160, 0, Lc.pista); VG.aviao.rotation.set(0, 0, 0); parte('Decolagem', 'Bem-te-vi Linhas Aéreas'); letra(`O avião do ${B.nome} acelera na pista.`); }
      else { VG.bus.visible = true; VG.bus.position.set(-200, 0, Lc.estrada + 3.6); VG.bus.rotation.set(0, 0, 0); parte('Na estrada', `Rumo ao ${A.estadio || 'estádio'}`); letra(`Pé na estrada: o ônibus do ${B.nome} segue pela rodovia.`); } },
    anda(dt) {
      const Lc = VG.LUGAR, P0 = Lc.pista; VG.anda(dt);
      if (longe) { const av = VG.aviao, p = av.position;
        if (t < 4.6) { p.x = -160 + 8 * t + 4.5 * t * t; p.y = t > 3.3 ? (t - 3.3) ** 2 * 2.8 : 0; av.rotation.z = M.clamp((t - 2.9) * .14, 0, .2); const de = this.v ? [-70, 9, P0 - 40] : [-36, 1.5, P0 + 30]; camL(de, [p.x + 4, p.y + 3, P0], this.v ? 38 : 34, t < .05); }
        else if (t < 9.8 && VG.cruzeiro) { const tv = t - 4.6; if (!this.c) { this.c = 1; VG.cruzeiro(true); parte('Acima das nuvens', `Rumo à cidade do ${A.nome}`); letra(`O ${B.nome} descansa durante o voo.`); } // cruzeiro: por fora e depois pela janela
          p.set(0, VG.ALT + Math.sin(tv * .9) * .5, P0); av.rotation.set(Math.sin(tv * .55) * .05, 0, .03); if (tv < 2.9) { const l = this.v ? 1 : -1; camL([30 - tv * 5, VG.ALT + 9 - tv * 1.1, P0 + l * (31 - tv * 1.5)], [-2, VG.ALT + 2.6, P0], 38, this.c === 1); this.c = 2; } else { const k = tv - 2.9; camL([6.2, VG.ALT + 4.55 + Math.sin(tv * .9) * .5, P0 + 2.15], [-9 + k * 1.2, VG.ALT + 3.1, P0 + 17], 42, this.c === 2); VG.janela.visible = true; if (this.c === 2) letra('Da janela, só o céu e as nuvens. Falta pouco para o jogo.'); this.c = 3; } }
        else { const tl = t - (VG.cruzeiro ? 9.8 : 4.6); if (this.c !== 9) { this.c = 9; if (VG.cruzeiro) VG.cruzeiro(false); p.z = P0; av.rotation.set(0, 0, 0); parte('Pouso', `Chegada à cidade do ${A.nome}`); letra(B.selecao ? 'Pouso tranquilo: a seleção chega ao país do adversário.' : `Pouso tranquilo na cidade do ${A.nome}.`); } p.x = -260 + 70 * tl - 5 * tl * tl; p.y = tl < 3 ? 16 * Math.pow(1 - tl / 3, 1.3) : 0; av.rotation.z = tl < 3 ? .07 : Math.max(0, .07 - (tl - 3) * .1); const de = this.v ? [-40, 2, P0 + 34] : [-64, 2.4, P0 - 30]; camL(de, [p.x + 2, p.y + 3, P0], 36, tl < .05); } }
      else { const b = VG.bus, x = -200 + t * 24; b.position.x = x; b.position.y = Math.abs(Math.sin(t * 9)) * .02; const E = Lc.estrada;
        if (t < 4.5) { if (this.v) camL([x + 15, 2.3, E + 10], [x + 1, 1.7, E + 3.6], 40, t < .05); else camL([x - 24, 11, E + 22], [x + 5, 1.5, E + 3.6], 42, t < .05); }
        else { if (!this.c) { this.c = 1; this.x0 = x; letra(`Faltam poucos quilômetros para o ${A.estadio || 'estádio'}.`); } if (this.v) camL([x - 6, 32, E + 42], [x + 30, 0, E], 46, this.c === 1); else camL([this.x0 + 70, 1.3, E + 12.5], [x + 3, 1.6, E + 3.6], 36, this.c === 1); this.c = 2; } }
    }, fim() { fimViagem(); }
  };
  const viagemChegada = { nome: 'viagem-chegada',
    ini() { preparaViagem(); this.v = va('chegada', 2); durF = 9.5; this.c = 0; const Lc = VG.LUGAR, ag = this.ag = agas('FORA');
      if (longe) { const av = VG.aviao, px = -20; av.visible = true; av.position.set(px, 0, Lc.patio); av.rotation.set(0, 0, 0); VG.escada.visible = true; VG.escada.position.set(px + 9.2, 0, Lc.patio + 2); this.porta = px + 9.2; const b = VG.bus; b.visible = true; b.position.set(this.porta - 2, 0, Lc.patio + 10); b.rotation.set(0, 0, 0);
        ag.forEach((a, i) => { a.alt = -60; a.sai = .2 + i * .4; a.k = 0; }); naCerca(true, `BEM-VINDO, ${B.sigla || B.nome}!`); parte('Desembarque', `${B.nome} chega à cidade do ${A.nome}`); letra('Torcedores visitantes recebem o time no aeroporto.');
        if (this.v) camL([-30, 3.6, -508], [-6, 1.8, -528], 44, true); else camL([this.porta + 9, 2.4, Lc.patio + 12.5], [this.porta - 1, 2.2, Lc.patio + 2], 44, true); }
      else { const sx = this.sx = Lc.hotel, fr = this.fr = -13.7, b = VG.bus; b.visible = true; b.position.set(sx - 65, 0, Lc.rua); b.rotation.set(0, 0, 0);
        ag.forEach((a, i) => { a.alt = -60; a.sai = 3.2 + i * .3; a.k = 0; }); fila(sx, fr + 2.2, 0, fr); VG.faixa(0, `BEM-VINDO, ${B.sigla || B.nome}!`, kB.camisa, kB.detalhe, sx + 4.6, 1.7, fr / 2 + 1, Math.PI / 2);
        PROV.forEach((a, i) => { mostra(a); Lg(a, sx - 3 + i * 1.7, Lc.rua + 7.6); a.dir = -Math.PI / 2; a.acao = i % 2 ? 'aponta' : 'acena'; a.ta = i * .5; }); VG.bandeira(8, sx - 2, Lc.rua + 8.2, -Math.PI / 2); VG.faixa(2, `AQUI É ${A.sigla || A.nome}!`, kA.camisa, kA.detalhe, sx + 1, 1.7, Lc.rua + 9, Math.PI);
        parte('Chegada ao hotel', `${B.nome} chega à cidade do ${A.nome}`); letra('O ônibus chega ao hotel: festa dos visitantes e provocação dos locais.');
        if (this.v) camL([sx + 12, 2.4, Lc.rua - 4.6], [sx - 3, 1.5, Lc.rua + 2], 44, true); else camL([sx - 18, 5, Lc.rua + 12], [sx - 2, 1.3, 0], 46, true); } },
    anda(dt) {
      const Lc = VG.LUGAR; VG.anda(dt); for (const a of [...TOR, ...PROV]) a.ta += dt;
      if (!longe) { const b = VG.bus, alvo = this.sx - 5, q = M.clamp(t / 3, 0, 1); b.position.x = alvo - 60 * (1 - q) * (1 - q); }
      for (const a of this.ag) { if (t < a.sai || a.k === 9) continue; a.ta += dt;
        if (longe) { const pe = Lc.patio + 4.9, topo = Lc.patio + 2.05; if (a.alt < -1 && !a.k) { mostra(a); Lg(a, this.porta, topo); a.alt = VG.soleira; a.k = 1; } if (a.k === 1) { andaL(a, this.porta, pe, 1.3, dt, Math.PI / 2); const zl = a.y - 34; a.alt = M.clamp((pe - zl) / (pe - topo), 0, 1) * VG.soleira; if (zl > pe - .1) a.k = 2; } else if (a.k === 2 && andaL(a, this.porta + 3, Lc.patio + 8.6, 1.8, dt)) { a.alt = -60; a.k = 9; } }
        else { if (a.alt < -1) { mostra(a); Lg(a, this.sx, Lc.rua - 1.55); } if (andaL(a, this.sx + (this.ag.indexOf(a) % 2 ? .3 : -.3), this.fr + .3, 2.8, dt)) { a.alt = -60; a.k = 9; } } }
      if (t > 4.7 && !this.c) { this.c = 1; letra(`Do outro lado, torcedores do ${A.nome} provocam: “Aqui é ${A.sigla || A.nome}!”`); if (longe) { if (this.v) camL([this.porta + 9, 2.4, Lc.patio + 12.5], [this.porta - 1, 2.2, Lc.patio + 2], 44, true); else camL([15, 2, -525], [3, 1.6, -514], 40, true); } else { if (this.v) camL([this.sx - 3, 1.8, this.fr + 3], [this.sx + .5, 1.5, 3], 42, true); else camL([this.sx + 12, 2.4, Lc.rua - 4.6], [this.sx - 3, 1.5, Lc.rua + 2], 44, true); } }
    }, fim() { this.c = 0; fimViagem(); }
  };
  const escal = { nome: 'escalacao', // a câmera passa pelo rosto de cada um enquanto a escalação entra na tela
    ini() { durF = 12; parte('Escalações', `${A.nome} x ${B.nome}`); emFila(); cer.visible = true; leitor.lona.visible = !pano; co.olho = null; this.L = ''; co.torcida.CASA = .6; co.torcida.FORA = .45; },
    anda(dt) { for (const a of P.values()) a.ta += dt; naMao(); const L = t < 6 ? 'CASA' : 'FORA', s = sinal(L), novo = L !== this.L, f = (t % 6) / 6; if (novo) { this.L = L; if (tvg) tvg.escalacao(L, 5.6); letra(`Os onze do ${(L === 'CASA' ? A : B).nome} para hoje.`); } const x = -s * (2.4 + f * 13.6); cam([x, 1.72, 14.4], [x - s * .6, 1.5, 9.5], 30, novo); }
  };
  const cumpr = { nome: 'cumprimento', // o visitante passa pela fila do time da casa apertando a mão de todo mundo
    ini() { durF = 13.5; parte('Cumprimentos', 'Fair play antes da bola rolar'); letra(`${B.nome} passa cumprimentando os jogadores do ${A.nome}.`); emFila(); for (const L of NL) CR[L].forEach(some); cer.visible = true; leitor.lona.visible = false; co.olho = undefined; co.torcida.CASA = .55; co.torcida.FORA = .45;
      this.v = [...trio, ...T.FORA]; this.v.forEach(a => { a.k = 0; a.x0 = a.x; a.acao = null; }); this.xf = lugar('CASA', 10) - 1.7; this.c = 0; cam([-17.4, 1.65, 12.4], [-4, 1.25, 9.7], 34, true); },
    anda(dt) {
      for (const a of P.values()) a.ta += dt; naMao(); const yF = YL + 1.15, yT = YL - 3.4; let cab = 99;
      this.v.forEach((a, n) => { const juiz = trio.includes(a), q = a.slot, fimX = juiz ? 52.5 + (n - 1) * 1.3 : Math.max(54.5, 105 - q[1] * .62 - 3), fimY = juiz ? 35.5 : 68 - q[2], alvo = [[a.x0, yF], [this.xf, yF], [this.xf - 1.3, yT], [fimX, fimY]][a.k];
        if (!alvo) { a.acao = null; return; } const v = a.k === 3 ? 4.2 : 2.5; if (anda(a, alvo[0], alvo[1], v, dt, a.k === 3 && !juiz ? Math.PI : Math.PI / 2)) a.k++; if (a.k === 1) cab = Math.min(cab, a.x); a.acao = a.k === 1 && T.CASA.some(h => Math.abs(h.x - a.x) < .55) ? 'cumprimenta' : null; });
      T.CASA.forEach(h => { const perto = this.v.some(a => a.k === 1 && Math.abs(h.x - a.x) < .6); if (perto && h.acao !== 'cumprimenta') { h.acao = 'cumprimenta'; h.ta = 0; } else if (!perto && h.acao === 'cumprimenta') h.acao = 'sentido'; });
      if (t < 6.5) cam([-17.4 + t * .15, 1.65, 12.4], [-4, 1.25, 9.7], 34); else { if (this.c < 1) { this.c = 1; letra('Juízes e jogadores trocam apertos de mão.'); } const x = (cab < 98 ? cab : this.xf) - 52.5, novo = this.c === 1; this.c = 2; cam([x + 3.2, 2.5, 17.5], [x - 1.6, 1.25, 9.6], 40, novo); }
    }
  };
  const tifo = { nome: 'tifo', // mosaico de cartões na arquibancada do outro lado
    ini() { durF = 11.5; this.frase = A.bandeirao || A.organizada || 'Vamos, ' + A.nome; parte('Mosaico da torcida', nomeOrg + ' faz a festa'); letra(`${nomeOrg} prepara um mosaico gigante na arquibancada...`); emFila(); cer.visible = true; co.olho = null; this.m = leitor.mosaico ? leitor.mosaico('CASA', this.frase) : null; if (this.m) { this.m.p.visible = true; this.m.U.uK.value = 0; } this.c = 0; co.torcida.CASA = .5; co.torcida.FORA = .3; cam([0, 1.7, 17], [0, 9.5, -46], 54, true); },
    anda(dt) {
      for (const a of P.values()) a.ta += dt; naMao(); const k = M.clamp((t - .8) / 3.4, 0, 1); if (this.m) this.m.U.uK.value = k * k * (3 - 2 * k) * 1.03;
      if (t < 4.6) cam([t * .4, 1.7 + t * .1, 17], [0, 9.5, -46], 54); else if (t < 8) { if (this.c < 1) { this.c = 1; Som.gol(); co.torcida.CASA = 1; letra(`“${this.frase}”`); cam([-12, 2.4, 24], [-5, 9, -46], 46, true); } cam([-12 + (t - 4.6) * 1.5, 2.4, 24], [-5 + (t - 4.6), 9, -46], 46); } else if (this.c < 2) { this.c = 2; cam([0, 24, 62], [0, 6, -38], 40, true); letra('Arrepiante! A arquibancada inteira vira uma bandeira.'); }
    }
  };
  const bandeira = { nome: 'bandeira', // bandeira gigante trazida pelos voluntários e estendida no meio do campo
    ini() {
      durF = 13; const est = compId && !/^(fifa|pre|amistoso)$/.test(compId) ? compId : selec ? 'pais' : 'clube', propria = est === 'clube' || est === 'pais'; pano = leitor.bandeirona ? leitor.bandeirona({ estilo: est, nome: propria ? A.nome : o.nomeComp, lado: 'CASA' }) : null;
      parte(est === 'clube' ? 'Bandeirão do clube' : est === 'pais' ? 'A bandeira da seleção' : 'A bandeira da competição', propria ? A.nome : o.nomeComp); letra(propria ? `Voluntários estendem o bandeirão do ${A.nome} no meio do campo.` : `A bandeira gigante da ${o.nomeComp} toma conta do gramado.`); emFila(); cer.visible = true; leitor.lona.visible = false; co.olho = null; co.torcida.CASA = .75; co.torcida.FORA = .6; this.c = 0;
      if (!pano) { durF = .1; return; } pano.g.visible = true; pano.U.uOnda.value = .2; const w = pano.larg / 2 + .45, d = pano.prof / 2 + .45;
      this.lug = [...[0, 1, 2, 3, 4, 5, 6].flatMap(i => [[-13.5 + i * 4.5, -d], [-13.5 + i * 4.5, d]]), ...[-6, 0, 6].flatMap(z => [[-w, z], [w, z]])]; voluntarios().forEach((a, i) => { const [x, z] = this.lug[i]; mostra(a); a.x = 52.5 + x; a.y = 34 - 30 + z; a.acao = 'segura'; a.ta = i * .3; a.dir = Math.atan2(-z, -x); });
      cam([0, 27, 34], [0, 0, -8], 44, true);
    },
    anda(dt) {
      for (const a of P.values()) a.ta += dt; naMao(); if (!pano) return; const q = M.clamp(t / 4.4, 0, 1), e = q * q * (3 - 2 * q), z = -30 + 25 * e; pano.g.position.set(0, 0, z); pano.U.uOnda.value += ((q < 1 ? .25 : 1) - pano.U.uOnda.value) * Math.min(1, dt * 1.5);
      VOL.forEach((a, i) => { const [x, zz] = this.lug[i]; if (anda(a, 52.5 + x, 34 + z + zz, 7, dt, Math.atan2(-zz, -x)) || q >= 1) a.dir = Math.atan2(-zz, -x); a.acao = 'segura'; });
      if (t < 5) cam([0, 27 - t * .8, 34], [0, 0, -8 + t * .6], 44); else if (t < 9) { if (this.c < 1) { this.c = 1; letra('A bandeira ondula com o vento e a torcida canta.'); cam([-22, 2.6, 10], [0, 1.4, -7], 40, true); } cam([-22 + (t - 5) * 1.1, 2.6, 10], [0, 1.4, -7], 40); } else { if (this.c < 2) { this.c = 2; cam([0, 31, 27], [0, 0, -5], 42, true); } cam([(t - 9) * 1.2, 31, 27], [0, 0, -5], 42); }
    }
  };
  const fogos = { nome: 'fogos', // jogo grande: fogos de artifício e papel picado
    ini() { durF = 10.5; parte(final ? 'Clima de final' : 'Clima de clássico', 'Fogos e papel picado'); letra(final ? 'Fogos, papel picado e o estádio em festa: é dia de final!' : 'O clássico ferve: festa nas arquibancadas!'); emFila(); T.CASA.forEach((a, i) => { if (i % 2) { a.acao = 'acena'; a.ta = i * .3; } }); cer.visible = true; co.olho = null; this.c = 0;
      leitor.soltarFogos({ ceu: 9.5, chao: 6, forte: 1.8, lugares: [[-24, -35], [-8, -35], [8, -35], [24, -35], [-50, -20], [-50, 20], [50, -20], [50, 20]] }); const k = leitor.kit; papel = leitor.papelPicado ? leitor.papelPicado([k.CASA.camisa, k.CASA.detalhe, '#ffffff', final ? '#f2c230' : k.FORA.camisa, '#ffd36b']) : null; Som.gol(); co.torcida.CASA = 1; co.torcida.FORA = .9; cam([0, 2.2, 21], [0, 15, -50], 54, true); },
    anda(dt) { for (const a of P.values()) a.ta += dt; naMao(); if (t < 4) cam([t * .5, 2.2 + t * .3, 21], [0, 15, -50], 54); else if (t < 7.5) { if (this.c < 1) { this.c = 1; cam([-9, 1.7, 15.5], [-6, 2.2, 9.5], 42, true); } cam([-9 + (t - 4) * .8, 1.7, 15.5], [-6 + (t - 4) * .8, 2.2, 9.5], 42); } else if (this.c < 2) { this.c = 2; cam([0, 38, 50], [0, 0, 0], 46, true); letra('Que festa! O estádio está pronto para o jogo.'); } },
    fim() { if (papel) papel.fim = true; }
  };
  const foto = { nome: 'foto', // foto oficial: seis em pé atrás, cinco agachados na frente, e os flashes dos fotógrafos
    ini() { durF = 11; parte('Foto oficial', 'Os titulares posam para os fotógrafos'); letra(`Foto oficial do ${A.nome}.`); cer.visible = true; leitor.lona.visible = false; co.olho = null; co.torcida.CASA = .5; co.torcida.FORA = .4; this.c = 0; this.i = 0; this.fl = [1, 1.7, 2, 3.2, 4.3, 6.8, 7.4, 8.7, 9.8];
      for (const L of NL) { const s = sinal(L), cx = 52.5 - s * 10.5; CR[L].forEach(some); T[L].forEach((a, i) => { const atras = i < 6, q = atras ? i - 2.5 : i - 8; mostra(a); a.x = cx + q * (atras ? .8 : .9); a.y = YL - (atras ? 1.2 : .25); a.dir = Math.PI / 2; a.vel = 0; a.salto = null; a.acao = atras ? 'sentido' : 'senta'; a.alt = atras ? 0 : .5; a.volante = 0; a.ta = i * .4; }); PREP[L].forEach((p, i) => { mostra(p); p.x = cx + (i ? 1.5 : -1.5); p.y = YL + 6.2; p.dir = -Math.PI / 2; p.acao = 'segura'; p.ta = 0; }); }
      trio.forEach((a, i) => { mostra(a); a.x = 52.5 + (i - 1) * 1.1; a.y = 33; a.dir = Math.PI / 2; a.acao = i ? 'sentido' : 'bolanamao'; }); this.alvo('CASA', 0, true); },
    alvo(L, f, corta) { const x = -sinal(L) * 10.5; cam([x + f * .4, 1.45, YL - 34 + 6.9 - f * .3], [x, 1.0, YL - 34 - .7], 32, corta); },
    anda(dt) { for (const a of P.values()) a.ta += dt; naMao(); const L = t < 5.6 ? 'CASA' : 'FORA'; if (L === 'FORA' && !this.c) { this.c = 1; letra(`Agora é a vez do ${B.nome}.`); this.alvo(L, 0, true); } else this.alvo(L, (t % 5.6) / 5.6); if (this.i < this.fl.length && t >= this.fl[this.i]) { this.i++; flash(); } },
    fim() { for (const L of NL) { T[L].forEach(a => { a.alt = 0; a.acao = null; }); PREP[L].forEach(some); } }
  };
  // do vestiário ao gramado: os 22 e os preparadores saem do túnel correndo para o aquecimento (três versões de câmera)
  const saida = { nome: 'saida',
    ini() { limpar(); if (tvg) tvg.limpa(); this.v = va('saida', 3); durF = this.v === 2 ? 11 : 9.5; parte('Rumo ao gramado', 'Os times deixam o vestiário para o aquecimento'); letra(this.v === 2 ? `${A.nome} sai primeiro do vestiário.` : 'Do vestiário pelo corredor: hora de aquecer.'); cer.visible = false; leitor.lona.visible = false; trio.forEach(some); co.olho = undefined; co.bolas = []; co.bola.x = -200; co.bola.z = -3; co.torcida.CASA = .65; co.torcida.FORA = .5; this.c = 0;
      for (const L of NL) { const s = sinal(L); CR[L].forEach(some); [...T[L], ...PREP[L]].forEach((a, i) => { mostra(a); a.acao = a.salto = null; a.vel = 0; a.fora = 0; a.lane = 52.5 - s * .85; a.x = a.lane; a.y = 75.5 + i * 1.5 + (this.v === 2 && L === 'FORA' ? 12 : 0); a.dir = -PI2; a.alvo = [52.5 - s * (7 + i % 5 * 5.5), 62 - Math.floor(i / 5) * 8]; a.oi = i % 4 === 1; }); }
      if (this.v === 0) cam([1.8, 1.55, 31], [0, 1.6, 41], 42, true); else if (this.v === 1) cam([9, 7.5, 28], [0, 1.2, 40], 44, true); else cam([-3.2, 2.2, 28.5], [0, 1.4, 39.5], 40, true); },
    anda(dt) {
      for (const L of NL) [...T[L], ...PREP[L]].forEach(a => { a.ta += dt; if (!a.fora && a.y > 69.4) anda(a, a.lane, 69.3, 4.3, dt); else { a.fora = 1; const ok = anda(a, a.alvo[0], a.alvo[1], 4.9, dt, PI2); a.acao = ok && a.oi ? 'acena' : ok ? 'aplaude' : null; } });
      const meio = this.v === 2 ? 5.2 : 4.6; if (t > meio && !this.c) { this.c = 1; if (this.v === 0) { cam([0, 13, -9], [0, 1, 24], 50, true); letra(`${nomeOrg} aplaude a chegada dos jogadores.`); } else if (this.v === 1) { cam([-13, 2, 25], [-6, 1.2, 33], 40, true); letra('Os jogadores acenam para a arquibancada.'); } else { cam([3.2, 2.2, 28.5], [0, 1.4, 39.5], 40, true); letra(`Agora é a vez do ${B.nome}.`); } }
      if (this.c && this.v === 1) cam([-13 + (t - meio) * .8, 2, 25], [-6 + (t - meio), 1.2, 33 - (t - meio) * 1.4], 40);
    }
  };
  // fim do aquecimento: todo mundo volta correndo para o túnel antes da entrada oficial
  const volta = { nome: 'volta',
    ini() { this.v = va('volta', 2); durF = 10; parte('Volta ao vestiário', 'Últimos detalhes antes da entrada'); letra('Fim do aquecimento: os times voltam ao vestiário para os últimos detalhes.'); cer.visible = false; trio.forEach(some); co.bolas = []; co.olho = undefined; co.bola.x = -200; co.bola.z = -3; co.torcida.CASA = .55; co.torcida.FORA = .45;
      for (const L of NL) { const s = sinal(L); CR[L].forEach(some); T[L].forEach((a, i) => { mostra(a); a.acao = a.salto = null; a.lane = 52.5 - s * .85; a.k = 0; a.del = (i * 37 % 11) * .06; }); }
      if (this.v) cam([0, 24, 4], [0, 0, 22], 50, true); else cam([3, 2.6, 37.5], [-3, 1, 18], 46, true); },
    anda(dt) {
      for (const L of NL) T[L].forEach(a => { a.ta += dt; if (a.alt < 0 || t < a.del) return; if (!a.k) { if (anda(a, a.lane, 68.5, 6.6, dt)) a.k = 1; } else { anda(a, a.lane, 82, 4.2, dt); if (a.y > 76) some(a); } });
      if (t > 5.4 && !this.c) { this.c = 1; if (this.v) cam([-6, 1.9, 31], [0, 1.4, 40], 40, true); else cam([0, 3.2, 25], [0, 1.4, 39], 44, true); letra('No vestiário, a última conversa com o técnico.'); }
    }, fim() { this.c = 0; }
  };
  // a sequência de cada jogo: sorteada pelo jogo e pelo tipo de competição (o mesmo jogo tem sempre a mesma)
  // chegada → corredor → aquecimento → volta ao túnel → entrada com as crianças → (festa) → hino com escalação e tabela → foto → (festa) → capitães e sorteio
  const H = hinos.map(doHino), ROT = { viagemIda, viagemTrajeto, viagemChegada, saida, aquecer, volta, entrar, escalacao: escal, cumprimento: cumpr, tifo, bandeira, fogos, foto, sorteio }, forcar = WF.Entrada && WF.Entrada.forcar; let miolo;
  H.forEach(x => { x.nome = 'hino'; });
  const pre = final || continental ? [bandeira] : selec ? (h0 % 2 ? [bandeira] : []) : classico ? [tifo] : [[], [tifo], [], []][h0 % 4];
  const pos = final ? [fogos] : selec ? [cumpr] : continental ? (h0 % 2 ? [cumpr] : []) : classico ? (h0 % 2 ? [fogos] : [cumpr]) : [[], [cumpr], [], [cumpr]][h0 % 4];
  if (forcar) miolo = forcar.flatMap(n => n === 'hino' ? H : ROT[n] ? [ROT[n]] : []);
  else miolo = [saida, aquecer, volta, entrar, ...pre, ...H, foto, ...pos, sorteio];
  if (!tvg) miolo = miolo.filter(p => p !== escal);
  const ruaC = daRua('CASA'), ruaF = daRua('FORA'), partes = [...(viaja && !forcar ? [viagemIda, viagemTrajeto, viagemChegada] : []), ruaC, ruaF, ...miolo];
  // ---------- viagem e chegada em tela cheia: só a cena 3D, um letreiro discreto e o "Pular" pequeno (sem placar, painéis nem números) ----------
  const destino = `${A.selecao ? '' : 'casa do '}${A.nome}`, meio = longe ? '✈️' : '🚌';
  viagemIda.rumo = viagemTrajeto.rumo = () => `${meio} ${B.nome} a caminho ${A.selecao ? 'de ' : 'da '}${destino}`; viagemChegada.rumo = () => `📍 ${B.nome} chegou à cidade ${A.selecao ? 'do país' : 'do ' + A.nome}`;
  ruaC.rumo = () => `🏟️ ${A.nome} chega ${A.estadio ? 'ao ' + A.estadio : 'ao estádio'}`; ruaF.rumo = () => `🏟️ ${B.nome} chega ${A.estadio ? 'ao ' + A.estadio : 'ao estádio'}`;
  const raizEnt = el.firstElementChild, ehViagem = p => !!(p && p.rumo); let abriuTv = false, pedi = false, telaMinha = false;
  const abreTv = () => { if (abriuTv || !tvg) return; abriuTv = true; setTimeout(() => vivo && tvg.abertura(), 700); }; // a abertura da TV (escalações e informações) só depois da viagem
  function telaCheia() { // só funciona depois de um toque/tecla; se o navegador negar, segue na janela sem erro
    const d = document, x = d.documentElement, ua = navigator.userActivation; if (!vivo || d.fullscreenElement || d.webkitFullscreenElement || ua && !ua.isActive) return;
    const f = x.requestFullscreen || x.webkitRequestFullscreen; if (!f) return; pedi = true; try { const p = f.call(x, { navigationUI: 'hide' }); telaMinha = true; if (p && p.catch) p.catch(() => { telaMinha = false; }); } catch (e) { telaMinha = false; }
  }
  const gesto = () => { if (ehViagem(partes[fase])) telaCheia(); }, girou = () => { if (vivo && leitor.medir) setTimeout(() => vivo && leitor.medir(), 120); };
  function modoViagem() {
    const p = partes[fase], v = ehViagem(p), r = $('.ent-rumo'); raizEnt.classList.toggle('ent-viagem', v); r.hidden = !v; if (v) { r.textContent = p.rumo(); r.classList.remove('on'); void r.offsetWidth; r.classList.add('on'); if (!pedi) telaCheia(); } else abreTv();
    $('[data-prox]').title = v ? 'Pular a viagem (espaço)' : 'Pular esta parte (espaço)';
  }
  const depoisDaViagem = () => { let k = fase; while (ehViagem(partes[k])) k++; return k; };
  function fim() { if (!vivo) return; fechar(); o.aoFim(); } function fechar() { if (!vivo) return; vivo = false; if (tvg) tvg.fechar(); leitor.fechar(); Som.vaiar(0); Som.ambiente(false); if (WF.Musica) WF.Musica.parar(); document.removeEventListener('keydown', tecla); raizEnt.removeEventListener('pointerdown', gesto); W.removeEventListener('resize', girou); W.removeEventListener('orientationchange', girou); if (telaMinha && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }
  function proxima(ate) { if (!vivo) return; if (partes[fase] && partes[fase].fim) partes[fase].fim(); fase = typeof ate === 'number' && ate > fase ? ate : fase + 1; if (fase >= partes.length) return fim(); t = 0; if (WF.Musica) WF.Musica.parar(); partes[fase].ini(); $('[data-prox]').hidden = fase === partes.length - 1; modoViagem(); }
  const pular = () => { gesto(); proxima(ehViagem(partes[fase]) ? depoisDaViagem() : undefined); }; // na viagem, o "Pular" vai direto para o estádio
  function tecla(e) { gesto(); if (e.code === 'Escape') { e.preventDefault(); fim(); } else if (e.code === 'Space' || e.code === 'ArrowRight') { e.preventDefault(); pular(); } }
  document.addEventListener('keydown', tecla); raizEnt.addEventListener('pointerdown', gesto); W.addEventListener('resize', girou); W.addEventListener('orientationchange', girou); $('[data-prox]').onclick = pular; $('[data-ja]').onclick = fim; Som.ambiente(o.opcoes.som);
  function laco(agora) { if (!vivo) return; let dt = M.clamp((agora - ult) / 1000 || 0, 0, .1); ult = agora; if (WF.Liso) dt = WF.Liso.dt(leitor.r, dt); t += dt; partes[fase].anda(dt); if (tvg) tvg.tick(dt); if (papel) papel.anda(dt); const neutro = cfg.regras && cfg.regras.neutro, va = neutro ? 0 : partes[fase] === ruaF ? Math.min(1, t / 2) * (.55 + .4 * Math.sin(t * 1.3) ** 2) : partes[fase] === entrar && t > 5 && t < 12 ? .4 : 0; /* a casa vaia quando o visitante chega e quando entra em campo */ co.vaia = { CASA: va, FORA: 0 }; Som.vaiar(va); Som.empolgar(Math.max(co.torcida.CASA, co.torcida.FORA)); leitor.desenhar(co, dt); if (t >= durF) proxima(); requestAnimationFrame(laco); }
  proxima(); $('[data-ja]').focus({ preventScroll: true }); requestAnimationFrame(laco); abrir.estado = () => ({ fase, t, pular: proxima, roteiro: partes.map(p => p.nome || ''), emissora: tvg && tvg.emissora ? tvg.emissora.id : '' }); return fechar;
}
WF.Entrada = { abrir };
})(window);
