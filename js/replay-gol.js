/* REPLAY DO GOL COMO NA TV: depois da comemoração, a vinheta da emissora do campeonato (inventada, ver transmissao.js)
   cruza a tela e o lance volta em três câmeras — do alto da lateral, nas costas de quem chutou e do alto do gol — com câmera lenta
   no chute, o letreiro REPLAY, o nome de quem fez e o minuto. Qualquer tecla, botão do controle ou toque na tela pula.
   Usa a gravação que o próprio jogo já faz no gol (arcade.js guarda os últimos quadros em J.replay e arcade-tela.js toca
   o replay com o evento REPLAY): aqui só se escolhe o quadro e a câmera de cada momento. O jogo fica parado enquanto o
   replay passa, como antes; no online cada aparelho vê o seu e o jogo segue quando ele acaba ou alguém pula. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {};
const LENTO = .3, VIN = .85, HZ = 30, NOMES = { lado: 'CÂMERA DA TV', gol: 'ATRÁS DO GOL', artilheiro: 'VISÃO DO ARTILHEIRO' };
const suave = v => v * v * (3 - 2 * v), esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const velBola = (F, i) => { const a = F[i - 1].bola, b = F[i].bola; return Math.hypot(b.x - a.x, b.y - a.y, (b.z || 0) - (a.z || 0)) * HZ; };

/* O roteiro do replay a partir dos quadros gravados (30 por segundo):
   acha o chute (a bola dispara rumo ao gol) e monta os três planos de trás para a frente, para que todos terminem na rede.
   orc: segundos que o replay pode durar (o jogo toca no máximo os quadros gravados a 15 por segundo). */
function roteiro(F, orc) {
  const N = F ? F.length : 0; if (N < 8) return null; orc = orc || N / 15;
  let gol = N - 1; for (let i = 1; i < N; i++) { const b = F[i].bola; if (b.x < -.2 || b.x > 105.2) { gol = i; break; } }
  let chute = -1; for (let i = gol; i > 1; i--) { if (velBola(F, i) > 11) chute = i - 1; else if (chute >= 0) break; }
  if (chute < 0) chute = Math.max(0, gol - 12);
  const ritmo = p => HZ * (LENTO + (1 - LENTO) * suave(Math.min(1, Math.abs(p - chute) / 16))); // quadros por segundo de verdade
  const total = Math.max(2.4, orc - VIN), lado = F[gol].bola.x > 52.5 ? 1 : -1;
  const plano = (tipo, fim, dur) => { let ini = fim, s = 0; while (ini > 0 && s < dur) { s += 1 / ritmo(ini); ini--; } return { tipo, ini, fim, dur: s }; };
  const fim = Math.min(N - 1, gol + 6), planos = [plano('lado', fim, total * .42), plano('artilheiro', fim, total * .3), plano('gol', fim, total * .28)];
  return { chute, gol, lado, planos, ritmo, dur: VIN + planos.reduce((s, p) => s + p.dur, 0) };
}
const mist = (a, b, f) => a + (b - a) * f;
function entre(q, n, f) { // quadro no meio de dois (câmera lenta sem trancos)
  if (!n || !f) return q; const N = new Map(n.P.map(a => [a.id, a])), B = {}; for (const k of ['x', 'y', 'z']) B[k] = mist(q.bola[k] || 0, n.bola[k] || 0, f);
  return { ...q, bola: B, P: q.P.map(a => { const b = N.get(a.id); if (!b || Math.hypot(b.x - a.x, b.y - a.y) > 3) return a; const g = Math.atan2(Math.sin(b.dir - a.dir), Math.cos(b.dir - a.dir)); return { ...a, x: mist(a.x, b.x, f), y: mist(a.y, b.y, f), vel: mist(a.vel, b.vel, f), passo: mist(a.passo, b.passo, f), dir: a.dir + g * f, ta: a.acao === b.acao && b.ta > a.ta ? mist(a.ta, b.ta, f) : a.ta }; }) };
}

/* Onde ficam as câmeras (metros, meio do campo = 0): presas em tripé e acima da altura dos jogadores, para nada tapar a bola.
   A do gol fica baixa, atrás da rede: a bola vem na direção da tela e estufa o pano.
   Todas partem do ponto do chute; só o giro e o zoom acompanham a bola. */
function tripes(F, r, id) {
  const q = F[r.chute], s = r.lado, bx = q.bola.x - 52.5, bz = q.bola.y - 34, perto = v => v.slice().sort((a, b) => Math.hypot(a.x - q.bola.x, a.y - q.bola.y) - Math.hypot(b.x - q.bola.x, b.y - q.bola.y))[0], a = q.P.find(p => p.id === id && Math.hypot(p.x - q.bola.x, p.y - q.bola.y) < 3) || perto(q.P), ax = a ? a.x - 52.5 : bx, az = a ? a.y - 34 : bz;
  const gx = s * 52.5, dx = gx - ax, dz = -az, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, v = az > 0 ? -1 : 1, longe = Math.min(17, 11 + d * .3);
  return { lado: [(ax + gx) / 2 - s * 1.5, 5.4 + d * .06, Math.min(36, Math.max(az, 0) + longe)], artilheiro: [ax - ux * 6.4 - uz * 2.5 * v, 3.5, az - uz * 6.4 + ux * 2.5 * v], gol: [s * 57.6, 2.5, Math.max(-3, Math.min(3, az * .2))], chute: [ax, az], autor: a ? a.id : null };
}
function zoom(de, para, pontos, asp, min, max) { // abertura da lente que deixa todos os pontos no quadro, com folga
  const h = Math.atan2(para[2] - de[2], para[0] - de[0]), e = Math.atan2(para[1] - de[1], Math.hypot(para[0] - de[0], para[2] - de[2])); let v = 0;
  for (const p of pontos) { const g = Math.atan2(p[2] - de[2], p[0] - de[0]) - h, l = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))), y = Math.abs(Math.atan2(p[1] - de[1], Math.hypot(p[0] - de[0], p[2] - de[2])) - e); v = Math.max(v, y, Math.atan(Math.tan(Math.min(1.2, l)) / asp)); }
  return Math.max(min, Math.min(max, v * 2 * 57.3 * 1.3));
}

let ativo = null; // o replay que está passando agora (um por vez)
const ReplayGol = { roteiro, entre, tripes, zoom, LENTO, VIN, get ativo() { return !!ativo; }, // estado: para as fotos de conferência
  get estado() { return ativo ? { t: ativo.t, camera: (ativo.r.planos[ativo.k] || {}).tipo || 'vinheta', quadro: ativo.p, quadros: ativo.F.length, chute: ativo.r.chute, gol: ativo.r.gol, planos: ativo.r.planos.map(p => [p.tipo, p.ini, p.fim, +p.dur.toFixed(2)]) } : null; } };
WF.ReplayGol = ReplayGol;
if (typeof module !== 'undefined' && module.exports) module.exports = ReplayGol;

const L3 = WF.Leitor3D && WF.Leitor3D.prototype; if (!L3 || !raiz.document) return;

function captura(J, L) { // na hora do gol: os quadros gravados, quem fez, o minuto e as cores
  const e = (J.eventos || []).filter(x => x.tipo === 'GOL').pop(), F = J.replay, ult = F[F.length - 1] || { P: [] }, a = J.autorGol || (e && ult.P.find(x => x.id === e.autor)) || null; // no online o convidado só tem o evento
  const lado = J.golDe || (e && e.time) || (a && a.lado) || 'CASA', per = J.periodo || 1, m = Math.floor(J.min || 0), b = (per - 1) * 45, t = (L.cfg[lado === 'CASA' ? 'casa' : 'fora'] || {}).time || {};
  return { quadros: F, id: a && a.id, nome: a && a.j ? a.j.nome : '', num: a && a.j ? a.j.num : '', contra: !!(a && a.lado && a.lado !== lado), minuto: m >= 45 ? `${b + 45}+${m - 44}'` : `${b + m + 1}'`, time: t.nome || '', sigla: t.sigla || '', cor: L.kit && L.kit[lado] ? L.kit[lado].camisa : '#1f6fd1', placar: J.placar ? `${J.placar.CASA} - ${J.placar.FORA}` : '' };
}

class Diretor {
  constructor(L, cap) {
    const F = this.F = cap.quadros; this.L = L; this.cap = cap; this.r = roteiro(F, F.length / 15 - .35); if (!this.r) throw new Error('replay curto'); this.tri = tripes(F, this.r, cap.id);
    this.t = 0; this.k = -1; this.p = this.r.planos[0].ini; this.vivo = true; this.saiu = false; this.corte = true;
    const EM = this.EM = WF.Transmissao && WF.Transmissao.escolher ? (() => { try { return WF.Transmissao.escolher(L.cfg); } catch (e) { return null; } })() : null;
    const palco = this.palco = L.caixa, raizT = this.raiz = palco && palco.parentNode || document.body, logo = n => EM && EM.logo ? EM.logo(n) : '', toque = raiz.matchMedia && matchMedia('(pointer: coarse)').matches;
    const el = this.el = document.createElement('div'); el.className = 'rg' + (EM ? ' em-' + EM.id : ''); el.setAttribute('aria-live', 'polite');
    if (EM) for (const [k, v] of [['--rg-a', EM.a], ['--rg-b', EM.b], ['--rg-c', EM.c]]) if (v) el.style.setProperty(k, v);
    const extra = EM && EM.replay && !/^replay$/i.test(EM.replay) ? `<em>${esc(EM.replay)}</em>` : '';
    el.innerHTML = `<div class="rg-vin on"><i></i><i></i><i></i><div class="rg-marca">${logo(58)}<b>${esc(EM ? EM.replay : 'REPLAY')}</b>${EM ? `<small>${esc(EM.nome)}</small>` : ''}</div></div>`
      + `<div class="rg-tag">${logo(16)}<b>REPLAY</b>${extra}<span class="rg-cam"></span><span class="rg-lento">CÂMERA LENTA</span></div>`
      + `<div class="rg-terco"><span class="rg-gol" style="background:${esc(cap.cor)}">⚽ ${cap.contra ? 'GOL CONTRA' : 'GOL'}</span>${cap.num !== '' && cap.num !== undefined ? `<span class="rg-num">${esc(cap.num)}</span>` : ''}<b>${esc(cap.nome || 'Gol')}</b><em>${esc(cap.minuto)}</em><small>${esc(cap.time)}${cap.placar ? ' · ' + esc(cap.placar) : ''}</small></div>`
      + `<div class="rg-pula">${toque ? 'Toque na tela para pular' : 'Aperte qualquer botão para pular'}</div><div class="rg-flash"></div>`;
    raizT.appendChild(el); raizT.classList.add('rg-on'); this.cam = el.querySelector('.rg-cam'); this.flash = el.querySelector('.rg-flash'); this.lento = el.querySelector('.rg-lento');
    this.tecla = e => { if (e.repeat || /^(Shift|Control|Alt|Meta)/.test(e.key || '')) return; this.pular(); };
    this.toque = e => { if (!this.vivo) return; e.stopPropagation(); if (e.cancelable) e.preventDefault(); this.pular(); }; // o toque não vira passe depois do replay
    document.addEventListener('keydown', this.tecla, true); document.addEventListener('pointerdown', this.toque, true);
    this.pads = this.botoes(); ativo = this;
  }
  botoes() { const s = new Set(); try { for (const g of (navigator.getGamepads ? navigator.getGamepads() : []) || []) if (g) g.buttons.forEach((b, i) => { if (b.pressed) s.add(g.index + ':' + i); }); } catch (e) { /* sem controle */ } return s; }
  pular() { if (this.saiu || this.t < .35) return; this.saiu = true; this.el.classList.add('sai'); try { if (this.palco) this.palco.click(); } catch (e) { /* o jogo encerra o replay sozinho */ } }
  quadro(co, dt) { // o quadro do lance para este instante do replay
    const r = this.r, F = this.F; this.t += dt;
    const agora = this.botoes(); for (const b of agora) if (!this.pads.has(b)) this.pular(); this.pads = agora;
    if (this.t >= VIN) { this.el.firstChild.classList.remove('on');
      if (this.k < 0) this.cortar(0);
      const pl = r.planos[this.k]; if (pl) { this.p += dt * r.ritmo(this.p); if (this.p >= pl.fim) { if (this.k + 1 < r.planos.length) this.cortar(this.k + 1); else { this.p = pl.fim; this.pular(); } } } }
    const pl = r.planos[Math.max(0, this.k)], i = Math.min(F.length - 1, Math.max(0, Math.floor(this.p))), q = entre(F[i], F[i + 1], Math.min(1, this.p - i));
    this.lento.classList.toggle('on', this.t >= VIN && r.ritmo(this.p) < HZ * .6); void pl;
    return Object.assign({}, co, { P: new Map((this.k >= 0 ? q.P.filter(a => a.id === this.tri.autor || Math.hypot(a.x - 52.5 - this.tri[pl.tipo][0], a.y - 34 - this.tri[pl.tipo][2]) > 3.4) : q.P).map(a => [a.id, a])), // quem passa colado na câmera não aparece
      bola: q.bola, posse: q.posse || co.posse, evento: { tipo: 'REPLAY' } });
  }
  cortar(k) { this.k = k; const pl = this.r.planos[k]; this.p = pl.ini; this.corte = true; this.cam.textContent = NOMES[pl.tipo] || ''; const f = this.flash; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  camera(L, B, x, z, dt) { // as três câmeras da TV: tripé parado, o olho vai atrás da bola e o zoom guarda bola e chutador no quadro
    const pl = this.r.planos[Math.max(0, this.k)], s = this.r.lado, P = L.cam.position, f = L.foco, bz = B.z || 0, asp = L.cam.aspect || 1.7, de = this.tri[pl.tipo], antes = this.p < this.r.chute, a = this.ultimoP && this.ultimoP.get(this.tri.autor), ax = a ? a.x - 52.5 : this.tri.chute[0], az = a ? a.y - 34 : this.tri.chute[1], gx = s * 52.5;
    const bola = [x, .3 + bz, z], ele = [ax, 1, az], k = pl.tipo === 'artilheiro' ? .35 : pl.tipo === 'lado' ? .22 : 0, para = [x + (gx - x) * k, .75 + bz * .55, z * (1 - k)], pontos = antes ? [bola, ele] : [bola, pl.tipo === 'gol' ? bola : [gx, 1.2, 0]];
    let fov = zoom(de, para, pontos, asp, asp < 1 ? 34 : pl.tipo === 'artilheiro' ? 34 : 24, asp < 1 ? 74 : 50);
    if (this.corte) { this.corte = false; this.fov = fov; P.set(...de); f.set(...para); } else { const q = 1 - Math.exp(-dt * 8), q2 = 1 - Math.exp(-dt * 3.5); P.set(...de); f.x += (para[0] - f.x) * q; f.y += (para[1] - f.y) * q; f.z += (para[2] - f.z) * q; fov = this.fov += (fov - this.fov) * q2; }
    if (Math.abs(L.cam.fov - fov) > .05) { L.cam.fov = fov; L.cam.updateProjectionMatrix(); } L.rep = null; // sem as faixas pretas de cinema: é TV
  }
  fechar() { if (!this.vivo) return; this.vivo = false; if (ativo === this) ativo = null; document.removeEventListener('keydown', this.tecla, true); document.removeEventListener('pointerdown', this.toque, true); this.raiz.classList.remove('rg-on'); const el = this.el; el.classList.add('sai'); setTimeout(() => el.remove(), 320); }
}

const desenhar0 = L3.desenhar, cinema0 = L3.cinema;
L3.desenhar = function (co, dt) {
  const rep = co && co.evento && co.evento.tipo === 'REPLAY';
  if (!rep) {
    if (this.rg) { this.rg.fechar(); this.rg = null; }
    if (co && co.replay && co.replay.length > 40 && co.replay !== this.rgVisto && Array.isArray(co.replay) && co.replay[0] && co.replay[0].bola) { this.rgVisto = co.replay; try { this.rgCap = captura(co, this); } catch (e) { this.rgCap = null; } } // o gol acabou de sair
    return desenhar0.call(this, co, dt);
  }
  if (!this.rg && this.rgCap) { const c = this.rgCap; this.rgCap = null; try { this.rg = new Diretor(this, c); } catch (e) { this.rg = null; } }
  if (this.rg && this.rg.vivo) { const q = this.rg.quadro(co, dt || 0); this.rg.ultimoP = q.P; return desenhar0.call(this, q, dt); }
  return desenhar0.call(this, co, dt);
};
L3.cinema = function (B, x, z, dt) { if (this.rg && this.rg.vivo) return this.rg.camera(this, B, x, z, dt || 0); return cinema0.call(this, B, x, z, dt); };
const fechar0 = L3.fechar;
L3.fechar = function () { if (this.rg) { this.rg.fechar(); this.rg = null; } return fechar0.apply(this, arguments); };
})(typeof window !== 'undefined' ? window : globalThis);
