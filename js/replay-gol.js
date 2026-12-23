/* REPLAY DO GOL COMO NA TV: depois da comemoração, a vinheta da emissora do campeonato (inventada, ver transmissao.js)
   cruza a tela e o lance volta em três câmeras — lateral baixa, atrás do gol e a que segue o artilheiro — com câmera lenta
   no chute, o letreiro REPLAY, o nome de quem fez e o minuto. Qualquer tecla, botão do controle ou toque na tela pula.
   Usa a gravação que o próprio jogo já faz no gol (arcade.js guarda os últimos quadros em J.replay e arcade-tela.js toca
   o replay com o evento REPLAY): aqui só se escolhe o quadro e a câmera de cada momento. O jogo fica parado enquanto o
   replay passa, como antes; no online cada aparelho vê o seu e o jogo segue quando ele acaba ou alguém pula. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {};
const LENTO = .3, VIN = .85, HZ = 30, NOMES = { lado: 'CÂMERA LATERAL', gol: 'ATRÁS DO GOL', artilheiro: 'CÂMERA DO ARTILHEIRO' };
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
  const planos = [plano('lado', Math.min(N - 1, gol + 10), total * .36), plano('gol', Math.min(N - 1, gol + 6), total * .31), plano('artilheiro', N - 1, total * .33)];
  return { chute, gol, lado, planos, ritmo, dur: VIN + planos.reduce((s, p) => s + p.dur, 0) };
}
const mist = (a, b, f) => a + (b - a) * f;
function entre(q, n, f) { // quadro no meio de dois (câmera lenta sem trancos)
  if (!n || !f) return q; const N = new Map(n.P.map(a => [a.id, a])), B = {}; for (const k of ['x', 'y', 'z']) B[k] = mist(q.bola[k] || 0, n.bola[k] || 0, f);
  return { ...q, bola: B, P: q.P.map(a => { const b = N.get(a.id); if (!b || Math.hypot(b.x - a.x, b.y - a.y) > 3) return a; const g = Math.atan2(Math.sin(b.dir - a.dir), Math.cos(b.dir - a.dir)); return { ...a, x: mist(a.x, b.x, f), y: mist(a.y, b.y, f), vel: mist(a.vel, b.vel, f), passo: mist(a.passo, b.passo, f), dir: a.dir + g * f, ta: a.acao === b.acao && b.ta > a.ta ? mist(a.ta, b.ta, f) : a.ta }; }) };
}

let ativo = null; // o replay que está passando agora (um por vez)
const ReplayGol = { roteiro, entre, LENTO, VIN, get ativo() { return !!ativo; }, // estado: para as fotos de conferência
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
    const F = this.F = cap.quadros; this.L = L; this.cap = cap; this.r = roteiro(F, F.length / 15 - .35); if (!this.r) throw new Error('replay curto');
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
    return Object.assign({}, co, { P: new Map(q.P.map(a => [a.id, a])), bola: q.bola, posse: q.posse || co.posse, evento: { tipo: 'REPLAY' } });
  }
  cortar(k) { this.k = k; const pl = this.r.planos[k]; this.p = pl.ini; this.corte = true; this.cam.textContent = NOMES[pl.tipo] || ''; const f = this.flash; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  camera(L, B, x, z, dt) { // as três câmeras da TV
    const pl = this.r.planos[Math.max(0, this.k)], s = this.r.lado, P = L.cam.position, f = L.foco, bz = B.z || 0, retrato = L.cam.aspect < 1 ? 1.35 : 1; let de, para, fov;
    if (pl.tipo === 'lado') { de = [x * .92 - s * 2.5, 1.9, Math.max(z + 16, 37.5)]; para = [x, .5 + bz * .8, z]; fov = 30; } // baixa, na beira do gramado
    else if (pl.tipo === 'gol') { de = [s * 61.5, 2.3, z * .25]; para = [x, .45 + bz * .85, z]; fov = 30; } // atrás da rede
    else { const a = this.ultimoP && this.ultimoP.get(this.cap.id), ax = a ? a.x - 52.5 : x, az = a ? a.y - 34 : z; de = [ax - s * 5.2, 1.75, az + (az > 0 ? -4.2 : 4.2)]; para = [ax * .7 + x * .3, 1.05, az * .7 + z * .3]; fov = 36; } // colada no artilheiro
    fov *= retrato;
    if (this.corte) { this.corte = false; P.set(...de); f.set(...para); } else { const q = 1 - Math.exp(-dt * 5), q2 = 1 - Math.exp(-dt * 9); P.x += (de[0] - P.x) * q; P.y += (de[1] - P.y) * q; P.z += (de[2] - P.z) * q; f.x += (para[0] - f.x) * q2; f.y += (para[1] - f.y) * q2; f.z += (para[2] - f.z) * q2; }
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
