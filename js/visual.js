/* Peças visuais comuns ao 2D e ao 3D: cores dos uniformes, gramado e escudos. */
(function (raiz) {
'use strict';
const PELE = ['#f1c9a5', '#dba77d', '#b87b4f', '#8a5635', '#5c3823'], CABELO = ['#1d1611', '#3b2416', '#7a5230', '#c79a4b', '#e6dcc4', '#a63d1c', '#9aa0a6', '#2f6fd0', '#2f9a52', '#d64f93'];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const claro = h => { const c = rgb(h); return c[0] * .3 + c[1] * .59 + c[2] * .11 > 150; };
const contraste = h => claro(h) ? '#10202f' : '#ffffff';
function uniformes(cfg, daltonico) {
  const a = cfg.casa.time, b = cfg.fora.time;
  if (daltonico) return { CASA: { camisa: '#0072b2', detalhe: '#ffffff', gol: '#f0e442' }, FORA: { camisa: '#e69f00', detalhe: '#000000', gol: '#cc79a7' }, marca: true };
  const U = raiz.WFM.Uniforme, meus = U && U.escolher(cfg); if (meus) return meus; // uniformes desenhados pela pessoa (js/uniforme.js)
  let c = b.cor, d = b.cor2;
  if (dist(a.cor, c) < 130) [c, d] = [b.cor2, b.cor];
  if (dist(a.cor, c) < 130) [c, d] = [claro(a.cor) ? '#22262e' : '#f2f2f2', b.cor];
  return { CASA: { camisa: a.cor, detalhe: a.cor2, gol: '#b8f04a' }, FORA: { camisa: c, detalhe: d, gol: '#ff8ad1' }, marca: false };
}
// desenha o gramado: e = pixels por metro, m = margem em metros
function campo(g, e, m, clima) {
  const chuva = clima === true || clima === 'chuva', neve = clima === 'neve';
  const W = (105 + 2 * m) * e, H = (68 + 2 * m) * e, X = v => (v + m) * e;
  if (clima === 'terra') { // campo de várzea: terra batida, tufos de grama e cal gasta
    g.fillStyle = '#a8794a'; g.fillRect(0, 0, W, H); const rnd = i => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    for (let i = 0; i < 1400; i++) { const x = rnd(i) * W, y = rnd(i + 7e3) * H, borda = Math.min(x, W - x, y, H - y) / Math.min(W, H); g.fillStyle = borda < .12 && i % 3 ? 'rgba(78,120,52,.55)' : i % 4 ? 'rgba(80,50,25,.16)' : 'rgba(240,215,170,.18)'; g.beginPath(); g.ellipse(x, y, e * (.4 + rnd(i + 3) * 2.2), e * (.3 + rnd(i + 5) * 1.3), rnd(i + 9) * 3, 0, 7); g.fill(); }
    for (const [cx, cy] of [[X(5), X(34)], [X(100), X(34)], [X(52.5), X(34)]]) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, e * 9); gr.addColorStop(0, 'rgba(70,42,20,.35)'); gr.addColorStop(1, 'rgba(70,42,20,0)'); g.fillStyle = gr; g.fillRect(cx - e * 9, cy - e * 9, e * 18, e * 18); }
    g.strokeStyle = 'rgba(250,246,232,.72)'; g.fillStyle = 'rgba(250,246,232,.7)'; g.lineWidth = Math.max(1, e * .2);
  } else {
  g.fillStyle = neve ? '#8fae9e' : chuva ? '#23663f' : clima === 'calor' ? '#5c9440' : clima === 'noite' ? '#3a9447' : '#3f9a45'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? 'rgba(225,255,150,.12)' : 'rgba(0,50,10,.13)'; g.fillRect(X(i * 7.5), 0, 7.5 * e, H); }
  for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,30,0,.06)'; g.fillRect((i * 7919 % 1000) / 1000 * W, (i * 6577 % 997) / 997 * H, e * .9, e * .25); }
  if (chuva) for (let i = 0; i < 34; i++) { const rnd = k => Math.abs(Math.sin((i + k) * 12.9898) * 43758.5453) % 1, x = X(4 + rnd(1) * 97), y = X(3 + rnd(2) * 62), rx = e * (1.2 + rnd(3) * 3.4), ry = e * (.6 + rnd(4) * 1.6), gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, 'rgba(12,34,40,.34)'); gr.addColorStop(.7, 'rgba(12,34,40,.2)'); gr.addColorStop(1, 'rgba(12,34,40,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, rnd(5) * 3, 0, 7); g.fill(); } // poças, mais na grande área e no meio, onde o campo pisa mais
  if (neve) for (let i = 0; i < 3400; i++) { const a = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, b = Math.abs(Math.sin(i * 78.233) * 12345.7) % 1, c = Math.abs(Math.sin(i * 39.425) * 24634.6) % 1, x = a * W, y = b * H; if (i < 90) { const r = e * (4 + c * 7), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } else { g.fillStyle = `rgba(255,255,255,${.12 + c * .22})`; g.beginPath(); g.ellipse(x, y, e * (.08 + c * .32), e * (.06 + a * .18), i, 0, 7); g.fill(); } } // camada fofa e desigual, com floquinhos: nada de discos
  g.strokeStyle = neve ? '#c8321e' : 'rgba(255,255,255,.95)'; g.fillStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1, e * .14); }
  const R = (x, y, w, h) => g.strokeRect(X(x), X(y), w * e, h * e), C = (x, y, r, a, b) => { g.beginPath(); g.arc(X(x), X(y), r * e, a, b); g.stroke(); }, P = (x, y) => { g.beginPath(); g.arc(X(x), X(y), e * .24, 0, 7); g.fill(); };
  R(0, 0, 105, 68); g.beginPath(); g.moveTo(X(52.5), X(0)); g.lineTo(X(52.5), X(68)); g.stroke(); C(52.5, 34, 9.15, 0, 7); P(52.5, 34);
  R(0, 13.84, 16.5, 40.32); R(88.5, 13.84, 16.5, 40.32); R(0, 24.84, 5.5, 18.32); R(99.5, 24.84, 5.5, 18.32); P(11, 34); P(94, 34);
  const a = Math.acos(5.5 / 9.15); C(11, 34, 9.15, -a, a); C(94, 34, 9.15, Math.PI - a, Math.PI + a);
  const q = Math.PI / 2; C(0, 0, 1, 0, q); C(105, 0, 1, q, 2 * q); C(105, 68, 1, 2 * q, 3 * q); C(0, 68, 1, 3 * q, 4 * q);
}
// camisas listradas conhecidas: v = listras em pé, h = deitadas
const LISTRAS = { v: ['Atlético-MG', 'Grêmio', 'Botafogo', 'Bahia', 'Barcelona', 'Atlético de Madrid', 'Juventus', 'Inter de Milão', 'Milan', 'Newcastle', 'Sunderland', 'Athletic Bilbao', 'Real Betis', 'Real Sociedad', 'Porto', 'Estudiantes', 'Racing', 'Argentina', 'Paraguai', 'Crystal Palace', 'Operário', 'Figueirense', 'Ceará', 'Paysandu'], h: ['Flamengo', 'Vitória', 'Sport', 'Santa Cruz', 'Sporting', 'Celtic', 'Campinense', 'Remo'] };
const padrao = t => t.criado ? '' : LISTRAS.v.includes(t.nome) ? 'v' : LISTRAS.h.includes(t.nome) ? 'h' : '';
const placas = cfg => { const a = cfg.casa.time.patro || {}, b = cfg.fora.time.patro || {}; return [...new Set([a.estadio, a.camisa, 'World Football Manager', b.camisa, cfg.casa.time.nome, 'Café da Várzea', 'Chuteiras Raio', 'Rádio Arquibancada'].filter(Boolean).map(x => x.toUpperCase()))]; };
const cor = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#888888';
const IMAGENS = {}; // escudos que a própria pessoa colocou, por clube (ver escudos.js)
const FORMAS = ['M4 4h36v23c0 11-8 17-18 21C12 44 4 38 4 27z', 'M22 2C28 6 34 7 41 6c2 16-1 33-19 42C4 39 1 22 3 6c7 1 13 0 19-4z', 'M22 3a22 22 0 1 1 0 44 22 22 0 0 1 0-44z', 'M4 8 22 2l18 6v20c0 9-8 15-18 20C12 43 4 37 4 28z', 'M6 3h32l3 8-2 20-17 17L5 31 3 11z'];
function escudo(t, tam, pos) { // pos = 'x="" y=""' para usar dentro de outro desenho
  if (t.esc && raiz.WFM.Uniforme) return raiz.WFM.Uniforme.escudo(t, tam, pos);
  const img = !t.criado && IMAGENS[t.id]; if (img) return pos ? `<image href="${img}" ${pos} width="${tam}" height="${tam}"/>` : `<img class="escudo meu-escudo" src="${img}" width="${tam}" height="${Math.round(tam * 1.14)}" alt="">`;
  const a = cor(t.cor), b = cor(t.cor2), s = String(t.sigla || '').replace(/[^\p{L}\d]/gu, '').slice(0, 3), n = [...String(t.id)].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7), f = FORMAS[n % 5], p = padrao(t), id = 'cp-' + t.id, ty = [22, 25, 27, 23, 22][n % 5];
  const listras = p === 'v' ? [6, 15, 24, 33].map(x => `<path d="M${x} 0h4.800v50h-4.800z" fill="${b}"/>`).join('') : p === 'h' ? [8, 19, 30, 41].map(y => `<path d="M0 ${y}h44v5.500H0z" fill="${b}"/>`).join('') : [`<path d="M0 34 44 8v11L0 45z" fill="${b}"/>`, `<path d="M16 0h12v50H16z" fill="${b}"/>`, `<path d="M0 0h44v13H0z" fill="${b}"/><path d="M0 38h44v12H0z" fill="${b}" opacity=".85"/>`, `<path d="M22 0h22v50H22z" fill="${b}"/>`, `<path d="M0 0h22v25H0zM22 25h22v25H22z" fill="${b}"/>`, `<path d="m22 8 18 19-18 19L4 27z" fill="${b}"/>`][Math.abs((n >> 5) % 6)];
  return `<svg class="escudo" ${pos || ''} width="${tam}" height="${tam * 1.14}" viewBox="0 0 44 50" aria-hidden="true"><defs><clipPath id="${id}"><path d="${f}"/></clipPath></defs><g clip-path="url(#${id})"><path d="M0 0h44v50H0z" fill="${a}"/>${listras}<path d="M0 0h44L0 50z" fill="#fff" opacity=".1"/></g><path d="${f}" fill="none" stroke="#f3f6f9" stroke-width="2.400"/><path d="${f}" fill="none" stroke="rgba(6,14,22,.55)" stroke-width=".8"/><rect x="6.500" y="${ty - 7}" width="31" height="14" rx="7" fill="#0c1826" stroke="${b === '#0c1826' ? a : b}" stroke-width="1.200"/><text x="22" y="${ty + 3.8}" text-anchor="middle" font-size="10.500" font-weight="800" fill="#fff" font-family="Arial,sans-serif">${s}</text><path d="m22 ${ty + 10} 1.500 3.100 3.400.4-2.500 2.300.7 3.400-3.100-1.700-3.100 1.700.7-3.400-2.500-2.300 3.400-.4z" fill="#f3f6f9" stroke="rgba(6,14,22,.5)" stroke-width=".5"/></svg>`;
}
function pintarEscudo(t, aoPronto) { // escudo como imagem, para pintar nas camisas do 3D
  const i = new Image(), img = !t.esc && !t.criado && IMAGENS[t.id]; i.onload = () => aoPronto(i); i.src = img || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(escudo(t, 96).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
}
raiz.WFM.Visual = { PELE, CABELO, uniformes, campo, escudo, pintarEscudo, IMAGENS, contraste, claro, padrao, placas };
})(window);
