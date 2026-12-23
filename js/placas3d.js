/* PLACAS DE LED com arte: cada anúncio tem cor, símbolo e letra próprios, na proporção certa (antes era um texto só, esticado).
   São 8 painéis de 8 m por volta: estádio, patrocinadores e canal do jogo intercalados com marcas INVENTADAS para o jogo.
   Tudo desenhado na hora em canvas, sem imagem para baixar. As artes completas, em SVG, ficam em C:\ferramentas\arte\placas.
   Apagar este arquivo volta às placas de texto (js/leitor3d.js). */
(function (raiz) {
'use strict';
const WF = raiz.WFM, PI2 = Math.PI * 2;
const bola = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill(); };
const linha = (g, p, c, l) => { g.strokeStyle = c; g.lineWidth = l; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(p)); }, forma = (g, p, c) => { g.fillStyle = c; g.fill(new Path2D(p)); };
/* marcas inventadas: [nome, fundo 1, fundo 2, cor da letra, fonte, símbolo desenhado num quadro de 64 x 64, complemento, cor dele] */
const PRETA = '"Arial Black", Arial, sans-serif', FINA = 'Impact, "Arial Narrow", Arial, sans-serif';
const ARTES = [
  ['CAFÉ DA VÁRZEA', '#2a170c', '#5c3720', '#f6e7c8', PRETA, g => { linha(g, 'M22 8c-4 5 4 8 0 13M34 8c-4 5 4 8 0 13', '#f6e7c8', 3); forma(g, 'M10 26h36v10c0 12-8 20-18 20S10 48 10 36z', '#f6e7c8'); linha(g, 'M46 30c10 0 11 13 0 14', '#f6e7c8', 4); }],
  ['RAIO', '#ffd400', '#ffc400', '#111', FINA, g => { forma(g, 'M36 3L11 36h17l-8 25 30-36H33l10-22z', '#111'); }, 'CHUTEIRAS', '#111'],
  ['ESCANTEIO', '#0b2545', '#13315c', '#fff', PRETA, g => { g.fillStyle = '#fff'; g.fillRect(16, 6, 4, 52); forma(g, 'M20 7l30 10-30 11z', '#2ec4b6'); linha(g, 'M20 38a20 20 0 0 1 22 20', '#2ec4b6', 4); }, 'BANCO', '#2ec4b6'],
  ['TABELINHA', '#4c1d95', '#c026d3', '#fff', PRETA, g => { linha(g, 'M8 42q20-32 42-10M41 31l9 2 1-10', '#fff', 6); linha(g, 'M56 24q-20 34-42 10', '#ffd166', 6); }, 'TELECOM', '#ffd166'],
  ['BICUDA', '#ea580c', '#f97316', '#fff', PRETA, g => { bola(g, 30, 35, 24, '#ffb02e'); linha(g, 'M30 14v42M9 35h42M15 20l30 30M45 20L15 50', '#fff3d6', 2.5); forma(g, 'M31 11c5-9 16-9 20-5-5 7-14 8-20 5z', '#2f8f3f'); }, 'SUCOS', '#fff3d6'],
  ['TRIVELA', '#121212', '#2a2a2a', '#fff', FINA, g => { bola(g, 32, 32, 27, '#4a4a4a'); g.setLineDash([5, 4]); g.lineCap = 'butt'; g.strokeStyle = '#999'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 25, 0, PI2); g.stroke(); g.setLineDash([]); bola(g, 32, 32, 14, '#d0d0d0'); bola(g, 32, 32, 5, '#444'); }, 'PNEUS', '#ff4d4d'],
  ['MURALHA', '#f4f7fb', '#dfe8f6', '#1d4ed8', PRETA, g => { forma(g, 'M32 4l24 8v19c0 17-10 25-24 30C18 56 8 48 8 31V12z', '#1d4ed8'); g.fillStyle = '#fff'; for (const [x, y] of [[17, 20], [34, 20], [25, 30], [17, 40], [34, 40]]) g.fillRect(x, y, 14, 7); }, 'SEGUROS', '#0f172a']
];
const CORES = [['#0b1c2a', '#16364f', '#fff'], ['#7f1022', '#b3182f', '#fff'], ['#f2b705', '#ffcf33', '#1a1405'], ['#f4f7fb', '#d9e2ee', '#0b1c2a'], ['#0a5a45', '#0f7d5f', '#fff']];
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 99991, 7);
function painel(g, W, H, nome, c1, c2, cor, fonte, simbolo, extra, corExtra) { // um anúncio: fundo, símbolo, nome grande e complemento
  const d = g.createLinearGradient(0, 0, W, 0); d.addColorStop(0, c1); d.addColorStop(1, c2); g.fillStyle = d; g.fillRect(0, 0, W, H);
  let x = 26, fim = W - 26; g.textBaseline = 'middle'; g.textAlign = 'left';
  if (extra) { g.font = '800 23px Arial, sans-serif'; const l = Math.min(130, g.measureText(extra).width); g.fillStyle = corExtra; fim -= l; g.fillText(extra, fim, H / 2 + 2, l); fim -= 16; }
  g.font = `900 47px ${fonte}`; const larg = Math.min(g.measureText(nome).width, fim - x - (simbolo ? 74 : 0)); x += Math.max(0, (fim - x - larg - (simbolo ? 74 : 0)) / 2); // tudo no meio do painel
  if (simbolo) { g.save(); g.translate(x, 0); simbolo(g); g.restore(); x += 74; }
  g.fillStyle = cor; g.fillText(nome, x, H / 2 + 3, larg);
}
WF.Placas3D = {
  VOLTA: 64, ARTES, // metros que a textura cobre: 8 painéis de 8 m
  pintar(g, w, h, cfg) {
    const casa = cfg.casa.time, a = casa.patro || {}, b = cfg.fora.time.patro || {}, sem = hash((casa.id || casa.nome) + 'placas'), tv = cfg.tv && cfg.tv.canais && cfg.tv.canais[0], E = tv && WF.Transmissao ? WF.Transmissao.escolher(cfg) : null, W = 512, usados = new Set();
    const con = c => WF.Visual.contraste(c), arte = i => ARTES[(sem + i * 2) % ARTES.length], texto = n => { if (!n || usados.has(n)) return null; usados.add(n); const c = CORES[hash(n) % CORES.length]; return [n.toUpperCase(), c[0], c[1], c[2], PRETA]; };
    const canal = E ? [E.nome.toUpperCase(), E.a || '#0b1c2a', E.a || '#0b1c2a', con(E.a || '#0b1c2a'), PRETA, null, E.vivo && E.vivo.length < 12 ? E.vivo : 'AO VIVO', con(E.a || '#0b1c2a')] : null;
    const clube = [casa.nome.toUpperCase(), casa.cor || '#0c6e4f', casa.cor || '#0c6e4f', con(casa.cor || '#0c6e4f'), PRETA], jogo = ['WORLD FOOTBALL MANAGER', '#0b3d2c', '#0c6e4f', '#f5c518', PRETA];
    const P = [texto(a.estadio) || clube, arte(0), texto(a.camisa) || arte(3), arte(1), canal || jogo, texto(b.camisa) || clube, arte(2), canal ? jogo : arte(3)];
    g.save(); g.scale(w / (W * 8), h / 64); P.forEach((p, i) => { g.save(); g.translate(i * W, 0); g.beginPath(); g.rect(0, 0, W, 64); g.clip(); painel(g, W, 64, ...p); g.restore(); }); g.restore();
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
