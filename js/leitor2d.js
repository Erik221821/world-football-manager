/* LEITOR 2D: desenha o campo visto de cima. Só lê a coreografia; não altera a partida. */
(function (raiz) {
'use strict';
const V = raiz.WFM.Visual, MARGEM = 9, GRAMA = 3.2; // GRAMA: faixa verde em volta das linhas; o resto da margem é arquibancada
class Leitor2D {
  constructor(caixa, cfg, op) {
    this.op = op || {}; this.cfg = cfg; this.kit = V.uniformes(cfg, this.op.daltonico);
    this.fundo = document.createElement('canvas'); this.fundo.className = 'tela-campo'; caixa.appendChild(this.fundo); // campo parado em camada própria: só os jogadores são redesenhados
    this.tc = document.createElement('canvas'); this.tc.className = 'tela-campo'; caixa.appendChild(this.tc); this.tg = this.tc.getContext('2d'); this.tt = 0; // torcida animada, redesenhada cerca de 14 vezes por segundo
    this.c = document.createElement('canvas'); this.c.className = 'tela-campo'; caixa.appendChild(this.c); this.g = this.c.getContext('2d'); this.t = 0;
    this.obs = new ResizeObserver(() => this.medir()); this.obs.observe(caixa); this.caixa = caixa; this.medir();
  }
  medir() {
    const r = this.caixa.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (!r.width || !r.height) return;
    this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d);
    this.e = Math.min(this.c.width / (105 + MARGEM * 2), this.c.height / (68 + MARGEM * 2));
    this.ox = (this.c.width - (105 + MARGEM * 2) * this.e) / 2; this.oy = (this.c.height - (68 + MARGEM * 2) * this.e) / 2;
    const f = this.fundo; f.width = this.c.width; f.height = this.c.height; const g = f.getContext('2d'), e = this.e;
    const ini = MARGEM - GRAMA, x0 = this.ox + ini * e, y0 = this.oy + ini * e, x1 = x0 + (105 + 2 * GRAMA) * e, y1 = y0 + (68 + 2 * GRAMA) * e;
    g.fillStyle = '#14202c'; g.fillRect(0, 0, f.width, f.height); g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; // degraus da arquibancada
    const p = this.pt = Math.max(7, e * 1.5); for (let k = p; k < Math.max(x0, y0) + p; k += p) g.strokeRect(x0 - k, y0 - k, x1 - x0 + 2 * k, y1 - y0 + 2 * k);
    g.save(); g.translate(x0, y0); V.campo(g, e, GRAMA, this.cfg.clima); g.restore();
    this.sentar(x0, y0, x1, y1, f.width, f.height);
    // placas de publicidade fictícias em volta do campo
    const h = e * 1.5; g.fillStyle = '#0a1520'; g.fillRect(x0 - h, y0 - h, x1 - x0 + 2 * h, h); g.fillRect(x0 - h, y1, x1 - x0 + 2 * h, h); g.fillRect(x0 - h, y0, h, y1 - y0); g.fillRect(x1, y0, h, y1 - y0);
    g.font = `700 ${1.15 * e}px Arial, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
    V.placas(this.cfg).slice(0, 5).forEach((t, i) => { g.fillStyle = i % 2 ? '#f2b705' : '#eaf2f0'; const x = x0 + (x1 - x0) * (i + .5) / 5; g.fillText(t, x, y0 - h / 2); g.fillText(t, x, y1 + h / 2); });
    g.save(); g.translate(this.ox, this.oy);
    // gols com rede
    for (const x of [-2, 105]) { const px = (x + MARGEM) * e, py = (30.34 + MARGEM) * e; g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(px, py, 2 * e, 7.32 * e); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; for (let i = 0; i <= 7.32; i += .61) { g.beginPath(); g.moveTo(px, py + i * e); g.lineTo(px + 2 * e, py + i * e); g.stroke(); } g.strokeStyle = '#fff'; g.lineWidth = e * .22; g.strokeRect(px, py, 2 * e, 7.32 * e); }
    g.restore();
    if (this.cfg.clima === 'noite') { const h = g.createRadialGradient(f.width / 2, f.height / 2, f.height * .3, f.width / 2, f.height / 2, f.width * .62); h.addColorStop(0, 'rgba(5,12,30,0)'); h.addColorStop(1, 'rgba(5,12,30,.5)'); g.fillStyle = h; g.fillRect(0, 0, f.width, f.height); }
  }
  sentar(x0, y0, x1, y1, w, h) { // um torcedor por lugar ocupado, agrupado por cor para desenhar rápido
    const p = this.pt, K = this.kit, pub = this.cfg.publico === undefined ? .7 : this.cfg.publico, grupos = {}, cx = w / 2, cy = h / 2, b = this.e * 1.7; this.maxF = 0;
    for (let y = p * .5, n = 0; y < h + p; y += p) for (let x = p * .5; x < w + p; x += p * .86, n++) {
      if (x > x0 - b - p * .3 && x < x1 + b + p * .3 && y > y0 - b - p * .1 && y < y1 + b + p * .95) continue; const q = n * 7919 % 1009; if (q / 1009 > Math.max(.12, pub)) continue;
      const cota = this.cfg.visita === undefined ? 1 : this.cfg.visita, visita = x > x1 && Math.abs(y - cy) < h * (.05 + .25 * cota), org = x < x0 && Math.abs(y - cy) < h * .3, U = visita ? K.FORA : K.CASA, k = q % 10, cor = k < (org || visita ? 7 : 4) ? U.camisa : k < (org || visita ? 9 : 6) ? U.detalhe : ['#d9d4c7', '#5b6875', '#9aa5b0', '#7d4b4b'][q % 4];
      (grupos[cor] = grupos[cor] || []).push({ x: x + (q % 5 - 2) * p * .05, y: y + (q % 3) * p * .07, f: q % 63 / 10, l: visita ? 'FORA' : 'CASA', a: (Math.atan2(y - cy, x - cx) / Math.PI + 1) / 2, o: org || visita ? 1 : .55, s: q % 3 });
    }
    this.grupos = Object.entries(grupos); this.todos = this.grupos.flatMap(x => x[1]); this.tc.width = w; this.tc.height = h;
    this.faixas = []; const n = 5; for (let i = 0; i < n; i++) { const y = cy + (i - (n - 1) / 2) * h * .11; if (x0 - b > p * 1.6) this.faixas.push({ x: (x0 - b) * .5, y, l: 'CASA', f: i }); if (w - x1 - b > p * 1.6) this.faixas.push({ x: w - (w - x1 - b) * .5, y: cy + (i - (n - 1) / 2) * h * .11, l: 'FORA', f: i + 9 }); }
  }
  pintarTorcida(co) {
    const g = this.tg, p = this.pt, t = this.t, T = co.torcida || { CASA: .3, FORA: .3 }, onda = (t % 26) / 9, gol = co.evento.tipo === 'GOL'; if (!this.grupos) return; g.clearRect(0, 0, this.tc.width, this.tc.height);
    for (const q of this.todos) { // pulo de cada um: empolgação do próprio time mais a "ola" que dá a volta no estádio
      const v = T[q.l], d = onda < 1 && v < .6 ? Math.max(0, 1 - Math.abs(((onda - q.a + 1.5) % 1) - .5) * 14) : 0; q.j = Math.max(Math.abs(Math.sin(t * (3.4 + v * 5) + q.f)) * (v < .35 ? .12 * q.o : v * .62 * q.o), d * .55); q.b = v > .62 || d > .5;
    }
    for (const [cor, v] of this.grupos) { g.fillStyle = cor; for (const q of v) g.fillRect(q.x - p * .3, q.y - p * (.12 + q.j), p * .6, p * .52); }
    for (let s = 0; s < 3; s++) { g.fillStyle = ['#e2b48c', '#a9704a', '#6b452c'][s]; for (const q of this.todos) if (q.s === s) { const y = q.y - p * (.3 + q.j); g.fillRect(q.x - p * .17, y - p * .17, p * .34, p * .34); if (q.b) { g.fillRect(q.x - p * .4, y - p * .34, p * .13, p * .42); g.fillRect(q.x + p * .27, y - p * .34, p * .13, p * .42); } } }
    for (const b of this.faixas) { // bandeiras balançando atrás dos gols
      const v = T[b.l], U = this.kit[b.l], a = Math.sin(t * (2 + v * 3) + b.f) * (.25 + v * .5), L = p * 2.3, A = p * 1.35; g.save(); g.translate(b.x, b.y + p); g.rotate(a); g.strokeStyle = '#d8d2c0'; g.lineWidth = Math.max(1, p * .1); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -p * 2.6); g.stroke();
      for (let k = 0; k < 2; k++) { g.fillStyle = k ? U.detalhe : U.camisa; g.beginPath(); const y = -p * 2.6 + k * A / 2; for (let i = 0; i <= 6; i++) g.lineTo(i / 6 * L, y + Math.sin(t * 7 + i * .9 + b.f) * p * .13 * i / 3); for (let i = 6; i >= 0; i--) g.lineTo(i / 6 * L, y + A / 2 + Math.sin(t * 7 + i * .9 + b.f) * p * .13 * i / 3); g.fill(); } g.restore();
    }
    if (gol || co.evento.tipo === 'PENALTI') { g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const q = this.todos[Math.floor(Math.random() * this.todos.length)]; if (q) { g.globalAlpha = .9; g.beginPath(); g.arc(q.x, q.y - p * .4, p * .42, 0, 7); g.fill(); } } g.globalAlpha = 1; } // flashes
    if (gol) { const U = this.kit[co.evento.time]; for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? U.camisa : i % 2 ? U.detalhe : '#ffffff'; const x = (i * 97.3 + Math.sin(t * 2 + i) * 14) % this.tc.width, y = (i * 53.7 + t * 130 * (1 + i % 3 * .3)) % this.tc.height; g.fillRect(x, y, p * .3, p * .18); } } // papel picado
  }
  jogador(a, co) {
    const g = this.g, e = this.e * 2.1, k = this.kit[a.lado], gol = a.slot[0] === 'GOL', cam = gol ? k.gol : k.camisa, det = gol ? '#10202f' : k.detalhe;
    const px = this.ox + (a.x + MARGEM) * this.e, py = this.oy + (a.y + MARGEM) * this.e, correndo = Math.min(1, a.vel / 6), b = Math.sin(a.passo) * .42 * correndo;
    const pulo = a.acao === 'comemora' ? Math.abs(Math.sin(a.ta * 8)) * .8 : a.acao === 'cabeceia' ? Math.max(0, Math.sin(Math.min(1, a.ta * 3) * Math.PI)) * .9 : 0;
    g.save(); g.translate(px, py);
    g.fillStyle = 'rgba(0,20,10,.33)'; g.beginPath(); g.ellipse(e * .25, e * (.3 + pulo * .4), e * .85, e * .6, 0, 0, 7); g.fill();
    if (this.kit.marca && a.lado === 'FORA') { g.strokeStyle = '#000'; g.lineWidth = e * .16; g.strokeRect(-e * 1.1, -e * 1.1, e * 2.2, e * 2.2); }
    if (a.marca === 3) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = e * .16; g.beginPath(); g.arc(0, 0, e * 1.5, 0, 7); g.stroke(); } else if (a.marca) { g.strokeStyle = g.fillStyle = [0, '#f2b705', '#35c7ff', '#fff', '#ff7ac8', '#7dff6b', '#ff8a3c', '#b58bff', '#58f0e0'][a.marca] || '#f2b705'; g.lineWidth = e * .3; g.beginPath(); g.arc(0, 0, e * 1.35, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-e * .6, -e * 2.7); g.lineTo(e * .6, -e * 2.7); g.lineTo(0, -e * 1.8); g.fill(); }
    else if (co.dono === a.id) { g.strokeStyle = '#ffd34d'; g.lineWidth = e * .17; g.beginPath(); g.arc(0, 0, e * 1.28, 0, 7); g.stroke(); }
    g.scale(1 + pulo * .18, 1 + pulo * .18);
    if (a.acao === 'mergulha' || a.acao === 'caido' || a.acao === 'carrinho') { // deitado
      const p = Math.min(1, a.ta * 4); if (a.acao === 'mergulha' && a.salto) g.translate(0, (a.salto.y - a.salto.s * 1.5 * e / this.e - a.y) * this.e * p); g.rotate(a.acao === 'mergulha' ? (a.lado_m > 0 ? Math.PI / 2 : -Math.PI / 2) : a.dir); g.lineCap = 'round';
      g.strokeStyle = V.PELE[a.j.pele || 0]; g.lineWidth = e * .3; g.beginPath(); g.moveTo(-e * .3, -e * .25); g.lineTo(e * (.5 + 1.1 * p), -e * .22); g.moveTo(-e * .3, e * .25); g.lineTo(e * (.5 + 1.1 * p), e * .22); g.moveTo(-e * .5, -e * .2); g.lineTo(-e * 1.5 * p, -e * .3); g.moveTo(-e * .5, e * .2); g.lineTo(-e * 1.4 * p, e * .3); g.stroke();
      g.fillStyle = cam; g.beginPath(); g.ellipse(0, 0, e * .85, e * .5, 0, 0, 7); g.fill(); this.cabeca(a, e, .75); g.restore(); return;
    }
    g.rotate(a.dir); g.lineCap = g.lineJoin = 'round';
    const chute = a.acao === 'chuta' ? Math.max(0, 1 - a.ta * 5) : 0, pele = V.PELE[a.j.pele || 0], br = a.acao === 'comemora' ? 1 : 0, p1 = e * (b * 1.5 + chute * 1.2), p2 = -e * b * 1.5; // de baixo para cima: pernas, braços, tronco, cabeça
    for (const [x, y] of [[p1, -e * .27], [p2, e * .27]]) { g.strokeStyle = pele; g.lineWidth = e * .25; g.beginPath(); g.moveTo(0, y); g.lineTo(x * .8, y); g.stroke(); g.strokeStyle = cam; g.lineWidth = e * .24; g.beginPath(); g.moveTo(x * .62, y); g.lineTo(x, y); g.stroke(); g.fillStyle = '#14171c'; g.beginPath(); g.ellipse(x + e * .15, y, e * .26, e * .14, 0, 0, 7); g.fill(); g.strokeStyle = det; g.lineWidth = e * .4; g.beginPath(); g.moveTo(-e * .08, y); g.lineTo(x * .38, y); g.stroke(); }
    for (const l of [-1, 1]) { const ax = e * (l * b * 1.15 + br * .55 + .12), ay = l * e * (1.06 + br * .22); g.strokeStyle = pele; g.lineWidth = e * .2; g.beginPath(); g.moveTo(0, l * e * .72); g.quadraticCurveTo(ax * .3, ay, ax, ay * .95); g.stroke(); g.fillStyle = gol ? '#f4f6f8' : pele; g.beginPath(); g.arc(ax, ay * .95, e * (gol ? .19 : .13), 0, 7); g.fill(); g.strokeStyle = cam; g.lineWidth = e * .36; g.beginPath(); g.moveTo(0, l * e * .6); g.lineTo(ax * .28, l * e * .88); g.stroke(); }
    const corpo = () => { g.beginPath(); g.moveTo(e * .3, -e * .5); g.quadraticCurveTo(e * .4, 0, e * .3, e * .5); g.quadraticCurveTo(e * .16, e * .92, -e * .2, e * .74); g.quadraticCurveTo(-e * .44, e * .4, -e * .42, 0); g.quadraticCurveTo(-e * .44, -e * .4, -e * .2, -e * .74); g.quadraticCurveTo(e * .16, -e * .92, e * .3, -e * .5); g.closePath(); }, pad = gol || this.kit[a.lado].camisa !== this.cfg[a.lado.toLowerCase()].time.cor ? '' : V.padrao(this.cfg[a.lado.toLowerCase()].time);
    corpo(); g.fillStyle = cam; g.fill(); if (pad) { g.save(); g.clip(); g.fillStyle = det; for (let i = -3; i < 4; i += 2) if (pad === 'v') g.fillRect(-e, i * e * .2 - e * .1, e * 2, e * .2); else g.fillRect(i * e * .16 - e * .08, -e, e * .16, e * 2); g.restore(); } else { g.strokeStyle = det; g.lineWidth = e * .09; for (const l of [-1, 1]) { g.beginPath(); g.moveTo(e * .16, l * e * .72); g.lineTo(-e * .26, l * e * .64); g.stroke(); } }
    corpo(); g.fillStyle = 'rgba(0,0,0,.16)'; g.save(); g.clip(); g.fillRect(-e, -e, e * .78, e * 2); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(e * .1, -e, e, e * 2); g.restore(); corpo(); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = e * .07; g.stroke();
    this.cabeca(a, e, .1); g.restore();
    g.font = `700 ${Math.max(9, e * .95)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,25,12,.8)'; g.fillStyle = '#fff';
    const s = co.dono === a.id || a.acao === 'comemora' && co.evento.autor === a.id ? a.j.nome.split(' ').pop() : String(a.j.num); g.strokeText(s, px, py + e * 1.2); g.fillText(s, px, py + e * 1.2);
  }
  cabeca(a, e, f) { // rosto virado para a frente, orelhas e cabelo com brilho
    const g = this.g, pele = V.PELE[a.j.pele || 0], cab = V.CABELO[a.j.cabelo || 0], h = [...String(a.id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7) % 7, r = e * .37, x = e * f; g.fillStyle = pele; g.beginPath(); g.arc(x, -r * .95, r * .22, 0, 7); g.arc(x, r * .95, r * .22, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + r * .12, 0, r * 1.08, r * .94, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + r * 1.18, 0, r * .17, 0, 7); g.fill();
    if (h !== 6) { g.fillStyle = cab; g.beginPath(); if (h === 3) g.arc(x - r * .12, 0, r * 1.16, 0, 7); else { g.arc(x - r * .06, 0, r * 1.04, Math.PI * .36, Math.PI * 1.64); g.quadraticCurveTo(x + r * (h === 2 ? .95 : .5), 0, x + r * .36, r * .93); } g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.ellipse(x - r * .3, -r * .3, r * .4, r * .24, .6, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = e * .05; g.beginPath(); g.arc(x, 0, r * 1.04, 0, 7); g.stroke();
  }
  desenhar(co, dt) {
    const g = this.g, e = this.e; if (!e) return; this.t += dt; g.clearRect(0, 0, this.c.width, this.c.height); if (this.t - this.tt > .07) { this.tt = this.t; this.pintarTorcida(co); }
    const v = [...co.P.values()].sort((a, b) => a.y - b.y); for (const a of v) this.jogador(a, co);
    const B = co.bola, x = this.ox + (B.x + MARGEM) * e, y = this.oy + (B.y + MARGEM) * e, r = e * (.34 + B.z * .035);
    g.fillStyle = 'rgba(0,15,8,.4)'; g.beginPath(); g.ellipse(x + B.z * e * .35, y + e * .2 + B.z * e * .3, e * .34, e * .23, 0, 0, 7); g.fill();
    const by = y - B.z * e * .45; g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = e * .09; g.beginPath(); g.arc(x, by, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#222'; const s = (B.x + B.y) * 1.1; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + Math.cos(s + i * 2.1) * r * .55, by + Math.sin(s + i * 2.1) * r * .55, r * .2, 0, 7); g.fill(); }
    if (co.mira) { const m = co.mira, W = this.c.width, L = Math.min(W * .5, 420), H = L / 3, s = m.x > 52 ? 1 : -1, x0 = W / 2, y0 = H * 1.7, k = L / 7.32; g.fillStyle = 'rgba(8,18,27,.82)'; g.fillRect(x0 - L * .62, y0 - H * 1.3, L * 1.24, H * 1.5); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0 - L / 2, y0); g.lineTo(x0 - L / 2, y0 - H); g.lineTo(x0 + L / 2, y0 - H); g.lineTo(x0 + L / 2, y0); g.stroke(); g.strokeStyle = '#f2b705'; g.beginPath(); g.arc(x0 + (m.y - 34) * s * k, y0 - m.z * k, 12, 0, 7); g.stroke(); } // mira do pênalti, de frente para o gol
    if (this.cfg.clima === 'neve') { g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 110; i++) { const a = (i * 137.5 + Math.sin(this.t + i) * 22 + this.t * 18) % this.c.width, b = (i * 89.3 + this.t * (46 + i % 5 * 9)) % this.c.height; g.beginPath(); g.arc(a, b, e * (.16 + i % 3 * .06), 0, 7); g.fill(); } }
    if (this.cfg.clima === 'chuva') { g.strokeStyle = 'rgba(200,220,240,.22)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 90; i++) { const a = (i * 137.5 + this.t * 260) % this.c.width, b = (i * 89.3 + this.t * 900) % this.c.height; g.moveTo(a, b); g.lineTo(a - 3, b + 14); } g.stroke(); }
  }
  projetar(x, y) { return [(this.ox + (x + MARGEM) * this.e) / this.c.width, (this.oy + (y + MARGEM) * this.e) / this.c.height]; } // ponto do campo em fração da tela
  chao(fx, fy) { return { x: (fx * this.c.width - this.ox) / this.e - MARGEM, y: (fy * this.c.height - this.oy) / this.e - MARGEM }; }
  fechar() { this.obs.disconnect(); this.c.remove(); this.tc.remove(); this.fundo.remove(); }
}
raiz.WFM.Leitor2D = Leitor2D;
})(window);
