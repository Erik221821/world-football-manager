/* MÚSICA: trilha dos menus, hinos e cantos da torcida, tocados na hora por sintetizador, mais as trilhas gravadas do jogo
   (menu, título, pênaltis, batuque e vinheta de TV, em lib/musicas-dados.js). Há faixas feitas para o jogo e
   músicas conhecidas em domínio público (js/classicos.js). O jogador também pode colocar as músicas dele: elas ficam só neste aparelho. */
(function (raiz) {
'use strict';
const Som = raiz.WFM.Som, MAIOR = [0, 2, 4, 5, 7, 9, 11], MENOR = [0, 2, 3, 5, 7, 8, 10], hz = n => 440 * Math.pow(2, (n - 69) / 12);
let mestre = null, volume = .5, faixa = 0, rel = null, passo = 0, prox = 0, querendo = false, vozes = new Set(), hino = null, inicio = 0;
/* Faixas: acordes [fundamental, tipo], 16 passos por compasso; melodia em graus da escala ('.' = pausa, '-' = segura) */
const FAIXAS = [
  { nome: 'Domingo no Estádio', bpm: 104, tom: 57, modo: 'M', ac: [[0, 'M'], [9, 'm'], [2, 'm'], [7, 'M']], k: 'x.....x.x.....x.', c: '....x.......x..x', h: 'x.xxx.xxx.xxx.xx', b: 'x..xx..xx..xx..x', tim: 'cavaco', mel: ['5..3..5.6..5..3.', '3..1..3.5..3..1.', '2..4..6.5..4..2.', '2..5..7.6..5....', '5..3..5.8..6..5.', '6..5..3.5..3..1.', '4..6..4.3..2..4.', '5..4..2.1-......'] },
  { nome: 'Gol de Placa', bpm: 126, tom: 55, modo: 'm', ac: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], k: 'x...x...x...x...', c: '....x.......x...', h: '..x...x...x...x.', b: 'x.x.xx.xx.x.xx.x', tim: 'lead', mel: ['1...3.5.4.3.1...', '3...5.4.3.1.6...', '5...7.8.7.5.3...', '4...3.2.1.2.....', '8...7.5.7.8.5...', '6...5.3.5.6.3...', '5.5.7.8.7.5.3.5.', '4...3.2.1-......'] },
  { nome: 'Luz do Refletor', bpm: 92, tom: 52, modo: 'm', ac: [[0, 'm'], [3, 'M'], [10, 'M'], [8, 'M']], k: 'x.......x.x.....', c: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: 'x.x.x.x.x.x.x.x.', tim: 'sino', mel: ['5---..4.3---....', '7---..5.3---....', '4---..2.4-5-....', '3-2-1---........', '8---..7.5---....', '7-8-7-5-3---....', '2-4-7-5-4---....', '3---2---1---....'] },
  { nome: 'Volta Olímpica', bpm: 118, tom: 50, modo: 'M', ac: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], k: 'x..x..x.x..x..x.', c: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: 'x.xxx.xxx.xxx.xx', tim: 'metal', mel: ['1-1-5---6-5-3---', '2-2-5---4-3-2---', '1-1-6---5-3-1---', '4-4-3-2-1---2---', '5-5-8---7-6-5---', '7-7-5---4-3-2---', '6-5-3---5-6-8---', '6-5-4-2-1-------'] },
  { nome: 'Fim de Tarde', bpm: 84, tom: 53, modo: 'M', ac: [[0, '7'], [9, 'n'], [2, 'n'], [7, 'd']], k: 'x..x....x..x....', c: '...x..x....x..x.', h: 'x.x.x.x.x.x.x.x.', b: 'x..x..x.x..x..x.', tim: 'flauta', mel: ['5--3..2.3---....', '6--5..3.5---....', '4--3..2.6---....', '5--4..3.2---....', '7--6..5.7---....', '8--7..6.5---....', '6--4..3.4-6-....', '5--2..7.1---....'] }
];
const TIPO = { M: [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 11], n: [0, 3, 7, 10], d: [0, 4, 7, 10] };
function ctx() { const c = Som.contexto(); if (c && !mestre) { mestre = c.createGain(); mestre.gain.value = volume; const k = c.createDynamicsCompressor(); k.threshold.value = -16; mestre.connect(k).connect(c.destination); } return c; }
function nota(c, n, t, dur, vol, o) { // o = { tipo, corte, ataque, solta, afina, saida }
  const g = c.createGain(), f = c.createBiquadFilter(), a = o.ataque || .01, s = o.solta || .08; f.type = 'lowpass'; f.frequency.setValueAtTime(o.corte || 2400, t); if (o.varre) f.frequency.exponentialRampToValueAtTime(Math.max(200, o.varre), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(vol * (o.sustenta === undefined ? .7 : o.sustenta), t + a, dur * .4); g.gain.setTargetAtTime(.0001, t + dur, s); f.connect(g).connect(o.saida || mestre);
  let lg = null; if (o.vibra) { const l = c.createOscillator(); lg = c.createGain(); l.frequency.value = 5.2; lg.gain.value = o.vibra; l.connect(lg); l.start(t); l.stop(t + dur + s * 6); } // um vibrato só para todas as vozes da nota (eram iguais)
  for (const d of o.afina || [0]) { const x = c.createOscillator(); x.type = o.tipo || 'triangle'; x.frequency.value = hz(n); x.detune.value = d; if (lg) lg.connect(x.detune); x.connect(f); x.start(t); x.stop(t + dur + s * 6); vozes.add(x); x.onended = () => vozes.delete(x); }
}
function bate(c, k, t, v) {
  if (k === 'bumbo') { const x = c.createOscillator(), g = c.createGain(); x.frequency.setValueAtTime(130, t); x.frequency.exponentialRampToValueAtTime(44, t + .12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .26); x.connect(g).connect(mestre); x.start(t); x.stop(t + .3); return; }
  const b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), caixa = k === 'caixa', d = caixa ? .16 : .045; b.buffer = Som.ruidoBranco(); f.type = caixa ? 'bandpass' : 'highpass'; f.frequency.value = caixa ? 1900 : 7500; f.Q.value = .6; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); b.connect(f).connect(g).connect(mestre); b.start(t, Math.random()); b.stop(t + d + .02);
}
const TIMBRE = { cavaco: { tipo: 'triangle', corte: 5200, solta: .05, sustenta: .15, afina: [-4, 4] }, lead: { tipo: 'sawtooth', corte: 2300, solta: .07, sustenta: .5, afina: [-9, 9] }, sino: { tipo: 'triangle', corte: 4200, solta: .3, sustenta: .35, afina: [0, 1200] }, metal: { tipo: 'sawtooth', corte: 1900, solta: .09, ataque: .03, afina: [-6, 6] }, flauta: { tipo: 'sine', corte: 3400, solta: .12, ataque: .05, vibra: 9, afina: [0] } };
const grau = (esc, g) => esc[(g - 1) % 7] + 12 * Math.floor((g - 1) / 7);
function compasso(c, F, n, t0) { // agenda um compasso inteiro
  const d = 60 / F.bpm / 4, seq = n % 16, [fund, tipo] = F.ac[n % 4], ac = TIPO[tipo], esc = F.modo === 'M' ? MAIOR : MENOR, fim = seq > 7, baixa = F.tom - 24 + (fund > 7 ? fund - 12 : fund), quieto = n < 2;
  for (let i = 0; i < 16; i++) { const t = t0 + i * d; if (!quieto) { if (F.k[i] === 'x') bate(c, 'bumbo', t, .34); if (F.c[i] === 'x') bate(c, 'caixa', t, .1); } if (F.h[i] === 'x') bate(c, 'prato', t, i % 4 ? .022 : .04); if (F.b[i] === 'x') nota(c, baixa + (i % 8 === 6 ? 7 : 0), t, d * 1.5, .2, { tipo: 'triangle', corte: 700, solta: .05 }); }
  ac.forEach(x => nota(c, F.tom + fund + x - (fund > 5 ? 12 : 0), t0, d * 15, .034, { tipo: 'sawtooth', corte: 900 + (fim ? 500 : 0), ataque: .25, solta: .25, afina: [-7, 7], sustenta: 1 })); // cama
  if (n > 1 && seq % 16 !== 15) { const m = F.mel[(n - 2) % 8]; for (let i = 0; i < 16; i++) { const g = +m[i]; if (!g) continue; let l = 1; while (m[i + l] === '-') l++; nota(c, F.tom + 12 + grau(esc, g), t0 + i * d, d * (l + .6), .085, TIMBRE[F.tim]); } }
}
/* ---------- gravadas: trilhas próprias em opus (lib/musicas-dados.js), compostas para o jogo ----------
   O arquivo só é pedido quando a música vai tocar, e no menu só depois que o jogo e o 3D terminaram de chegar. Se ele faltar
   ou o navegador não abrir opus, tudo segue nas faixas sintetizadas. Só a música em uso fica aberta na memória. */
const GRAVADAS = [
  { nome: 'Noite de Jogo', g: 'menu', voltas: 3 },
  { nome: 'Mão na Taça', g: 'titulo', voltas: 1, extra: true }, { nome: 'Onze Passos', g: 'tensao', voltas: 3, extra: true }, { nome: 'Batuque da Geral', g: 'batuque', voltas: 4, extra: true } // extra: tem o seu momento no jogo; na lista só toca se a pessoa escolher
];
const ABERTAS = new Map(); let pedido = null, semOpus = false, calmaP = null, gAtual = null, gEspera = null, mom = null, bq = null;
const calma = () => calmaP = calmaP || new Promise(ok => { const v = () => { const C = raiz.WFM.Carregador; C && !C.pronto && C.quando ? C.quando().then(() => setTimeout(ok, 200)) : ok(); }; document.readyState === 'complete' ? v() : raiz.addEventListener('load', () => setTimeout(v, 0), { once: true }); });
const pede = () => pedido = pedido || new Promise(ok => { if (raiz.WFM.MUSICAS) return ok(true); const s = document.createElement('script'); s.src = 'lib/musicas-dados.js'; s.async = true; s.onload = () => ok(!!raiz.WFM.MUSICAS); s.onerror = () => ok(false); document.head.appendChild(s); });
function abreG(k) { // promessa do AudioBuffer (ou null se não deu)
  if (ABERTAS.has(k)) return ABERTAS.get(k); const c = Som.contexto(); if (!c || semOpus) return Promise.resolve(null);
  const p = pede().then(tem => { const m = tem && raiz.WFM.MUSICAS[k]; if (!m) { semOpus = semOpus || !tem; return null; } const t = raiz.atob(m.b64), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new Promise(ok => { const q = c.decodeAudioData(u.buffer, ok, () => ok(null)); if (q && q.catch) q.catch(() => ok(null)); }).then(b => { if (!b) semOpus = true; return b; }); }).catch(() => null);
  ABERTAS.set(k, p); return p;
}
function soltaG() { for (const k of ABERTAS.keys()) if (k !== 'emissora' && !(gAtual && gAtual.k === k) && !(gEspera && gEspera.k === k) && !(mom && mom.k === k) && !(bq && bq.k === k)) ABERTAS.delete(k); }
function ligaG(c, k, b, vol, laco, saida) { // o arquivo guarda uma sobra antes e depois do laço: a emenda fica exata em qualquer navegador
  const m = raiz.WFM.MUSICAS[k], s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; g.gain.setValueAtTime(vol, t); if (laco) { s.loop = true; s.loopStart = m.ini; s.loopEnd = m.ini + m.dur; } s.connect(g).connect(saida || mestre); s.start(t, m.ini); s.onended = () => g.disconnect(); return { k, s, g, t, dur: m.dur };
}
function paraG(n, seg) { const c = Som.contexto(); if (!n) return; try { if (!c) return n.s.stop(); const t = c.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, (seg || .06) / 3); n.s.stop(t + (seg || .06) * 1.6); } catch (e) { /* já parou */ } }
const avanca = () => { do faixa = (faixa + 1) % total(); while (LISTA[faixa] && LISTA[faixa].extra); };
function rodaG(c, F) { // faixa gravada da lista
  if (gAtual && gAtual.k === F.g) { if (c.currentTime - gAtual.t > gAtual.dur * F.voltas - 2.5) { paraG(gAtual, 2.5); gAtual = null; avanca(); passo = 0; prox = c.currentTime + 3; mudouFaixa(); } return; }
  if (semOpus) { gEspera = null; faixa = LISTA.indexOf(FAIXAS[0]); passo = 0; prox = 0; mudouFaixa(); return; } // sem as gravações: segue nas sintetizadas
  if (c.state !== 'running') return; const agora = Date.now(); if (gEspera && gEspera.k === F.g) { if (agora - gEspera.t > 12000) { gEspera = null; faixa = LISTA.indexOf(FAIXAS[0]); passo = 0; prox = 0; mudouFaixa(); } return; } // demorou demais (internet lenta): não fica em silêncio
  const e = gEspera = { k: F.g, t: agora }; calma().then(() => gEspera === e ? abreG(F.g) : null).then(b => { if (gEspera !== e) return; gEspera = null; if (!b) { semOpus = true; return roda(); } if (!querendo || hino || LISTA[faixa] !== F) return; gAtual = ligaG(c, F.g, b, 1, true); soltaG(); });
}
/* ---------- músicas conhecidas: melodia das partituras, acordes escolhidos pelo jogo ---------- */
const CL = raiz.WFM.Classicos || [], LISTA = GRAVADAS.concat(FAIXAS, CL.filter(x => !x.sel || x.id === 'brasil')), acha = id => CL.find(x => x.id === id);
function abreK(K) { // notas em tempos, com os compassos e o acorde que combina com cada um
  if (K.N) return K; let t = 0; K.N = K.n.split(' ').map(x => { const [n, d] = x.split('.').map(Number), r = [t, d / 12, n]; t += d / 12; return r; }).filter(x => x[2]); K.dur = t; K.AC = []; const de = K.an ? K.an - K.met : 0;
  for (let b = de, k = 0; b < t - .01; b += K.met, k++) { let m = null; for (const [f, tipo, extra] of [[0, 'M', .35], [7, 'M', .2], [5, 'M', .1], [9, 'm', 0], [2, 'm', -.1]]) { let s = extra; for (const [x, d, n] of K.N) { if (x >= b + K.met) break; const l = Math.min(x + d, b + K.met) - Math.max(x, b); if (l > 0) s += l * ([0, tipo === 'M' ? 4 : 3, 7].includes((n - K.tom - f + 120) % 12) ? 1 : -.6) * (Math.abs(x - b) < .01 ? 1.6 : 1); } if (!m || s > m.s) m = { s, f, tipo }; } K.AC.push([b, m.f, m.tipo]); }
  return K;
}
function tocaK(c, K, t0, de, ate, o) { // agenda um trecho; o = { bpm, coro, saida, forca, sem }
  abreK(K); o = o || {}; const q = 60 / (o.bpm || K.bpm), v = o.forca || 1, Z = { saida: o.saida };
  if (o.coro && !o.parte && ate - de > 2) { let i = 0; for (let a = de; a < ate; a += 2, i++) { const x = a, f = () => { if (Som.ligado()) tocaK(c, K, t0 + (x - de) * q, x, Math.min(ate, x + 2), { ...o, parte: 1 }); }; if (i) setTimeout(f, i * 110); else f(); } return; } // o coro tem centenas de vozes: cria aos poucos, sempre adiantado, para não engasgar o gol
  for (const [t, d, n] of K.N) if (t >= de && t < ate) { const x = t0 + (t - de) * q, l = d * q * .94; if (o.coro) for (const [k, f] of [[0, 1], [-12, .8]]) nota(c, n - 12 + k, x, l, .05 * v * f, { tipo: 'sawtooth', corte: 820, ataque: .05, solta: .09, afina: [-26, -11, 4, 15, 29], vibra: 12, sustenta: .9, ...Z }); else { nota(c, n, x, l, .075 * v, { ...TIMBRE.metal, vibra: 5, ...Z }); nota(c, n - 12, x, l, .05 * v, { tipo: 'sawtooth', corte: 900, ataque: .04, solta: .1, afina: [-9, 8], ...Z }); } }
  if (o.sem) return; const marcha = K.bpm >= 100 && !K.sel;
  for (const [b, f, tipo] of K.AC) if (b + K.met > de && b < ate) { const raizN = K.tom + 36 + f - (f > 6 ? 12 : 0); if (!o.coro) TIPO[tipo].forEach(x => { const i = Math.max(b, de), l = Math.min(b + K.met, ate) - i; if (l > .05) nota(c, raizN + 24 + x, t0 + (i - de) * q, l * q * .96, .03 * v, { tipo: 'sawtooth', corte: 1000, ataque: .08, solta: .15, afina: [-7, 7], sustenta: 1, ...Z }); });
    for (let i = 0; i < K.met; i++) { const x = b + i; if (x < de - .01 || x >= ate) continue; const t = t0 + (x - de) * q; if (o.coro) { if (i % 2 === 0) Som.bumbo(t, .08 + .05 * v); continue; } if (i === 0 || i === 2) { nota(c, raizN + (i ? 7 - (f === 7 ? 12 : 0) : 0), t, q * .8, .16 * v, { tipo: 'triangle', corte: 650, ataque: .01, ...Z }); bate(c, 'bumbo', t, .26 * v); } else if (marcha) bate(c, 'caixa', t, .07 * v); if (marcha) bate(c, 'prato', t + q / 2, .018 * v); else if (i === 0) bate(c, 'prato', t, .05 * v); } }
}
/* ---------- músicas do jogador, guardadas só neste aparelho ---------- */
let minhas = [], som1 = null; const banco = fn => new Promise(ok => { let r; try { r = indexedDB.open('wfm_musicas', 1); } catch (e) { return ok(null); } r.onupgradeneeded = () => r.result.createObjectStore('m', { keyPath: 'id' }); r.onerror = () => ok(null); r.onsuccess = () => { const b = r.result, t = b.transaction('m', 'readwrite'), q = fn(t.objectStore('m')); t.oncomplete = () => { ok(q && q.result); b.close(); }; t.onerror = t.onabort = () => { ok(null); b.close(); }; }; });
const total = () => LISTA.length + minhas.length, atual = () => LISTA[faixa] || minhas[faixa - LISTA.length] || LISTA[0], mudouFaixa = () => { if (Musica.aoTrocar) Musica.aoTrocar(Musica.nome); };
function paraMinha() { if (som1) { som1.pause(); URL.revokeObjectURL(som1.src); som1 = null; } }
function rodaMinha(F) { if (som1 && som1.dono === F.id) { som1.volume = Math.min(1, volume); if (som1.paused && !document.hidden) som1.play().catch(() => {}); return; } paraMinha(); som1 = new Audio(URL.createObjectURL(F.blob)); som1.dono = F.id; som1.volume = Math.min(1, volume); som1.onended = som1.onerror = () => { paraMinha(); avanca(); passo = 0; prox = 0; mudouFaixa(); roda(); }; som1.play().catch(() => {}); }
function rodaK(c, K) { abreK(K); if (prox < c.currentTime) prox = c.currentTime + .08; while (prox < c.currentTime + 1.1) { const q = 60 / K.bpm, de = passo * K.met, ate = Math.min(K.dur, de + K.met); tocaK(c, K, prox, de, ate); prox += (ate - de) * q; passo++; if (ate >= K.dur - .01) { if ((K.voltas = (K.voltas || 0) + 1) * K.dur * q > 45) { K.voltas = 0; avanca(); prox += .8; mudouFaixa(); } passo = 0; break; } } }
function roda() { const c = ctx(); if (!c || !querendo || hino) return; if (faixa >= LISTA.length) { const m = minhas[faixa - LISTA.length]; if (m) return rodaMinha(m); faixa = 0; } paraMinha(); if (LISTA[faixa].g) return rodaG(c, LISTA[faixa]); if (LISTA[faixa].n) return rodaK(c, LISTA[faixa]); const F = LISTA[faixa]; if (prox < c.currentTime) prox = c.currentTime + .08; while (prox < c.currentTime + 1.1) { compasso(c, F, passo, prox); prox += 60 / F.bpm * 4; if (++passo >= 34) { passo = 0; avanca(); prox += .6; mudouFaixa(); break; } } }
function cala() { const c = Som.contexto(); for (const x of vozes) try { x.stop(c ? c.currentTime + .02 : 0); } catch (e) { /* já parou */ } vozes.clear(); paraMinha(); paraG(gAtual, .15); gAtual = gEspera = null; if (mom) { if (hino === mom) hino = null; paraG(mom.no, .15); mom = null; } }
// ---------- hinos ----------
function compor(H) { // 8 compassos, 2 por verso; a melodia anda por graus próximos e cada verso termina num repouso
  const r = raiz.WFM.Motor.criarRng(H.id), menor = H.modo === 'm', P = r.item(menor ? [[1, 6, 3, 7, 1, 4, 5, 1], [1, 7, 6, 5, 1, 4, 7, 1], [1, 4, 7, 3, 6, 4, 5, 1]] : [[1, 5, 6, 3, 4, 1, 5, 1], [1, 4, 5, 1, 6, 4, 5, 1], [1, 6, 4, 5, 1, 6, 5, 1], [1, 3, 4, 5, 6, 4, 5, 1]]), R = r.item([[1.5, .5, 1, 1], [1, 1, 1, 1], [2, 1, 1], [1, .5, .5, 2], [1.5, .5, 2]]), R2 = r.item([[1.5, .5, 2], [1, 1, 2], [3, 1], [1, 1, 1, 1]]), N = []; let g = r.item([5, 3, 8, 1]);
  P.forEach((ac, i) => { let t = i * 4; const fimV = i % 2 === 1, ult = i === 7, v = fimV ? R2 : R; v.forEach((d, k) => { const forte = k === 0 || d >= 2, alvo = [ac, ac + 2, ac + 4, ac + 7, ac - 3, ac - 5].filter(x => x > 0 && x < 11); if (ult && k === v.length - 1) g = 8; else if (forte) g = alvo.sort((a, b) => Math.abs(a - g - (i === 4 ? 3 : 0)) - Math.abs(b - g - (i === 4 ? 3 : 0)))[r.int(2)]; else g = Math.max(1, Math.min(10, g + r.item([-1, 1, 1, -2, 2]))); N.push([t, d, g]); t += d; }); }); return { P, N };
}
const Musica = {
  get lista() { return LISTA.concat(minhas).map((f, i) => ({ i, nome: f.nome, tipo: f.blob ? 'minha' : f.n ? 'classico' : 'jogo', autor: f.autor || '' })); }, get faixa() { return faixa; }, get nome() { return atual().nome; },
  escolher(i) { if (!(i >= 0 && i < total())) return; cala(); faixa = i; passo = 0; prox = 0; if (querendo) roda(); mudouFaixa(); },
  async carregar() { minhas = (await banco(s => s.getAll())) || []; return minhas.length; },
  async adicionar(files) { let n = 0; for (const f of files) { if (!/^audio\//.test(f.type) && !/\.(mp3|ogg|wav|m4a|aac|flac|opus)$/i.test(f.name) || f.size > 40e6) continue; const x = { id: Date.now() + '_' + n, nome: f.name.replace(/\.[^.]+$/, '').replace(/[<>"]/g, '').slice(0, 60), blob: f }; if (await banco(s => s.put(x))) { minhas.push(x); n++; } } return n; },
  async tirar(i) { const m = minhas[i - LISTA.length]; if (!m) return; await banco(s => s.delete(m.id)); if (som1 && som1.dono === m.id) paraMinha(); minhas = minhas.filter(x => x !== m); if (faixa >= total()) faixa = 0; },
  classico(id, seg, forca) { // toca um trecho fora da trilha: título, homenagem
    const K = acha(id), c = K && volume && Som.ligado() && ctx(); if (!c) return 0; abreK(K); cala(); hino = id; const q = 60 / K.bpm, n = Math.max(K.met * 4, Math.round(Math.min(K.dur, (seg || 20) / q) / K.met) * K.met); tocaK(c, K, c.currentTime + .1, 0, n, { forca: forca || 1 }); setTimeout(() => { if (hino === id) { hino = null; prox = 0; } }, n * q * 1000 + 500); return n * q; }, get tocando() { return querendo && volume > 0; },
  momento(k, o) { // trilha de um momento (título, pênaltis) no lugar da lista; o.reserva toca se a gravação não abrir, o.vale() diz se a tela ainda está lá
    o = o || {}; const c = volume && Som.ligado() && ctx(); if (!c) return false; cala(); Musica.batuque(0); const m = mom = { k, no: null }; hino = m; const falhou = () => { if (mom !== m) return; mom = null; hino = null; prox = 0; if (o.reserva && (!o.vale || o.vale())) o.reserva(); };
    abreG(k).then(b => { if (mom !== m) return; if (!b) return falhou(); if (o.vale && !o.vale()) return Musica.fimMomento(k); m.no = ligaG(c, k, b, o.forca || 1, !!o.laco); soltaG(); if (!o.laco) m.no.s.onended = () => { m.no.g.disconnect(); Musica.fimMomento(k, 0, m); }; }); return true;
  },
  fimMomento(k, seg, so) { const m = mom; if (!m || m.k !== k || so && so !== m) return; mom = null; if (m.no) paraG(m.no, seg || .8); if (hino === m) { hino = null; const c = Som.contexto(); prox = c ? c.currentTime + (seg || .8) : 0; } },
  vinheta(reserva) { // assinatura curta da emissora, por cima do que estiver tocando (que abaixa um instante)
    const c = volume && Som.ligado() && ctx(), agora = Date.now(); if (!c) return void (reserva && reserva()); if (agora - (Musica.tVin || 0) < 15000) return; Musica.tVin = agora;
    abreG('emissora').then(b => { if (!b || Date.now() - agora > 1500 || !volume || !Som.ligado()) return void (reserva && Date.now() - agora < 1500 && reserva()); ligaG(c, 'emissora', b, 1.1, false); if (gAtual) { const g = gAtual.g.gain, t = c.currentTime; g.setTargetAtTime(.12, t, .12); g.setTargetAtTime(1, t + 3.4, .5); } });
  },
  batuque(v) { // bateria da organizada em laço, na força v (0 para); devolve false se a gravação ainda não está pronta (aí o som.js bate o bumbo dele)
    const c = v > 0 && volume && Som.ligado() && ctx(); if (!c || mom) { if (bq && bq.s) paraG(bq, 1.2); bq = null; return !!mom; }
    if (bq) { if (!bq.s) return false; bq.g.gain.setTargetAtTime(v, c.currentTime, .5); return true; } if (semOpus) return false;
    const q = bq = { k: 'batuque' }; abreG('batuque').then(b => { if (bq !== q) return; if (!b) { bq = null; return; } const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 5200; f.connect(mestre); Object.assign(q, ligaG(c, 'batuque', b, .0001, true, f)); q.s.onended = () => { q.g.disconnect(); f.disconnect(); }; q.g.gain.setTargetAtTime(v, c.currentTime, .4); soltaG(); }); return false;
  },
  estado: () => ({ lista: gAtual && gAtual.k, momento: mom && mom.no && mom.k, batuque: !!(bq && bq.s), semOpus, abertas: [...ABERTAS.keys()] }), // para conferir
  volume(v) { volume = v; const c = Som.contexto(); if (mestre && c) mestre.gain.setTargetAtTime(v, c.currentTime, .1); if (!v) { Musica.parar(); Musica.batuque(0); } else if (querendo) roda(); },
  tocar() { if (querendo || !volume) { querendo = true; return; } querendo = true; passo = 0; prox = 0; clearInterval(rel); rel = setInterval(roda, 300); roda(); },
  parar() { querendo = false; clearInterval(rel); rel = null; cala(); hino = null; },
  trocar() { cala(); passo = 0; prox = 0; faixa = (faixa + 1) % total(); if (querendo) roda(); return atual().nome; },
  sortear(n) { faixa = n % LISTA.length; },
  hino(H, voltas) { // toca o hino e devolve { dur, verso } para a letra acompanhar
    const K = H.classico && acha(H.classico); if (K) { abreK(K); const q = 60 / K.bpm, n = K.dur * q < 16 ? 2 : 1, d1 = K.dur * q, c = volume && Som.contexto() ? ctx() : null; cala(); if (c) { hino = H.id; for (let i = 0; i < n; i++) tocaK(c, K, c.currentTime + .15 + i * (d1 + .2), 0, K.dur, {}); setTimeout(() => { if (hino === H.id) { hino = null; prox = 0; } }, (n * (d1 + .2) + 1) * 1000); } return { dur: n * (d1 + .2) + 1, verso: n * d1 / Math.max(1, H.letra.length) }; }
    const { P, N } = compor(H), b = 60 / H.bpm, dur = 32 * b * (voltas || 1) + 1.2, c = volume && Som.contexto() ? ctx() : null; cala(); if (!c) return { dur, verso: 8 * b }; hino = H.id; const esc = H.modo === 'm' ? MENOR : MAIOR, tom = 55 + (H.tom % 12 > 6 ? H.tom - 12 : H.tom), t0 = c.currentTime + .15;
    for (let v = 0; v < (voltas || 1); v++) {
      const z = t0 + v * 32 * b; P.forEach((ac, i) => { const t = z + i * 4 * b; [0, 2, 4].forEach(x => nota(c, tom + grau(esc, ac + x) - (ac > 4 ? 12 : 0), t, 3.9 * b, .042, { tipo: 'sawtooth', corte: 1100, ataque: .12, solta: .2, afina: [-8, 8], sustenta: 1 })); nota(c, tom + grau(esc, ac) - 24, t, 3.7 * b, .17, { tipo: 'triangle', corte: 600, ataque: .03 }); bate(c, 'bumbo', t, .3); if (i % 2) for (let k = 0; k < 4; k++) bate(c, 'caixa', t + (3 + k * .25) * b, .03 + k * .015); else bate(c, 'bumbo', t + 2 * b, .2); if (i % 4 === 0) bate(c, 'prato', t, .09); });
      for (const [t, d, g] of N) { const n = tom + 12 + grau(esc, g), x = z + t * b; nota(c, n, x, d * b * .95, .085, { tipo: 'sawtooth', corte: 1700, ataque: .04, solta: .1, afina: [-7, 7], vibra: 5 }); nota(c, n - 12, x, d * b * .95, .07, { tipo: 'sawtooth', corte: 760, ataque: .07, solta: .12, afina: [-14, -5, 6, 15], vibra: 7 }); }
    }
    setTimeout(() => { if (hino === H.id) { hino = null; prox = 0; } }, dur * 1000); return { dur, verso: 8 * b * (voltas || 1) / (voltas || 1) };
  },
  canto(sem, forca) { // coro da arquibancada: "ô ô ô" com melodia própria de cada clube
    const c = Som.ligado() && ctx(); if (!c) return 0; const KS = ['saints', 'donna', 'cancan', 'glory', 'aida', 'gloria', 'alegria'].map(acha).filter(Boolean); if (KS.length && Math.random() < .55) { const K = abreK(KS[(sem + Math.floor(Math.random() * 3)) % KS.length]), q = 60 / Math.min(K.bpm, 190), n = Math.min(K.dur, Math.round(9 / q / K.met) * K.met), s = c.createGain(); s.gain.value = .55; s.connect(c.destination); tocaK(c, K, c.currentTime + .05, 0, n, { coro: 1, forca, saida: s, bpm: Math.min(K.bpm, 190) }); setTimeout(() => s.disconnect(), n * q * 1000 + 900); return n * q; } // as torcidas também cantam músicas conhecidas
    const r = raiz.WFM.Motor.criarRng(sem), b = 60 / (96 + r.int(30)), R = r.item([[1, 1, 1, 1, 1.5, .5, 2], [.5, .5, 1, .5, .5, 1, 1, 1, 2], [1.5, .5, 1, 1, 1, 1, 2], [1, .5, .5, 2, 1, .5, .5, 2]]), tom = 50 + r.int(7), v = .05 * forca, s = c.createGain(); s.gain.value = .55; s.connect(c.destination); let g = r.item([1, 3, 5]), t = c.currentTime + .05; const N = R.map((d, i) => { if (i === R.length - 1) g = 1; else if (i) g = Math.max(1, Math.min(8, g + r.item([-2, -1, 0, 0, 1, 2]))); return [d, g]; }); let tot = 0;
    for (let q = 0; q < 2; q++) for (const [d, x] of N) { const n = tom + grau(MAIOR, x); for (const [o, k] of [[0, 1], [-12, .7], [12, .22]]) nota(c, n + o, t, d * b * .86, v * k, { tipo: 'sawtooth', corte: 820, ataque: .08, solta: .1, afina: [-26, -11, 4, 15, 29], vibra: 12, saida: s, sustenta: .9 }); if (d >= 1) Som.bumbo(t, .05 + forca * .07); t += d * b; tot += d * b; } setTimeout(() => s.disconnect(), tot * 1000 + 900); return tot;
  }
};
document.addEventListener('pointerdown', () => { if (querendo) { const c = Som.contexto(); if (c && !rel && volume) { querendo = false; Musica.tocar(); } else roda(); } }); document.addEventListener('keydown', () => { if (querendo) roda(); }); // o navegador só libera o som depois do primeiro toque
for (const ev of ['touchend', 'click']) document.addEventListener(ev, () => { if (!Som.ligado()) return; const c = Som.contexto(); if (c && c.state !== 'running' && c.resume) { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } }, true); // iPhone: o som só destrava num toque que termina (touchend/click), não no pointerdown; também volta depois de uma ligação ("interrupted")
document.addEventListener('visibilitychange', () => { const c = mestre && Som.contexto(); if (c) mestre.gain.setTargetAtTime(document.hidden ? 0 : volume, c.currentTime, .1); });
document.addEventListener('visibilitychange', () => { if (som1) document.hidden ? som1.pause() : querendo && som1.play().catch(() => {}); });
raiz.WFM.Musica = Musica; Musica.carregar();
})(window);
