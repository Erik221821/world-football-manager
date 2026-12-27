/* Tela interativa da disputa de pênaltis: mira com alvo no gol, barra de força com ponto ideal, chute colocado/forte/cavadinha e paradinha,
   goleiro que pula na hora certa (teclas, controle ou deslizar o dedo), replay em câmera lenta e festa do campeão.
   As regras e o sorteio ficam em penaltis.js e motor.js; o goleiro se mexe por goleiro-anim.js.

   API para jogar pela rede (rede.js): const pen = PenaltisTela.abrir(el, { ..., remotos: { FORA: true } })
     pen.cobrar(dir, altura, forca, tipo, paradinha)  dir -1|0|1 ou 'esquerda'|'centro'|'direita'; altura 0..1 ou 'alto'|'baixo'; forca 0..100;
                                                       tipo 'colocado'|'forte'|'cavadinha'. Também aceita o objeto { mira:{x,y}, forca, tipo, paradinha, timing }.
     pen.defender(dir, momento)                         dir como acima; momento = segundos em relação ao chute (negativo = pulou antes). Ou { lado: 0|1|2, momento }.
     pen.on('vez' | 'escolha' | 'resultado' | 'fim', fn) 'escolha' sai quando quem joga NESTE aparelho decide ({ papel, time, escolha }): mande pela rede.
     pen.estado(), pen.fechar()
   Um lado em "remotos" não ganha botões aqui: a corrida só começa quando a escolha dele chega por cobrar()/defender(). */
(function (raiz) {
'use strict';
const WF = raiz.WFM, { Visual: V, Som, Motor: M } = WF, Disputa = WF.Disputa;
const LADOS = ['Esquerda', 'Centro', 'Direita'], TXT = { GOL: 'GOL!', DEFENDIDO: 'DEFENDEU!', TRAVE: 'NA TRAVE!', FORA: 'PARA FORA!' };
const TIPOS = [['colocado', 'Colocado', 'mais preciso'], ['forte', 'Forte', 'mais rápido; passou do ponto, sobe'], ['cavadinha', 'Cavadinha', 'por cima, no meio']];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const lim = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, suave = (a, b, v) => { const k = lim((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, sai = u => { u = lim(u, 0, 1); return 1 - (1 - u) * (1 - u); };
const BX = 94, BY = 34, GX = 104.55, LIN = 105, UK = (GX - BX) / (LIN - BX), INI = { x: 89.6, y: 32.3 }, FIM = { x: 93.45, y: 33.72 };
const CSS = `.pen2 .pen-palco{position:relative;touch-action:none;user-select:none;-webkit-user-select:none}.pen2 .pen-ui{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden;border-radius:inherit}
.pen-tut{position:absolute;left:50%;top:.45rem;transform:translateX(-50%);background:rgba(6,14,22,.8);color:#fff;padding:.3rem .85rem;border-radius:999px;font-size:clamp(.72rem,1.6vw,.92rem);white-space:nowrap;max-width:97%;overflow:hidden;text-overflow:ellipsis}
.pen-forca{position:absolute;right:2.5%;top:10%;bottom:16%;width:clamp(.9rem,2.2vw,1.3rem);border-radius:.7rem;background:rgba(0,0,0,.55);border:2px solid rgba(255,255,255,.75);overflow:hidden}
.pen-forca i{position:absolute;left:0;right:0}.pen-forca .fx{background:rgba(31,200,122,.55);border-top:2px solid #7dffc4;border-bottom:2px solid #7dffc4}.pen-forca .ench{bottom:0;background:linear-gradient(#ff4b3a,#f2b705 35%,#fff7d6)}
.pen-forca b{position:absolute;left:-30%;right:-30%;height:3px;background:#fff;box-shadow:0 0 6px #000}.pen-forca.boa{box-shadow:0 0 14px #36e39a}.pen-forca.alta{box-shadow:0 0 14px #ff5a4a}
.pen-tag{position:absolute;left:.6rem;top:2.6rem;background:#c8102e;color:#fff;font-weight:800;font-size:.85rem;padding:.15rem .6rem;border-radius:.3rem;letter-spacing:.08em}
.pen-anel{position:absolute;border:4px solid #f2b705;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 10px rgba(0,0,0,.6)}.pen-anel.ja{border-color:#36e39a}
.pen-mira{position:absolute;width:2rem;height:2rem;transform:translate(-50%,-50%);border:3px solid #f2b705;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.4)}.pen-mira:after{content:'';position:absolute;left:50%;top:50%;width:.4rem;height:.4rem;margin:-.2rem;background:#f2b705;border-radius:50%}
.pen2 .placar-pen .pen-bolas{display:inline-flex;gap:.25rem;flex-wrap:wrap}.pen2 .pen-bolas i{width:1.2rem;height:1.2rem;border-radius:50%;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.35);display:inline-grid;place-items:center;font-size:.68rem;font-style:normal;color:#fff;transition:background .3s,transform .3s}
.pen2 .pen-bolas i.ok{background:#1fa97a;border-color:#8af0c8}.pen2 .pen-bolas i.erro{background:#d9473c;border-color:#ffa49a}.pen2 .pen-bolas i.agora{box-shadow:0 0 0 3px #f2b705;transform:scale(1.12)}
.pen-tipos{display:flex;gap:.4rem;flex-wrap:wrap;align-items:center;margin:.45rem 0}.pen-tipos button.sel{outline:3px solid var(--ouro,#f2b705);outline-offset:1px}
.pen-chutar{font-size:1.1rem;padding:.85rem 1.5rem;touch-action:none;user-select:none;-webkit-user-select:none}.pen-gk{display:grid;grid-template-columns:1fr 1fr 1fr;gap:.5rem;margin:.5rem 0}.pen-gk button{padding:.95rem .3rem;font-size:1.05rem;touch-action:none}
.pen2 .pen-acao h3{margin:.2rem 0 .3rem}`;
function estilo() { if (typeof document === 'undefined' || document.getElementById('pen2-css')) return; const s = document.createElement('style'); s.id = 'pen2-css'; s.textContent = CSS; document.head.appendChild(s); }

function abrir(el, op) {
  estilo();
  const d = op.disputa, kit = V.uniformes(op.cfg, op.opcoes.daltonico), time = { CASA: op.cfg.casa.time, FORA: op.cfg.fora.time }, remoto = op.remotos || {}, GA = WF.GoleiroAnim, ouvintes = {}, caixa = {}, virouIA = {};
  let vivo = true, anim = null, passo = 0, L = null, velCena = 1;
  el.innerHTML = `<section class="penaltis pen2"><header class="placar-pen"></header><div class="pen-palco"><canvas width="900" height="480"></canvas><div class="pen-3d"></div><div class="pen-ui"><div class="pen-mira" hidden></div><div class="pen-anel" hidden></div><div class="pen-forca" hidden><i class="fx"></i><i class="ench"></i><b></b></div><div class="pen-tag" hidden>REPLAY · câmera lenta</div><div class="pen-aviso" hidden></div><div class="pen-tut" hidden></div></div></div><div class="pen-acao painel"></div></section>`;
  const $ = s => el.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), acao = $('.pen-acao'), palco = $('.pen-palco'), ui = { mira: $('.pen-mira'), anel: $('.pen-anel'), forca: $('.pen-forca'), tag: $('.pen-tag'), aviso: $('.pen-aviso'), tut: $('.pen-tut') };
  const emitir = (n, x) => { for (const f of ouvintes[n] || []) try { f(x); } catch (e) { console.error(e); } if (op.aoEvento) try { op.aoEvento(n, x); } catch (e) { console.error(e); } };
  const toque = !!(raiz.matchMedia && raiz.matchMedia('(pointer: coarse)').matches || raiz.navigator && raiz.navigator.maxTouchPoints > 0 && !(raiz.matchMedia && raiz.matchMedia('(pointer: fine)').matches)), Pad = WF.Pad, comPad = () => !!(Pad && Pad.conectado && Pad.conectado());
  // ---------- cena em 3D: cobrança sempre no gol da direita, câmera de TV atrás de quem bate ----------
  let leitor = null; const P = new Map(), co = { P, bola: { x: BX, y: BY, z: 0 }, evento: { tipo: 'PENALTI' }, posse: 'CASA', torcida: { CASA: .4, FORA: .4 }, painel: { g: '0 x 0', t: 'PÊNALTIS' }, mira: null };
  try { if (WF.Leitor3D && GA && op.opcoes.pen3D !== false) leitor = new WF.Leitor3D($('.pen-3d'), op.cfg, { daltonico: op.opcoes.daltonico, camera: 'penalti' }); } catch (e) { leitor = null; }
  el.querySelector('.penaltis').classList.toggle('tem3d', !!leitor); if (leitor) { GA.instalar(leitor); leitor.camera = 'livre'; leitor.semBanco = true; } // câmera de TV própria; sem banco de reservas na disputa
  for (const Ld of ['CASA', 'FORA']) d.cfg[Ld].forEach(q => { const gol = q === d.cfg.goleiros[Ld]; P.set(q.j.id, { id: q.j.id, lado: Ld, j: q.j, slot: [gol ? 'GOL' : 'MEI'], x: 54, y: 34, vel: 0, dir: 0, passo: 0, acao: 'abraco', ta: 0, lado_m: 1 }); });
  function camera(modo, corta) {
    if (!leitor) return; const ret = leitor.cam && leitor.cam.aspect < 1, s = L && L.gp && L.gp.s || 1; let c;
    if (modo === 'tv') c = ret ? { de: [29.4, 3.4, 2.2], para: [52.5, 1.2, -.2], fov: 25 } : { de: [30.4, 3.2, 2.5], para: [52.5, 1.0, -.6], fov: 26 };
    else if (modo === 'perto') c = ret ? { de: [31.5, 3.1, 2.4], para: [52.5, 1.1, -.2], fov: 23 } : { de: [33.2, 2.8, 2.7], para: [52.5, 1, -.3], fov: 20 };
    else if (modo === 'replay') c = { de: [46.2, 1.35, -s * 7.6], para: [52.1, .95, s * 1.2], fov: ret ? 30 : 36 };
    else c = ret ? { de: [36.5, 4.2, 9.5], para: [44.5, .9, -.5], fov: 40 } : { de: [34, 5.5, 13], para: [45, 1, 1], fov: 42 };
    leitor.livre = Object.assign(c, { corta: !!corta });
  }
  camera('tv', true);
  // ---------- o lance: tudo é função do tempo t (o mesmo código desenha o ao vivo e o replay) ----------
  function corrida(Lc, t) { // fração do caminho do cobrador até a bola
    if (t <= 0) return 0; const T = Lc.T0 - Lc.tIni;
    if (!Lc.esc || !Lc.esc.paradinha) { const u = lim(t / T, 0, 1); return u * (.55 + .45 * u); }
    if (t < .7) return .78 * sai(t / .7); if (t < 1.15) return .78 + .03 * (t - .7) / .45; return .81 + .19 * suave(1.15, T, t); // paradinha: freia, espera o goleiro, termina
  }
  function voo(e, f) { // tempo, arco e efeito do chute
    const cav = e.tipo === 'cavadinha', h = M.hash(d.cfg.seed, 'efeito', d.hist.length) % 100 / 100;
    return { tB: cav ? .95 : lim(.62 - .3 * f, .34, .56) * (e.tipo === 'forte' ? .88 : 1), arco: cav ? 1.35 : .08 + .22 * (1 - f), curl: cav ? 0 : (h - .5) * .45 };
  }
  function destino(Lc) { // onde a bola cruza a linha do gol, em metros
    const r = Lc.r, e = Lc.esc, h = M.hash(d.cfg.seed, 'alvo', d.hist.length - (r ? 1 : 0)) % 1000 / 1000, h2 = M.hash(d.cfg.seed, 'alvo2', d.hist.length - (r ? 1 : 0)) % 1000 / 1000, f = lim(e.forca / 100, .2, 1);
    let y, z;
    if (e.tipo === 'cavadinha') { y = 34 + (h - .5) * .7; z = 1.45 + h2 * .35; }
    else if (e.mira) { y = 34 + e.mira.x * 3.35; z = .18 + e.mira.y * 2.05; }
    else { const l = e.zona % 3 - 1, alto = e.zona < 3; y = 34 + l * (2.35 + h * .75) + (l ? 0 : (h - .5) * .7); z = alto ? 1.55 + h2 * .55 : .25 + h2 * .4; }
    if (e.tipo !== 'cavadinha') { const err = .1 + Math.abs(f - .68) * .5 + (Lc.p.cobrador.nervo || 0) * .3; y += (h2 - .5) * err; z += (h - .5) * err * .6; }
    if (!r) return { y: lim(y, 30.7, 37.3), z: lim(z, .12, 2.2) };
    const res = r.resultado;
    if (res === 'GOL') { y = lim(y, 30.75, 37.25); z = lim(z, .12, 2.2); }
    else if (res === 'DEFENDIDO') { y = lim(y, 30.9, 37.1); z = lim(z, .15, 2.15); }
    else if (res === 'TRAVE') { if (Math.abs(y - 34) > 2.3 && !r.porCima) { y = 34 + Math.sign(y - 34) * 3.6; z = lim(z, .4, 2.3); } else { z = 2.4; y = lim(y, 31, 37); } }
    else if (r.porCima || z > 1.3 || Math.abs(y - 34) < 2) { z = 2.75 + h * .9; y = lim(y, 31, 37); } else y = 34 + Math.sign(y - 34 || 1) * (3.95 + h * .7);
    return { y, z };
  }
  const curva = (Lc, D, u) => ({ x: BX + (LIN - BX) * u, y: BY + (D.y - BY) * u + Lc.v.curl * Math.sin(Math.PI * u), z: Math.max(0, D.z * u + Lc.v.arco * Math.sin(Math.PI * u)) });
  function noAr(Lc, t) { // bola voando, com a troca suave do alvo provisório quando o goleiro humano pulou depois do chute
    const u = (t - Lc.T0) / Lc.v.tB, p = curva(Lc, Lc.dest, u); if (!Lc.destP || !Lc.r) return p;
    const q = curva(Lc, Lc.destP, (Lc.tRes - Lc.T0) / Lc.v.tB), q2 = curva(Lc, Lc.dest, (Lc.tRes - Lc.T0) / Lc.v.tB), k = 1 - suave(Lc.tRes, Lc.tRes + .14, t);
    return { x: p.x + (q.x - q2.x) * k, y: p.y + (q.y - q2.y) * k, z: Math.max(0, p.z + (q.z - q2.z) * k) };
  }
  function rolar(p, v, dur, gol) { // a bola depois do lance: gravidade, quique, rede e placas
    p = { ...p }; v = { ...v }; const h = 1 / 120;
    for (let k = 0; k < dur; k += h) { if (p.z > 0 || v.z > 0) v.z -= 9.8 * h; else { v.x *= 1 - 1.6 * h; v.y *= 1 - 1.6 * h; } p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
      if (p.z < 0) { p.z = 0; v.z = Math.abs(v.z) > 1.2 ? -v.z * .48 : 0; v.x *= .82; v.y *= .82; }
      if (gol) { if (p.x > 106.35) { p.x = 106.35; v.x = -Math.abs(v.x) * .08; v.y *= .45; v.z = Math.min(v.z, 0); } p.y = lim(p.y, 30.5, 37.5); if (p.z > 2.3) { p.z = 2.3; v.z = Math.min(0, v.z); } }
      if (p.x > 117) { p.x = 117; v.x = 0; } }
    return p;
  }
  function posBola(Lc, t, B) {
    const set = q => { B.x = q.x; B.y = q.y; B.z = q.z; };
    if (!Lc.esc || t < Lc.T0) return set({ x: BX, y: BY, z: 0 }); const r = Lc.r, tB = Lc.v.tB;
    if (r && r.resultado === 'DEFENDIDO') { const tk = Lc.T0 + tB * UK; if (t < tk) return set(noAr(Lc, t)); const gp = Lc.gp, e = Lc.gEst;
      if ((gp.segura || gp.modo === 'centro') && e && e.bola) return set(e.bola);
      const D = curva(Lc, Lc.dest, UK), s = Math.sign(D.y - 34) || 1, hh = Lc.hr, alto = D.z > 1.9 && gp.modo !== 'centro';
      return set(rolar(D, alto ? { x: 2.6, y: s * 1.2, z: 4.4 } : { x: -2.6 - 2.2 * hh, y: s * (3.4 + 2.4 * hh), z: 1.7 + 1.2 * hh }, t - tk, false)); } // espalmou: a luva muda o rumo da bola
    if (t < Lc.T0 + tB) return set(noAr(Lc, t));
    const D = curva(Lc, Lc.dest, 1), res = r ? r.resultado : 'GOL', vx = (LIN - BX) / tB, vy = ((Lc.dest.y - BY) - Lc.v.curl * Math.PI) / tB, vz = (Lc.dest.z - Lc.v.arco * Math.PI) / tB, s = Math.sign(D.y - 34) || 1;
    const v = res === 'GOL' ? { x: vx, y: vy, z: vz } : res === 'TRAVE' ? (Math.abs(D.y - 34) > 3 ? { x: -6.5, y: -s * 2.2, z: 1.1 } : { x: -4.6, y: vy * .4, z: 1.6 }) : { x: vx, y: vy * 1.1, z: vz + (r && r.porCima ? 2.5 : .8) };
    set(rolar(D, v, t - Lc.T0 - tB, res === 'GOL'));
  }
  function cena(Lc, t) { // cobrador, goleiro e bola no tempo t
    const c = P.get(Lc.p.cobrador.j.id), gk = P.get(Lc.p.goleiro.j.id), f = corrida(Lc, t - Lc.tIni), dx = FIM.x - INI.x, dy = FIM.y - INI.y;
    c.x = INI.x + dx * f; c.y = INI.y + dy * f; c.dir = Math.atan2(BY - c.y + .4, BX - c.x); c.vel = t > Lc.tIni && t < Lc.T0 ? 4 : 0; c.alt = 0;
    if (Lc.esc && t >= Lc.T0 - .2 && t < Lc.T0 + .5) { c.acao = 'chuta'; c.ta = t - (Lc.T0 - .2); c.forca = Lc.esc.tipo === 'cavadinha' ? .35 : lim(Lc.esc.forca / 100, .4, 1); c.dir = .28; }
    else if (t >= Lc.T0 + .5) { const v = t - Lc.T0 - .5; c.x = FIM.x + .45 * sai(v / .4); c.dir = .28; c.acao = null; c.vel = 0;
      if (Lc.cAc && t >= Lc.tRe) { const w = t - Lc.tRe; c.acao = Lc.cAc; c.ta = w; if (Lc.cAc === 'comemora') { const k = sai(w / 1.6); c.x = mix(FIM.x + .45, 90.2, k); c.y = mix(FIM.y, 27.8, k); c.dir = Math.atan2(27.8 - FIM.y, 90.2 - FIM.x - .45); c.vel = w < 1.6 ? 6 : 0; } } }
    else { c.acao = null; }
    if (gk.gk) { gk.gk.p = Lc.gp; Lc.gEst = GA.passo(gk, t); }
    posBola(Lc, t, co.bola);
  }
  // ---------- 2D (sem 3D no aparelho): a cena desenhada no canvas ----------
  const gente = []; for (let l = 0; l < 11; l++) for (let i = 0; i < 47; i++) { const q = (l * 47 + i) * 7919 % 1009; if (q % 11) gente.push({ x: i * 19.6 + (l % 2) * 9 - 4 + q % 5, y: 34 + l * 25, e: .78 + l * .035, L: i < 24 ? 'CASA' : 'FORA', f: q % 63 / 10, c: q % 10, s: q % 5 }); }
  const animo = { CASA: .3, FORA: .3 };
  function torcida2D(a) {
    const r = a.r, fim = r && a.k > .66, feliz = fim ? (r.resultado === 'GOL' ? a.p.time : a.p.rival) : null;
    for (const Ld of ['CASA', 'FORA']) { const alvo = fim ? (Ld === feliz ? 1 : .04) : r ? .5 : .28; animo[Ld] += (alvo - animo[Ld]) * .12; }
    for (const t of gente) { const v = animo[t.L], K = kit[t.L], j = Math.abs(Math.sin(passo * (3 + v * 5) + t.f)) * (2 + v * 17), x = t.x, y = t.y - j, w = 15 * t.e; g.fillStyle = t.c < 6 ? K.camisa : t.c < 8 ? K.detalhe : ['#d9d4c7', '#6d7986'][t.c - 8]; g.fillRect(x - w / 2, y, w, 19 * t.e); g.fillStyle = V.PELE[t.s]; g.beginPath(); g.arc(x, y - 5 * t.e, 5.6 * t.e, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(8,18,28,.28)'; g.fillRect(0, 0, 900, 318);
  }
  function cena2D(a) { // a = {k: 0..1, r, p}
    const W = 900, H = 480, c = g.createLinearGradient(0, 0, 0, 260); c.addColorStop(0, '#0c1826'); c.addColorStop(1, '#22364a'); g.fillStyle = c; g.fillRect(0, 0, W, H); torcida2D(a);
    g.fillStyle = '#2a7a45'; g.fillRect(0, 318, W, 162); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 330); g.lineTo(W, 330); g.moveTo(90, 330); g.lineTo(20, 392); g.lineTo(880, 392); g.lineTo(810, 330); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); for (let x = 210; x <= 690; x += 16) { g.moveTo(x, 110); g.lineTo(x + (450 - x) * .06, 322); } for (let y = 110; y <= 322; y += 15) { g.moveTo(210, y); g.lineTo(690, y); } g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(210, 332); g.lineTo(210, 108); g.lineTo(690, 108); g.lineTo(690, 332); g.stroke();
    const p = a.p; if (!p) return; const k = a.k, r = a.r, voo2 = lim((k - .35) / .3, 0, 1), cor = kit[p.rival].gol, pele = V.PELE[p.goleiro.j.pele || 0];
    let bx = 450, by = 442, bt = 10; if (a.dest) { const D = a.dest; bx += ((D.y - 34) / 3.66 * 240) * voo2; by += (330 - D.z / 2.44 * 222 - 442) * voo2 - Math.sin(voo2 * Math.PI) * 22; bt = 10 - 4 * voo2; }
    // goleiro: curva suave até o canto
    const s = r ? r.lado - 1 : 0, u = r ? suave(.3, .62, k) : 0, px = 450 + s * 170 * u + (r ? 0 : Math.sin(passo * 1.6) * 18), py = 330 - Math.sin(Math.PI * Math.min(1, u * 1.2)) * 40 * (s ? 1 : 0) + (s ? 40 * suave(.62, .8, k) : 0), ang = s * 1.35 * u;
    g.save(); g.translate(px, py); g.rotate(ang); g.lineCap = 'round'; g.strokeStyle = '#1a1f28'; g.lineWidth = 15; g.beginPath(); g.moveTo(-9, -52); g.lineTo(-15 - 10 * u, -6); g.moveTo(9, -52); g.lineTo(15 + 4 * u, -6); g.stroke(); g.strokeStyle = cor; g.lineWidth = 12; const br = r ? u : .25;
    g.beginPath(); g.moveTo(-18, -98); g.lineTo(-40 + 22 * br, -78 - 70 * br); g.moveTo(18, -98); g.lineTo(40 - 22 * br, -78 - 70 * br); g.stroke(); g.fillStyle = '#fff'; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * (40 - 22 * br), -78 - 70 * br, 9, 0, 7); g.fill(); }
    g.fillStyle = cor; g.beginPath(); g.roundRect(-24, -108, 48, 60, 12); g.fill(); g.fillStyle = pele; g.beginPath(); g.arc(0, -124, 15, 0, 7); g.fill(); g.restore();
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(bx, Math.min(450, 452 - voo2 * 118), bt, bt * .35, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, bt, 0, 7); g.fill(); g.stroke();
    const cor2 = r ? Math.min(1, k / .35) : 0, x = 330 + 88 * cor2, ck = kit[p.time]; g.save(); g.translate(x, 476 - 8 * cor2); g.lineCap = 'round'; g.strokeStyle = V.PELE[p.cobrador.j.pele || 0]; g.lineWidth = 16; g.beginPath(); g.moveTo(-11, -62); g.lineTo(-13, -8); g.moveTo(11, -62); g.lineTo(13 + (cor2 === 1 && k < .6 ? 24 : 0), -8 - (cor2 === 1 && k < .6 ? 16 : 0)); g.stroke();
    g.fillStyle = ck.camisa; g.beginPath(); g.roundRect(-28, -130, 56, 60, 12); g.fill(); g.fillStyle = V.contraste(ck.camisa); g.font = '800 28px Arial'; g.textAlign = 'center'; g.fillText(p.cobrador.j.num, 0, -90); g.fillStyle = V.PELE[p.cobrador.j.pele || 0]; g.beginPath(); g.arc(0, -146, 17, 0, 7); g.fill(); g.restore();
  }
  // ---------- mira, alvo e indicadores na tela ----------
  function retGol() { if (leitor) { const A = leitor.projetar(105, 34 - 3.66, 2.44), Z = leitor.projetar(105, 34 + 3.66, 0); return [A[0], A[1], Z[0], Z[1]]; } return [210 / 900, 108 / 480, 690 / 900, 332 / 480]; }
  function miraDaTela(fx, fy) { const [x0, y0, x1, y1] = retGol(); return { x: lim(((fx - x0) / (x1 - x0) * 2 - 1) * 3.66 / 3.35, -1, 1), y: lim(((1 - (fy - y0) / (y1 - y0)) * 2.44 - .18) / 2.05, 0, 1) }; }
  function telaDaMira(m) { if (leitor) return leitor.projetar(105, 34 + m.x * 3.35, .18 + m.y * 2.05); const [x0, y0, x1, y1] = retGol(); return [mix(x0, x1, (m.x * 3.35 / 3.66 + 1) / 2), mix(y1, y0, (.18 + m.y * 2.05) / 2.44)]; }
  function indicadores() {
    const mirando = L && L.fase === 'mira' && L.qc === 'local' && L.mira, cav = mirando && L.tipo === 'cavadinha', m = cav ? { x: 0, y: .7 } : mirando ? L.mira : null;
    co.mira = m && leitor ? { x: 105, y: 34 + m.x * 3.35, z: .18 + m.y * 2.05 } : null; ui.mira.hidden = !m || !!leitor; if (m && !leitor) { const q = telaDaMira(m); ui.mira.style.left = q[0] * 100 + '%'; ui.mira.style.top = q[1] * 100 + '%'; }
    ui.forca.hidden = !mirando; if (mirando) { const F = Disputa.FAIXA[L.tipo], fx = ui.forca.querySelector('.fx'); fx.style.bottom = F[0] + '%'; fx.style.height = (F[1] - F[0]) + '%'; ui.forca.querySelector('.ench').style.height = L.forca + '%'; ui.forca.querySelector('b').style.bottom = L.forca + '%'; ui.forca.classList.toggle('boa', L.forca >= F[0] && L.forca <= F[1]); ui.forca.classList.toggle('alta', L.forca > 90); }
    const anel = L && L.fase === 'corrida' && L.qg === 'local' && !L.def && L.t > L.tIni - .3 && L.t < L.T0 + .12; ui.anel.hidden = !anel;
    if (anel) { const q = leitor ? leitor.projetar(BX, BY, .1) : [.5, .92], falta = L.T0 - L.t, r = 26 + 120 * lim(falta / 1.6, 0, 1); ui.anel.style.left = q[0] * 100 + '%'; ui.anel.style.top = q[1] * 100 + '%'; ui.anel.style.width = ui.anel.style.height = r + 'px'; ui.anel.classList.toggle('ja', falta < .32 && falta > -.06); }
  }
  const tutorial = txt => { ui.tut.hidden = !txt; ui.tut.textContent = txt || ''; };
  // ---------- desenho a cada quadro ----------
  function desenhar(dt) {
    if (L && L.fase === 'festa') festa(dt);
    const r = L && L.r, fim = r && L.revelou && L.fase !== 'replay', feliz = fim ? (r.resultado === 'GOL' ? L.p.time : L.p.rival) : L && L.fase === 'festa' ? d.vencedor : null;
    for (const Ld of ['CASA', 'FORA']) co.torcida[Ld] += ((feliz ? (Ld === feliz ? 1 : .05) : L && L.fase === 'corrida' ? .55 + .3 * lim((L.t - L.tIni) / (L.T0 - L.tIni), 0, 1) : .4) - co.torcida[Ld]) * Math.min(1, dt * 4);
    for (const a of P.values()) if (!a.gk || a.acao !== 'gkPen') a.ta += dt;
    if (leitor) { co.painel = { g: `${d.placar.CASA} x ${d.placar.FORA}`, t: 'PÊNALTIS' }; leitor.desenhar(co, dt); }
    else { const k = !L || !L.esc || !isFinite(L.tIni) ? 0 : L.t < L.T0 ? .35 * lim((L.t - L.tIni) / (L.T0 - L.tIni), 0, 1) : .35 + (L.t - L.T0) / 1.9 * .65; cena2D({ k: lim(k, 0, 1), r: L && L.fase !== 'mira' ? L.r : null, p: L && L.p, dest: L && L.r && L.dest }); }
    indicadores();
  }
  let ult = performance.now();
  (function laco(t) {
    if (!vivo || !document.contains(cv)) { fechar(); return; }
    const dt0 = WF.Liso && WF.Liso.esperando(leitor && leitor.r) ? 0 : Math.max(0, Math.min(.05, (t - ult) / 1000 || 0)) * (raiz.WFM_PEN_VEL || 1); ult = t; passo += dt0; entradaContinua(dt0); velCena = 1; if (anim) anim(dt0); desenhar(dt0 * velCena); requestAnimationFrame(laco);
  })(ult);
  // ---------- placar com bolinhas ----------
  function placar() {
    const vez = L && L.fase !== 'festa' && !L.revelou ? L.p.time : null;
    const linha = Ld => { const h = d.hist.filter(x => x.time === Ld), mostra = L && L.r && !L.revelou && L.p.time === Ld ? h.length - 1 : h.length, n = Math.max(d.serie, d.n.CASA, d.n.FORA); return `<div class="pen-linha">${V.escudo(time[Ld], 34)}<b>${esc(time[Ld].nome)}</b><span class="pen-bolas">${Array.from({ length: n }, (_, i) => { const x = i < mostra ? h[i] : null; return `<i class="${x ? (x.resultado === 'GOL' ? 'ok' : 'erro') : vez === Ld && i === mostra ? 'agora' : ''}" title="${x ? x.resultado : 'a cobrar'}">${x ? (x.resultado === 'GOL' ? '✓' : '✕') : ''}</i>`; }).join('')}</span><strong>${d.placar[Ld] - (L && L.r && !L.revelou && L.p.time === Ld && L.r.resultado === 'GOL' ? 1 : 0)}</strong></div>`; };
    $('.placar-pen').innerHTML = linha('CASA') + linha('FORA');
  }
  const info = p => `<p class="pen-info"><b>${p.subita ? 'Morte súbita' : 'Cobrança ' + p.numero}</b> · ${esc(time[p.time].nome)}${p.decisiva ? ' · <em>Cobrança decisiva</em>' : ''}${p.cobrador && p.cobrador.nervo ? ` · 💓 <em>${esc(p.cobrador.j.nome)} está nervoso</em>` : ''}</p>`;
  function dica(j) { const n = ['esquerdo', 'central', 'direito'], i = j.tend.indexOf(Math.max(...j.tend)); return `Olheiro: ${esc(j.nome)} bate ${j.tend[i]}% no ${i === 1 ? 'meio' : 'canto ' + n[i]}.`; }
  const avancado = !!op.opcoes.penAvancado, pular = () => '<button class="btn mini" data-resto>Simular o resto da disputa</button>';
  const ligarPular = () => { const b = acao.querySelector('[data-resto]'); if (b) b.onclick = () => { anim = null; if (L) L.fase = 'fim'; d.simularAteFim(); op.aoCobrar && op.aoCobrar(); terminar(); }; };
  function passar(nome, txt, ok) { acao.innerHTML = `<h3>Passe o aparelho para ${esc(nome)}</h3><p>${txt}</p><button class="btn ouro">Estou pronto</button>`; el.classList.add('coberto'); tutorial(''); acao.querySelector('button').onclick = () => { el.classList.remove('coberto'); ok(); }; }
  // ---------- entrada: teclado, mouse/dedo e controle ----------
  const teclas = {}; let padAnt = {};
  function entradaContinua(dt) {
    if (!L) return; const kicker = L.fase === 'mira' && L.qc === 'local', goleiro = L.fase === 'corrida' && L.qg === 'local' && !L.def && L.t > L.tIni - .3;
    if (kicker) { const ax = (teclas.ArrowRight || teclas.KeyD ? 1 : 0) - (teclas.ArrowLeft || teclas.KeyA ? 1 : 0), ay = (teclas.ArrowUp || teclas.KeyW ? 1 : 0) - (teclas.ArrowDown || teclas.KeyS ? 1 : 0); if (ax || ay) mover(ax * dt * 1.1, ay * dt * 1.1); if (L.carga !== null) { L.carga += dt; L.forca = Math.min(100, L.carga / 1.1 * 100); } }
    if (!(kicker || goleiro) || !comPad()) { padAnt = {}; return; }
    const p = Pad.pads()[0], b = n => Pad.b(p, n), novo = n => b(n) && !padAnt[n], sx = Math.abs(p.axes[0] || 0) > .25 ? p.axes[0] : 0, sy = Math.abs(p.axes[1] || 0) > .25 ? p.axes[1] : 0; Pad.usou();
    if (kicker && Pad.livre()) { const dx = sx + (b('dir') ? 1 : 0) - (b('esq') ? 1 : 0), dy = -sy + (b('cima') ? 1 : 0) - (b('baixo') ? 1 : 0); if (dx || dy) mover(dx * dt * 1.1, dy * dt * 1.1); if (novo('x')) segurar(true); else if (!b('x') && padAnt.x) segurar(false); if (novo('l1')) mudarTipo(-1); if (novo('r1')) mudarTipo(1); if (novo('t')) paradinha(!L.par); }
    if (goleiro) { if (sx < -.6 || novo('esq')) pulo(0); else if (sx > .6 || novo('dir')) pulo(2); else if (novo('x') || novo('baixo')) pulo(1); }
    padAnt = { x: b('x'), l1: b('l1'), r1: b('r1'), t: b('t'), esq: b('esq'), dir: b('dir'), baixo: b('baixo') };
  }
  function tecla(e) {
    if (!vivo || !L) return; const k = e.code, baixo = e.type === 'keydown'; let usou = false; if (/INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
    if (L.fase === 'mira' && L.qc === 'local') {
      if (/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(k)) { teclas[k] = baixo; usou = true; }
      if (k === 'Space' || k === 'Enter') { if (baixo && !e.repeat) segurar(true); else if (!baixo) segurar(false); usou = true; }
      if (baixo && /^(Digit|Numpad)[123]$/.test(k)) { mudarTipo(0, TIPOS[+k.slice(-1) - 1][0]); usou = true; } if (baixo && k === 'KeyP') { paradinha(!L.par); usou = true; }
    } else if (L.fase === 'corrida' && L.qg === 'local' && !L.def && baixo && L.t > L.tIni - .3) { const m = { ArrowLeft: 0, KeyA: 0, ArrowRight: 2, KeyD: 2, ArrowDown: 1, KeyS: 1, Space: 1 }[k]; if (m !== undefined) { pulo(m); usou = true; } }
    else if (L.fase === 'replay' && baixo && /^(Space|Enter|Escape)$/.test(k)) { L.pulaReplay = true; usou = true; }
    if (usou) { e.preventDefault(); e.stopPropagation(); }
  }
  raiz.addEventListener('keydown', tecla, true); raiz.addEventListener('keyup', tecla, true);
  const fracao = e => { const r = palco.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  let dedo = null;
  palco.addEventListener('pointerdown', e => {
    if (!L) return; if (L.fase === 'replay') { L.pulaReplay = true; return; } const f = fracao(e);
    if (L.fase === 'mira' && L.qc === 'local') { L.mira = miraDaTela(f[0], f[1]); dedo = { id: e.pointerId, tipo: e.pointerType }; try { palco.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ } if (e.pointerType === 'mouse') segurar(true); e.preventDefault(); }
    else if (L.fase === 'corrida' && L.qg === 'local' && !L.def) { dedo = { id: e.pointerId, x: e.clientX, gk: true }; e.preventDefault(); }
  });
  palco.addEventListener('pointermove', e => {
    if (!L) return; const f = fracao(e);
    if (L.fase === 'mira' && L.qc === 'local' && (e.pointerType === 'mouse' || dedo && dedo.id === e.pointerId)) L.mira = miraDaTela(f[0], f[1]);
    else if (dedo && dedo.gk && dedo.id === e.pointerId && L.fase === 'corrida' && !L.def && Math.abs(e.clientX - dedo.x) > 28) { pulo(e.clientX < dedo.x ? 0 : 2); dedo = null; } // deslizou o dedo: pula para esse lado
  });
  const solta = e => { if (!dedo || dedo.id !== e.pointerId) return; const q = dedo; dedo = null; if (q.gk && L && L.fase === 'corrida' && !L.def) pulo(1); else if (q.tipo === 'mouse' && L && L.fase === 'mira') segurar(false); };
  palco.addEventListener('pointerup', solta); palco.addEventListener('pointercancel', solta);
  function mover(dx, dy) { L.mira = { x: lim(L.mira.x + dx, -1, 1), y: lim(L.mira.y + dy, 0, 1) }; }
  // ---------- cobrador humano: mira, tipo, paradinha e força ----------
  function mudarTipo(passo1, nome) { const i = TIPOS.findIndex(x => x[0] === L.tipo); L.tipo = nome || TIPOS[(i + passo1 + 3) % 3][0]; acao.querySelectorAll('[data-tipo]').forEach(b => b.classList.toggle('sel', b.dataset.tipo === L.tipo)); }
  function paradinha(v) { L.par = v; const c = acao.querySelector('#pen-par'); if (c) c.checked = v; }
  function segurar(on) { if (!L || L.fase !== 'mira') return; if (on) { if (L.carga === null) { L.carga = 0; L.forca = 0; } return; } if (L.carga === null) return; const f = Math.round(L.forca); L.carga = null; L.pronto({ mira: L.tipo === 'cavadinha' ? null : { ...L.mira }, forca: f, tipo: L.tipo, paradinha: L.par, timing: Disputa.qualidade(L.tipo, f) }); }
  function telaCobrador(pronto) {
    const p = L.p, j = p.cobrador.j, h = M.hash(d.cfg.seed, 'mira0', d.hist.length) % 100 / 100; Object.assign(L, { fase: 'mira', mira: { x: (h - .5) * 1.1, y: .3 + h * .3 }, tipo: 'colocado', par: false, carga: null, forca: 0, pronto });
    acao.innerHTML = info(p) + `<h3>${esc(j.nome)} na bola</h3>${avancado ? `<p>Finalização ${j.attr.fin} · Frieza ${j.attr.fri} · ${esc(j.pers)}</p>` : ''}<div class="pen-tipos">${TIPOS.map(([k, n, x]) => `<button type="button" class="btn mini${k === 'colocado' ? ' sel' : ''}" data-tipo="${k}" title="${x}">${n}</button>`).join('')}<label class="campo caixa"><input type="checkbox" id="pen-par"> Paradinha</label></div><button type="button" class="btn ouro pen-chutar" id="pen-chutar">⚽ Segure para chutar</button> ` + pular();
    ligarPular(); acao.querySelectorAll('[data-tipo]').forEach(b => { b.onclick = () => mudarTipo(0, b.dataset.tipo); }); acao.querySelector('#pen-par').onchange = e => { L.par = e.target.checked; };
    const bt = acao.querySelector('#pen-chutar'); bt.onpointerdown = e => { e.preventDefault(); try { bt.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ } segurar(true); }; bt.onpointerup = bt.onpointercancel = () => segurar(false); bt.onclick = e => e.preventDefault();
    tutorial(comPad() ? 'Mire no analógico · segure ✕ e solte na faixa verde · L1/R1 troca o chute' : toque ? 'Arraste o dedo no gol para mirar · segure CHUTAR e solte na faixa verde' : 'Mire com o mouse ou as setas · segure o clique ou ESPAÇO e solte na faixa verde · 1 2 3 troca o chute');
  }
  // ---------- goleiro humano: escolhe o lado na hora do chute ----------
  function telaGoleiro() {
    const p = L.p; acao.innerHTML = info(p) + `<h3>Você é ${esc(p.goleiro.j.nome)}, no gol</h3><p>${dica(p.cobrador.j)} Pule quando o círculo fechar (verde = na hora).</p><div class="pen-gk">${LADOS.map((n, i) => `<button type="button" class="btn ${i === 1 ? '' : 'ouro'}" data-l="${i}">${i === 0 ? '⬅ ' : ''}${i === 1 ? 'Ficar no meio' : n}${i === 2 ? ' ➡' : ''}</button>`).join('')}</div>`;
    acao.querySelectorAll('[data-l]').forEach(b => { b.onpointerdown = e => { e.preventDefault(); pulo(+b.dataset.l); }; });
    tutorial(comPad() ? 'Na hora do chute: analógico para o lado do pulo · ✕ fica no meio' : toque ? 'Na hora do chute, deslize o dedo para o lado do pulo (um toque = ficar no meio)' : 'Na hora do chute: ← pula à esquerda · → à direita · ↓ fica no meio');
  }
  function pulo(lado) { if (!L || L.def || L.fase !== 'corrida' || L.qg !== 'local') return; const f = { lado, esperar: false, momento: +(L.t - L.T0).toFixed(3) }; emitir('escolha', { papel: 'goleiro', n: L.n, time: L.p.rival, escolha: f }); resolver(f); acao.querySelectorAll('[data-l]').forEach(b => { b.disabled = true; b.classList.toggle('sel', +b.dataset.l === lado); }); tutorial(''); }
  // ---------- uma cobrança ----------
  function preparar(Lc) {
    const n = { CASA: 0, FORA: 0 }; for (const a of P.values()) { a.vel = 0; a.ta = 0; a.salto = null; a.gk = null; a.alt = 0; const i = n[a.lado]++;
      if (a.id === Lc.p.cobrador.j.id) Object.assign(a, { x: INI.x, y: INI.y, dir: Math.atan2(BY - INI.y, BX - INI.x), acao: null });
      else if (a.id === Lc.p.goleiro.j.id) { Object.assign(a, { x: GX, y: 34, dir: Math.PI }); if (GA) GA.ligar(a, Lc.gp, leitor, co.bola); }
      else Object.assign(a, { x: 54, y: a.lado === 'CASA' ? 20 + i * 1.15 : 37 + i * 1.15, dir: 0, acao: 'abraco' }); }
    Object.assign(co.bola, { x: BX, y: BY, z: 0 }); co.evento = { tipo: 'PENALTI', time: Lc.p.time }; co.posse = Lc.p.time; ui.aviso.hidden = true;
  }
  function proxima() {
    const p = d.proximo(); if (!p) return terminar(); const n = d.hist.length, quem = Ld => virouIA[Ld] ? 'ia' : remoto[Ld] ? 'remoto' : op.humanos[Ld] ? 'local' : 'ia';
    L = { p, n, t: 0, tIni: Infinity, T0: Infinity, fase: 'espera', esc: null, def: null, r: null, qc: quem(p.time), qg: quem(p.rival), carga: null, forca: 0, hr: M.hash(d.cfg.seed, 'rebote', n) % 100 / 100, sem: M.hash(d.cfg.seed, 'goleiro', n) };
    L.gp = GA ? GA.plano({ gx: GX, gy: 34, semente: L.sem }) : null; preparar(L); placar(); camera('tv', true); tutorial(''); anim = dt => { L.t += dt; if (leitor) cena(L, L.t); };
    const ia = d.ia(), Lc = L; emitir('vez', { time: p.time, rival: p.rival, numero: p.numero, cobrador: p.cobrador.j.nome, goleiro: p.goleiro.j.nome, cobra: L.qc, defende: L.qg });
    const depoisCobrador = () => { if (Lc !== L) return; if (L.qg === 'local') { if (L.qc === 'local') passar(op.humanos[p.rival], 'A escolha do cobrador está guardada. Pule na hora do chute!', correr); else correr(); } else if (L.qg === 'remoto') esperar('def', correr); else { L.def = ia.def; correr(); } };
    if (L.qc === 'local') { const vai = () => telaCobrador(e => { L.esc = Disputa.normalizar(e); L.fase = 'espera'; tutorial(''); emitir('escolha', { papel: 'cobrador', n: L.n, time: p.time, escolha: L.esc }); depoisCobrador(); }); if (L.qg === 'local') passar(op.humanos[p.time], `${esc(op.humanos[p.rival])}, não vale olhar! Agora é a escolha do cobrador.`, vai); else vai(); }
    else if (L.qc === 'remoto') { acao.innerHTML = info(p) + `<h3>Esperando ${esc(p.cobrador.j.nome)} escolher a cobrança...</h3>`; esperar('esc', depoisCobrador); }
    else { L.esc = Disputa.normalizar(ia.esc); acao.innerHTML = info(p) + `<h3>${esc(p.cobrador.j.nome)} ajeita a bola...</h3>` + pular(); ligarPular(); let t = 0; anim = dt => { L.t += dt; if (leitor) cena(L, L.t); if ((t += dt) > .7 && Lc === L) { anim = null; depoisCobrador(); } }; }
  }
  function esperar(k, ok) { const Lc = L, c = caixa[Lc.n] = caixa[Lc.n] || {}; if (c[k]) { Lc[k] = Disputa.normalizar && k === 'esc' ? Disputa.normalizar(c[k]) : c[k]; return ok(); } c.espera = { k, ok }; }
  function entregar(k, x, n0) { const n = n0 === undefined || n0 === null ? d.hist.length : +n0, c = caixa[n] = caixa[n] || {}; c[k] = x; if (c.espera && c.espera.k === k && L && L.n === n) { const w = c.espera; c.espera = null; L[k] = k === 'esc' ? Disputa.normalizar(x) : x; w.ok(); } }
  function correr() { // a corrida para a bola; resolve assim que as duas escolhas existem
    const Lc = L, p = L.p; L.fase = 'corrida'; L.tIni = L.t + .85; L.T0 = L.tIni + (L.esc.paradinha ? 1.55 : 1.05); L.v = voo(L.esc, lim(L.esc.forca / 100, .2, 1)); L.dest = destino(L);
    L.gp = GA ? GA.plano({ gx: GX, gy: 34, tChute: L.T0, semente: L.sem }) : null; camera('tv');
    if (L.qg === 'local') telaGoleiro(); else acao.innerHTML = info(p) + `<h3>${esc(p.cobrador.j.nome)} parte para a bola...</h3>`;
    if (L.def) resolver(L.def); let apitou = false, chutou = false; Som.empolgar(.55);
    anim = dt => {
      if (Lc !== L) return; L.t += dt; if (!apitou && L.t > L.tIni - .75) { apitou = true; Som.apito(); }
      if (!L.def && L.t >= L.T0 + .1) { const f = { lado: 1, esperar: true, momento: .3 }; if (L.qg === 'local') emitir('escolha', { papel: 'goleiro', n: L.n, time: p.rival, escolha: f }); resolver(f); } // não pulou: ficou parado e tenta ler
      if (leitor) cena(L, L.t); else if (L.gp && GA && L.gp.modo) L.gEst = GA.quadro(L.gp, L.t);
      if (!chutou && L.t >= L.T0) { chutou = true; Som.chute(lim(L.esc.forca / 100, .3, 1)); camera('perto'); }
      if (L.r && !L.revelou && L.t >= L.tRev) revelar();
      if (L.r && L.t >= L.tEnd) { anim = null; fimLance(); }
    };
  }
  function resolver(def) {
    if (L.r) return; L.def = def; const prov = L.dest; L.r = d.cobrar(L.esc, def); L.tRes = L.t; if (L.t > L.T0) L.destP = prov; op.aoCobrar && op.aoCobrar();
    const r = L.r; L.dest = destino(L); L.tK = L.T0 + L.v.tB * UK; L.tRev = (r.resultado === 'DEFENDIDO' ? L.tK : L.T0 + L.v.tB) + .08; L.tEnd = L.tRev + 3; L.tRe = L.tRev + .35;
    if (GA) { const alvo = curva(L, L.dest, UK), lado = r.lado - 1, defende = r.resultado === 'DEFENDIDO', h = L.hr;
      const tSai = def.momento !== undefined && def.momento !== null ? Math.max(L.t, L.T0 + def.momento) : def.esperar ? L.T0 + .13 : L.T0 - .05 - h * .09;
      L.gp = GA.plano({ gx: GX, gy: 34, tChute: L.T0, tBola: L.v.tB * UK, alvo: { y: alvo.y, z: alvo.z }, lado, defende, tarde: !defende && r.acertou && r.resultado === 'GOL' && !!lado && Math.abs(alvo.y - 34) > 1.7, segura: defende && (lado === 0 || alvo.z < 1.5 && h < .5), tSai, reacao: defende ? 'festa' : r.resultado === 'GOL' ? 'lamenta' : 'alivio', semente: L.sem });
      if (!lado && !defende && r.resultado === 'GOL') L.gp.Y = alvo.y; }
  }
  function revelar() {
    const r = L.r, gol = r.resultado === 'GOL', feliz = gol ? L.p.time : L.p.rival; L.revelou = true; ui.aviso.hidden = false; ui.aviso.textContent = TXT[r.resultado]; ui.aviso.className = 'pen-aviso ' + (gol ? 'ok' : 'erro');
    (gol ? Som.gol : r.resultado === 'TRAVE' ? Som.trave : Som.uuh)(); Som.empolgar(gol ? 1 : .8); placar(); co.evento = gol ? { tipo: 'GOL', time: L.p.time } : { tipo: 'DEFESA', time: L.p.rival };
    L.cAc = gol ? 'comemora' : r.resultado === 'DEFENDIDO' ? 'lamenta' : 'cabeca'; for (const a of P.values()) if (a.id !== L.p.cobrador.j.id && a.id !== L.p.goleiro.j.id) { a.ta = 0; a.acao = a.lado === feliz ? 'comemora' : 'abraco'; }
    const ultimo = d.hist[d.hist.length - 1]; emitir('resultado', ultimo);
    acao.innerHTML = info(L.p) + `<h3>${TXT[r.resultado]} ${r.tipo === 'cavadinha' ? '(de cavadinha)' : ''}${r.porCima ? '— isolou por cima' : ''}${r.trocou ? '— o goleiro saiu cedo e ele trocou de canto' : ''}${r.tarde ? '— o goleiro pulou atrasado' : ''}</h3>`;
  }
  function fimLance() {
    const r = L.r, decide = !!d.vencedor; ui.aviso.hidden = true; Som.empolgar(.4);
    if (leitor && (r.resultado === 'DEFENDIDO' || decide && r.resultado === 'GOL')) return replay(L, () => proxima());
    proxima();
  }
  function replay(Lc, depois) { // câmera lenta de lado: a defesa e o gol decisivo
    Lc.fase = 'replay'; Lc.pulaReplay = false; let t = Lc.T0 - .55; const ate = Lc.tRev + .95; camera('replay', true); ui.tag.hidden = false; tutorial(toque ? 'Toque para pular o replay' : 'Clique ou ESPAÇO para pular o replay');
    anim = dt => { velCena = .4; t += dt * .4; cena(Lc, t); if (t >= ate || Lc.pulaReplay) { anim = null; ui.tag.hidden = true; tutorial(''); camera('tv', true); depois(); } };
  }
  // ---------- fim: o time campeão corre para festejar ----------
  function terminar() { if (WF.Musica) WF.Musica.fimMomento('tensao', .4);
    const v = d.vencedor, nome = time[v].nome; tutorial(''); ui.aviso.hidden = true; ui.tag.hidden = true; co.mira = null; L = Object.assign(L || {}, { fase: 'festa', t: 0, revelou: true, p: L ? L.p : d.proximo() || { time: v, rival: v === 'CASA' ? 'FORA' : 'CASA' } }); anim = null; placar();
    const ult = d.hist[d.hist.length - 1], heroi = ult ? (ult.resultado === 'GOL' && ult.time === v ? ult.cobrador : ult.time !== v && d.cfg.goleiros[v].j.id) : null; let i = 0;
    for (const a of P.values()) { a.gk = null; a.salto = null; a.ta = 0; if (a.lado === v) { const k = i++, hero = a.id === heroi; a.alvoF = hero ? [97.5, 34] : [93 + (k % 4) * 1.3 + Math.sin(k) * .6, 28.5 + k * 1.05]; a.acao = null; if (a.x < 80 && !hero) { a.x = 78 + (k % 3) * 1.5; a.y = 26 + k * 1.4; } /* saem do meio-campo correndo (fora da câmera) */ else if (a.x < 80) { a.x = 84; a.y = 34; } } else { a.alvoF = null; a.acao = 'lamenta'; if (a.x > 80) { a.x = 60 + Math.random() * 4; a.y = 30 + Math.random() * 8; } } }
    Object.assign(co.bola, { x: 98.2, y: 34.6, z: 0 }); co.evento = { tipo: 'GOL', time: v }; camera('festa', true); Som.gol(); Som.empolgar(1);
    acao.innerHTML = `<h3>🏆 ${esc(nome)} vence nos pênaltis: ${d.placar.CASA} a ${d.placar.FORA}</h3><button class="btn ouro">Continuar</button>`; emitir('fim', { vencedor: v, placar: { ...d.placar }, hist: d.hist.slice() });
    acao.querySelector('button').onclick = () => { fechar(); op.aoFim(d); };
  }
  function festa(dt) { for (const a of P.values()) { if (!a.alvoF) continue; const dx = a.alvoF[0] - a.x, dy = a.alvoF[1] - a.y, dd = Math.hypot(dx, dy); if (dd > .35) { const v = Math.min(dd / dt, 7.2); a.x += dx / dd * v * dt; a.y += dy / dd * v * dt; a.dir = Math.atan2(dy, dx); a.vel = v; a.acao = null; } else { a.vel = 0; if (a.acao !== 'comemora') { a.acao = 'comemora'; a.ta = 0; a.dir = Math.PI; } } } }
  function fechar() { if (!vivo && !leitor) return; vivo = false; if (WF.Musica) WF.Musica.fimMomento('tensao'); anim = null; raiz.removeEventListener('keydown', tecla, true); raiz.removeEventListener('keyup', tecla, true); if (leitor) { leitor.fechar(); leitor = null; } }
  // ---------- API (rede, testes) ----------
  const DIR = { esquerda: -1, centro: 0, meio: 0, direita: 1 }, num = v => typeof v === 'string' ? (DIR[v.toLowerCase()] || 0) : lim(+v || 0, -1, 1);
  const api = {
    cobrar(dir, altura, forca, tipo, par) { const e = dir && typeof dir === 'object' ? dir : { mira: { x: num(dir) * .78, y: altura === 'alto' ? .8 : altura === 'baixo' ? .15 : lim(+altura || 0, 0, 1) }, forca: forca === undefined ? 70 : forca, tipo: tipo || 'colocado', paradinha: !!par }; if (L && L.fase === 'mira' && L.pronto && L.qc === 'local') return L.pronto(e); entregar('esc', e); },
    defender(dir, momento) { const f = dir && typeof dir === 'object' ? dir : { lado: num(dir) + 1, esperar: false, momento: momento === undefined ? 0 : +momento }; if (L && L.fase === 'corrida' && L.qg === 'local' && !L.def) return pulo(f.lado); entregar('def', f); },
    on(nome, fn) { (ouvintes[nome] = ouvintes[nome] || []).push(fn); return api; },
    onEscolhaLocal(fn) { return api.on('escolha', fn); }, // fn({ papel: 'cobrador'|'goleiro', n, time, escolha }): mande pela rede
    receberEscolhaRemota(x) { // x = { papel: 'cobrador'|'goleiro'|'c'|'g', n, escolha } ou só { dir, altura, forca, tipo } / { lado, momento } (o papel sai da vez)
      const papel = x.papel ? (/^(c|cobrador)$/.test(x.papel) ? 'esc' : 'def') : x.lado !== undefined || x.momento !== undefined ? 'def' : 'esc', v = x.escolha || x;
      const e = papel === 'esc' ? (v.mira || v.zona !== undefined || v.tipo === 'cavadinha' && v.dir === undefined ? v : { mira: { x: num(v.dir) * .78, y: v.altura === 'alto' ? .8 : v.altura === 'baixo' ? .15 : lim(+v.altura || 0, 0, 1) }, forca: v.forca === undefined ? 70 : v.forca, tipo: v.tipo || 'colocado', paradinha: !!v.paradinha }) : (v.lado !== undefined ? v : { lado: num(v.dir) + 1, esperar: false, momento: +v.momento || 0 });
      entregar(papel, e, x.n);
    },
    semRemoto() { // o amigo saiu: o computador assume o lado dele (inclusive a escolha que estava sendo esperada)
      for (const k in remoto) if (remoto[k]) virouIA[k] = true; if (L && L.qc === 'remoto') L.qc = 'ia'; if (L && L.qg === 'remoto') L.qg = 'ia'; const c = caixa[L ? L.n : -1];
      if (c && c.espera && L) { const ia = d.ia(), w = c.espera; c.espera = null; L[w.k] = w.k === 'esc' ? Disputa.normalizar(ia.esc) : ia.def; w.ok(); }
    },
    estado: () => ({ fase: L ? L.fase : null, vez: L && L.p ? { time: L.p.time, rival: L.p.rival, numero: L.p.numero } : null, placar: { ...d.placar }, hist: d.hist.slice(), vencedor: d.vencedor }),
    fechar, d, depurar: () => ({ leitor, L, P, co })
  };
  if (WF.Musica) WF.Musica.momento('tensao', { laco: true, forca: .9, vale: () => vivo && el.isConnected }); // trilha de tensão até a última cobrança
  if (leitor) raiz.WFM_PEN = api; // para os roteiros de foto
  proxima(); return api;
}
// O 3D chega depois do menu (js/carregador.js). Se a disputa abrir antes, mostra "Preparando o estádio…" e devolve na hora
// uma API que guarda as chamadas (rede, ouvintes) e as repassa à tela de verdade quando o 3D chegar (no máximo 8 s; depois abre em 2D).
function abrirQuandoPronto(el, op) {
  const C = WF.Carregador;
  if (!C || C.pronto || WF.Leitor3D || !C.quando || op.opcoes && op.opcoes.pen3D === false) return abrir(el, op);
  estilo(); el.innerHTML = '<section class="penaltis pen2"><div class="painel" role="status" style="text-align:center;padding:2rem">⚽ Preparando o estádio para os pênaltis…</div></section>';
  const fila = [], d = op.disputa; let real = null, cancelado = false;
  const pede = nome => (...a) => { if (real) return real[nome](...a); fila.push([nome, a]); if (nome === 'on' || nome === 'onEscolhaLocal') return api; };
  const api = { d, depurar: () => real && real.depurar() };
  for (const n of ['cobrar', 'defender', 'on', 'onEscolhaLocal', 'receberEscolhaRemota', 'semRemoto']) api[n] = pede(n);
  api.estado = () => real ? real.estado() : { fase: 'carregando', vez: null, placar: { ...d.placar }, hist: d.hist.slice(), vencedor: d.vencedor };
  api.fechar = () => { cancelado = true; if (real) real.fechar(); };
  let foi = false; const vai = () => { if (foi || cancelado) return; foi = true; if (!el.isConnected) return; real = abrir(el, op); for (const [n, a] of fila.splice(0)) try { real[n](...a); } catch (e) { console.error(e); } };
  C.quando().then(vai, vai); setTimeout(vai, 8000);
  return api;
}
raiz.WFM.PenaltisTela = { abrir: abrirQuandoPronto };
})(window);
