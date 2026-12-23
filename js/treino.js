/* TREINO: tutorial jogável (dez passos com seta, texto curto e ✔ ao concluir) e treino livre sem placar e sem relógio.
   Usa a mesma partida no controle (arcade.js + arcade-tela.js): aqui só se monta cada cena, se confere o que a pessoa fez
   (contadores J.feitos que o arcade preenche) e se desenha o painel. Entrada pelo menu principal: "🎓 Treinar". */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, M = WF.Motor, U = () => WF.UI;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---------- nomes dos botões em cada jeito de jogar (teclado, controle e celular) ----------
const BT = {
  passe: { dls: ['J', '✕', 'J'], pes: ['S', '✕', '✕'], simples: ['J', '✕', 'Passe'], completo: ['J', '✕', 'Passe'] },
  enfia: { dls: ['I (ou segure J)', '△', '➶'], pes: ['W', '△', '△'], simples: ['J com um colega correndo na frente', '✕ com um colega correndo na frente', 'Passe com um colega correndo na frente'], completo: ['I', '△', 'Enfiar'] },
  chute: { dls: ['K', '▢', 'K'], pes: ['D', '▢', '▢'], simples: ['K', '▢', 'Chute'], completo: ['K', '▢', 'Chute'] },
  drible: { dls: ['U', 'R2', '↯'], pes: ['C', 'R2', ''], simples: ['', 'R2', ''], completo: ['U', 'R2', 'Drible'] },
  pressao: { dls: ['J', '✕', 'J'], pes: ['S', '✕', '✕'], simples: ['', '✕', ''], completo: ['U', '✕', 'Drible'] },
  carrinho: { dls: ['K', '○', 'K'], pes: ['A', '○', '○'], simples: ['K', '○', 'Chute'], completo: ['L', '○', 'Lançar'] },
  cruza: { dls: ['L', '○', 'L'], pes: ['A', '○', '○'], simples: ['J', '○', 'Passe'], completo: ['L', '○', 'Lançar'] }
};
const kb = t => t ? `<kbd>${esc(t)}</kbd>` : '';
function rotulos(c) { // c = { dev: 0 teclado, 1 controle, 2 celular; modo }
  const b = k => { const v = (BT[k][c.modo] || BT[k].dls)[c.dev]; return v ? kb(v) : ''; }, mover = ['as setas', 'o analógico', 'a alavanca'][c.dev];
  return { b, mover, segure: k => b(k) ? `segure ${b(k)}` : '' };
}
// ---------- os passos do tutorial ----------
const PASSOS = [
  { id: 'andar', t: 'Andar com a bola', cena: 'meio', txt: r => `Use ${r.mover} para levar a bola até o círculo amarelo.`, ok: (J, s) => s.alvo && J.ctl.CASA && Math.hypot(J.ctl.CASA.x - s.alvo.x, J.ctl.CASA.y - s.alvo.y) < 3.2 },
  { id: 'passe', t: 'Passe', cena: 'meio', txt: (r, c) => `Aponte para um colega e aperte ${r.b('passe')}${c.dev === 2 ? ' (ou toque nele)' : ''}.`, ok: (J, s) => J.feitos.passe > s.base.passe },
  { id: 'enfia', t: 'Enfiada', cena: 'enfia', txt: r => `O atacante vai correr. Aperte ${r.b('enfia')} para lançar a bola na frente dele.`, ok: (J, s) => J.feitos.enfia > s.base.enfia },
  { id: 'chute', t: 'Chute com força', cena: 'frente', txt: (r, c) => c.modo === 'simples' ? `Perto do gol, aperte ${r.b('chute')}.` : `Mire no gol, ${r.segure('chute')} para encher a barra e solte.${c.dev === 2 ? ' Ou arraste o dedo para o gol.' : ''}`, ok: (J, s, c) => c.modo === 'simples' || c.dev === 2 ? J.feitos.chute > s.base.chute : J.feitos.chuteForte > s.base.chuteForte },
  { id: 'drible', t: 'Drible', cena: 'drible', txt: r => r.b('drible') ? `Vá para cima do marcador e aperte ${r.b('drible')} para passar por ele.` : 'Corra para cima do marcador: o drible sai sozinho.', ok: (J, s) => J.feitos.drible > s.base.drible },
  { id: 'pressao', t: 'Pressão', cena: 'rival', txt: r => r.b('pressao') ? `O rival está com a bola. ${r.segure('pressao')} para correr em cima dele.` : `O rival está com a bola. Chegue perto dele com ${r.mover}.`, ok: (J, s) => J.feitos.pressao > s.base.pressao + .7 || J.feitos.desarme > s.base.desarme },
  { id: 'carrinho', t: 'Carrinho', cena: 'rival', txt: r => `Chegue perto do rival e aperte ${r.b('carrinho')} para dar o carrinho. Cuidado: pode ser falta.`, ok: (J, s) => J.feitos.carrinho > s.base.carrinho },
  { id: 'cruza', t: 'Cruzamento e cabeceio', cena: 'ala', txt: r => `Da ponta, aperte ${r.b('cruza')} para cruzar na área. O colega cabeceia sozinho.`, ok: (J, s) => J.feitos.cabeca > s.base.cabeca || J.feitos.cruza > s.base.cruza && J.relogio - (s.tCruza || (s.tCruza = J.relogio)) > 2.2 },
  { id: 'falta', t: 'Falta', cena: 'falta', txt: r => `Mire com ${r.mover}, ${r.segure('chute') || 'aperte o chute'} e solte quando a barra estiver no verde.`, ok: (J, s) => J.feitos.falta > s.base.falta },
  { id: 'penalti', t: 'Pênalti', cena: 'penalti', txt: r => `Escolha o canto com ${r.mover}, ${r.segure('chute') || 'aperte o chute'} e solte no verde.`, ok: (J, s) => J.feitos.penalti > s.base.penalti }
];
const PARADAS = { falta: 'FALTA', penalti: 'PENALTI', escanteio: 'ESCANTEIO' };

// ---------- montar cada cena (sem tela: dá para testar no Node) ----------
function cena(J, tipo) {
  const st = PARADAS[tipo]; for (const a of J.P.values()) Object.assign(a, { vx: 0, vy: 0, vel: 0, acao: null, queda: 0, sem: 0, corrida: 0, ensaio: null, alvo: null, cd: 0, salto: null, pede: null });
  J.calmo.FORA = !['drible', 'pressao', 'carrinho'].includes(tipo); J.chute = J.passe = J.duvida = null; J.depois = null; J.revisto = false;
  if (st) { const p = { FALTA: [80, 27], PENALTI: [94, 34], ESCANTEIO: [104.7, .3] }[st]; J.parar(st, 'CASA', p[0], p[1], true); return null; }
  const bu = { meio: 40, enfia: 50, frente: 78, drible: 66, rival: 46, ala: 86, livre: 52.5 }[tipo] || 50, bv = tipo === 'ala' ? 8 : 34, casa = J.T.CASA.campo, fora = J.T.FORA.campo, tem = tipo !== 'rival';
  for (const a of casa) { const q = M.posTatica(a.slot, bu, bv, tem); a.x = M.clamp(q[0], 2, 103); a.y = M.clamp(q[1], 2, 66); }
  for (const a of fora) { const q = M.posTatica(a.slot, 105 - bu, 68 - bv, !tem); a.x = M.clamp(105 - q[0], 2, 103); a.y = M.clamp(68 - q[1], 2, 66); }
  const linha = v => v.filter(a => a.slot[0] !== 'GOL'), perto = (v, x, y) => linha(v).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  let dono;
  if (tipo === 'rival') { dono = perto(fora, bu, 34); dono.x = bu; dono.y = 34; const eu = perto(casa, bu - 7, 34); eu.x = bu - 7; eu.y = 36; }
  else if (tipo === 'ala') { dono = linha(casa).filter(a => a.slot[0] !== 'ZAG').sort((a, b) => a.y - b.y)[0]; dono.x = bu; dono.y = bv; linha(casa).filter(a => a !== dono && (a.slot[0] === 'ATA' || a.slot[0] === 'MEI')).sort((a, b) => b.j.attr.cab - a.j.attr.cab).slice(0, 3).forEach((a, i) => { a.x = 95 + i * 1.3; a.y = 30 + i * 4; }); }
  else { dono = linha(casa).filter(a => a.slot[0] === (tipo === 'frente' || tipo === 'drible' ? 'ATA' : 'MEI'))[0] || linha(casa)[0]; dono.x = bu; dono.y = 34;
    if (tipo === 'drible') { const m = perto(fora, bu + 5, 34); m.x = bu + 4.5; m.y = 34.5; }
    if (tipo === 'frente') for (const r of linha(fora)) if (Math.hypot(r.x - bu, r.y - 34) < 7) r.x = Math.max(r.x, bu + 9); // espaço para o chute
    if (tipo === 'enfia') { const at = linha(casa).filter(a => a !== dono && a.slot[0] === 'ATA').sort((a, b) => Math.abs(a.y - 34) - Math.abs(b.y - 34))[0]; if (at) { at.x = bu + 14; at.y = 30; at.corrida = 3; } } }
  Object.assign(J.bola, { x: dono.x + (dono.lado === 'CASA' ? .5 : -.5), y: dono.y, z: 0, vx: 0, vy: 0, vz: 0 }); dono.dir = dono.lado === 'CASA' ? 0 : Math.PI; J.pd = null; J.fase = 'jogo'; J.com = null; J.tomar(dono);
  if (tipo === 'rival') { const eu = perto(casa, dono.x - 7, 36); J.pegar('CASA', eu); dono.dec = 1.2; }
  return dono;
}
const ctxDe = (J, o) => ({ dev: o.toque ? 2 : o.pad && o.pad() ? 1 : 0, modo: J.pesM ? 'pes' : J.dls ? 'dls' : J.simples ? 'simples' : 'completo' });
const base = J => { const b = {}; for (const k of ['passe', 'enfia', 'chute', 'chuteForte', 'drible', 'pressao', 'desarme', 'carrinho', 'cruza', 'cabeca', 'falta', 'penalti']) b[k] = J.feitos[k] || 0; return b; };

const Treino = WF.Treino = { PASSOS, cena, rotulos, base, BT };
if (!raiz.document) { if (typeof module !== 'undefined' && module.exports) module.exports = Treino; return; }

// ---------- tela de escolha ----------
Treino.menu = volta => {
  const ui = U(); volta = volta || ui.inicio; ui.tela(ui.cabecalho('🎓 Treinar') + `<main class="pagina tr-menu"><section class="painel"><p>Aprenda os comandos jogando, sem placar e sem pressa.</p><div class="tr-cartoes"><button class="tr-cartao forte" data-tr="tutorial"><b>📘 Tutorial passo a passo</b><span>${PASSOS.length} passos curtos: andar, passe, enfiada, chute, drible, pressão, carrinho, cruzamento, falta e pênalti</span></button><button class="tr-cartao" data-tr="livre"><b>🏃 Treino livre</b><span>Jogue à vontade, sem placar e sem relógio. Treine faltas, pênaltis e escanteios quando quiser</span></button></div><p class="fraco pq">Os comandos seguem o que está escolhido em Opções (agora: ${esc({ dls: 'três botões J, K e L', pes: 'do PES', simples: 'bem fáceis', completo: 'completos' }[ui.op.comandos] || 'três botões')}).</p></section></main>`);
  ui.aoVoltar(volta); ui.$$('[data-tr]').forEach(b => b.onclick = () => Treino.comecar(b.dataset.tr, volta));
};
Treino.cfg = () => {
  const D = WF.Dados, ts = D.criarTimes(), A = ts.find(t => t.id === 'porto') || ts[0], B = ts.find(t => t.id === 'estrela' && t !== A) || ts.find(t => t !== A);
  return { seed: 2026, casa: { time: A, formacao: '4-3-3', tatica: {} }, fora: { time: B, formacao: '4-4-2', tatica: {} }, clima: 'sol', arbitro: D.ARBITROS[0], publico: .25, semSurpresas: true, var: false, comp: 'amistoso', visita: .3, quente: 0, regras: { maxSubs: 5 }, treino: true };
};
Treino.comecar = (modo, volta) => { const ui = U(), cfg = Treino.cfg(); ui.controle({ cfg, humanos: { CASA: 'Você', FORA: null }, titulo: 'Treino', treino: modo === 'livre' ? 'livre' : 'tutorial', painelFim: false, aoSair: () => Treino.menu(volta), aoFim: () => Treino.menu(volta) }); };

// ---------- dentro do jogo: passos, seta, ✔ e botões do treino livre ----------
/* o: { J, raiz, leitor, lados, toque, modo ('tutorial' ou 'livre'), pad, avisar, mostrar, sair } */
Treino.ligar = o => {
  const J = o.J, el = o.raiz.querySelector('.arc-treino'), livre = o.modo === 'livre'; J.ritmo = 0; J.var = false; J.calmo.FORA = !livre; // sem relógio: o tempo não anda
  const seta = document.createElement('div'); seta.className = 'tr-seta'; seta.hidden = true; seta.innerHTML = '<i>▼</i>'; o.raiz.appendChild(seta);
  let i = 0, s = null, feito = 0, espera = 0, fim = false, mini = false;
  const iniciar = k => { i = k; const P = PASSOS[i]; s = { base: base(J), alvo: null, t: 0 }; const dono = cena(J, P.cena); if (P.id === 'andar' && dono) s.alvo = { x: Math.min(100, dono.x + 14), y: 26 }; feito = 0; espera = 0; pintar(); };
  const recomecarLivre = () => { cena(J, 'livre'); J.placar.CASA = J.placar.FORA = 0; };
  function pintar() {
    el.hidden = false; el.classList.toggle('mini', mini); const c = ctxDe(J, o), r = rotulos(c);
    if (livre) { el.innerHTML = `<div class="tr-cab"><b>🏃 Treino livre</b><small>sem placar e sem relógio</small><button type="button" data-tr="mini" aria-label="${mini ? 'Mostrar' : 'Esconder'}">${mini ? '▾' : '▴'}</button></div>${mini ? '' : `<div class="tr-acoes"><button type="button" data-tr="falta">🎯 Falta</button><button type="button" data-tr="penalti">⚽ Pênalti</button><button type="button" data-tr="escanteio">🚩 Escanteio</button><button type="button" data-tr="ala">↗ Cruzamento</button><button type="button" data-tr="rival">🛡 Defender</button><button type="button" data-tr="volta">🔄 Recomeçar</button><button type="button" data-tr="calmo">${J.calmo.FORA ? '🧍 Rival parado' : '🏃 Rival jogando'}</button><button type="button" data-tr="sai">Sair</button></div>`}`; return; }
    if (fim) { el.innerHTML = `<div class="tr-cab"><b>🏆 Tutorial completo!</b></div><p>Você aprendeu tudo o que precisa. Agora é jogar!</p><div class="tr-acoes"><button type="button" class="ouro" data-tr="livre">🏃 Treino livre</button><button type="button" data-tr="denovo">↺ Fazer de novo</button><button type="button" data-tr="sai">Sair</button></div>`; return; }
    const P = PASSOS[i]; el.innerHTML = `<div class="tr-cab"><b>🎓 Passo ${i + 1} de ${PASSOS.length}</b><span class="tr-pontos">${PASSOS.map((x, k) => `<i class="${k < i ? 'ok' : k === i ? 'agora' : ''}"></i>`).join('')}</span><button type="button" data-tr="mini" aria-label="${mini ? 'Mostrar' : 'Esconder'}">${mini ? '▾' : '▴'}</button></div>${mini ? `<p class="tr-titulo">${esc(P.t)}</p>` : `<h3>${esc(P.t)}</h3><p>${P.txt(r, c)}</p><div class="tr-acoes"><button type="button" data-tr="repete">↺ Repetir</button><button type="button" data-tr="pula">Pular ⏭</button><button type="button" data-tr="sai">Sair</button></div>`}${feito ? '<div class="tr-ok">✔ Muito bem!</div>' : ''}`;
  }
  el.onclick = e => { const b = e.target.closest('[data-tr]'); if (!b) return; const k = b.dataset.tr; e.preventDefault(); if (document.activeElement) document.activeElement.blur();
    if (k === 'mini') { mini = !mini; return pintar(); } if (k === 'sai') return o.sair(); if (k === 'pula') return i + 1 < PASSOS.length ? iniciar(i + 1) : (fim = true, pintar()); if (k === 'repete') return iniciar(i); if (k === 'denovo') { fim = false; return iniciar(0); }
    if (k === 'livre') { o.sair = o.sair || (() => {}); return Treino.comecar('livre'); }
    if (k === 'calmo') { J.calmo.FORA = !J.calmo.FORA; return pintar(); } if (k === 'volta') return recomecarLivre(); cena(J, k); };
  function desenharSeta() { // seta sobre o alvo do passo (círculo do andar, colega livre, gol)
    let p = null; if (!livre && !fim && !feito && PASSOS[i]) { const id = PASSOS[i].id, eu = J.ctl.CASA; if (id === 'andar' && s.alvo) p = [s.alvo.x, s.alvo.y, .2]; else if ((id === 'passe' || id === 'enfia') && eu && J.com === eu) { const b = J.alvoPasse(eu, 0, id === 'enfia'); if (b) p = [b.x, b.y, 2.6]; } else if ((id === 'chute') && J.com === eu) p = [104, 34, 2.7]; else if ((id === 'pressao' || id === 'carrinho' || id === 'drible') && J.com && J.com.lado === 'FORA') p = [J.com.x, J.com.y, 2.6]; }
    const L = o.leitor, q = p && L && L.projetar ? L.projetar(p[0], p[1], p[2]) : null; if (!q || !(q[0] > 0 && q[0] < 1 && q[1] > 0 && q[1] < 1)) { seta.hidden = true; return; }
    const pr = L.caixa ? L.caixa.getBoundingClientRect() : o.raiz.getBoundingClientRect(), rr = o.raiz.getBoundingClientRect(); seta.hidden = false; seta.classList.toggle('chao', PASSOS[i].id === 'andar'); seta.style.transform = `translate(${Math.round(pr.left - rr.left + q[0] * pr.width)}px,${Math.round(pr.top - rr.top + q[1] * pr.height)}px)`;
  }
  const out = {
    passo(dt, parado) {
      if (parado) { seta.hidden = true; return; } J.placar.CASA = J.placar.FORA = 0; // sem placar
      if (livre) { if (J.fase === 'parada' && J.pd && J.pd.tipo === 'SAIDA' && J.pd.t > .2 && !J.pd.tr) { J.pd.tr = 1; recomecarLivre(); } return; }
      if (fim) { seta.hidden = true; return; } const P = PASSOS[i]; s.t += dt; desenharSeta();
      if (feito) { if ((feito += dt) > 1.5) { if (i + 1 < PASSOS.length) iniciar(i + 1); else { fim = true; pintar(); if (o.mostrar) o.mostrar('🏆 TUTORIAL COMPLETO', 'Agora é com você!', '#1f8a4c', 3); } } return; }
      if (P.ok(J, s, ctxDe(J, o))) { feito = .01; pintar(); if (WF.Som && WF.Som.gol) try { WF.Som.apito(1); } catch (e) { /* sem som */ } return; }
      const st = PARADAS[P.cena], foi = st ? !(J.fase === 'parada' && J.pd && J.pd.tipo === st) : J.fase === 'parada' || J.fase === 'gol' || J.fase === 'morta' || (P.cena === 'rival' ? J.com && J.com.lado === 'CASA' : J.com && J.com.lado === 'FORA'); // a jogada acabou sem o passo: volta a cena
      espera = foi ? espera + dt : 0; if (espera > (st ? 3.5 : J.fase === 'gol' ? 3 : 1.6)) { espera = 0; s.base = base(J); cena(J, P.cena); }
    },
    get passo_atual() { return livre ? null : fim ? 'fim' : PASSOS[i].id; }, ir: k => iniciar(k), fechar() { seta.remove(); }
  };
  if (livre) { recomecarLivre(); pintar(); } else iniciar(0); return out;
};
if (typeof module !== 'undefined' && module.exports) module.exports = Treino;
})(typeof window !== 'undefined' ? window : globalThis);
