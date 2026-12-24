/* Sons do jogo (Web Audio): gravações curtas CC0 embutidas em lib/sons-dados.js (torcida, gol, uuh, vaia, canto, chute, apito, rede, trave)
   e, enquanto elas não carregam ou se faltarem, os sons gerados aqui mesmo. Fontes e licenças em CREDITOS.md. */
(function (raiz) {
'use strict';
let ctx = null, ruido = null, torcida = null, ganho = null, filtro = null, bumbo = null, emo = .3, batida = 0, ligado = true, coroCanto = null;
const AM = {}; // gravações já decodificadas
function abrir() {
  if (!ligado) return null;
  try {
    if (!ctx) {
      ctx = new (raiz.AudioContext || raiz.webkitAudioContext)(); ruido = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const d = ruido.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { u = u * .96 + (Math.random() * 2 - 1) * .04; d[i] = u * 5; } carregar(ctx);
    }
    if (ctx.state === 'suspended') ctx.resume(); return ctx;
  } catch (e) { return null; }
}
function carregar(c) { // decodifica as gravações; quando a da torcida fica pronta, ela entra no lugar do chiado
  const S = raiz.WFM && raiz.WFM.SONS; if (!S || !raiz.atob) return;
  for (const k in S) { try { const t = raiz.atob(S[k].slice(S[k].indexOf(',') + 1)), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
    const p = c.decodeAudioData(u.buffer, b => { AM[k] = b; if (k === 'torcida' && torcida && !torcida.am) trocarTorcida(); }, () => {}); if (p && p.catch) p.catch(() => {}); } catch (e) { /* som que não abre fica no sintetizado */ } }
}
function tocar(n, vol, taxa, quando) { // toca uma gravação; devolve null se ela ainda não está pronta
  const c = abrir(), b = AM[n]; if (!c || !b) return null; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = taxa || 1; g.gain.value = vol;
  s.connect(g).connect(c.destination); s.start(quando || c.currentTime); s.onended = () => g.disconnect(); return { s, g };
}
const varia = () => .94 + Math.random() * .12; // cada repetição sai um pouco diferente
function sopro(freq, q, vol, ini, dur) { // ruído filtrado
  const c = abrir(); if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = ruido; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + ini); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(c.destination); s.start(); s.stop(t + dur + .1);
}
function apito(n) {
  const c = abrir(); if (!c) return; n = n || 1;
  if (AM.apito_curto) { for (let i = 0; i < n; i++) { const longo = n > 1 && i === n - 1 && AM.apito_longo; tocar(longo ? 'apito_longo' : 'apito_curto', longo ? .11 : .12, 1, c.currentTime + i * .45); } return; } // apito de verdade: curto, e o último longo no intervalo e no fim
  for (let i = 0; i < n; i++) { const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(), t = c.currentTime + i * .38, d = i === n - 1 ? .5 : .22; o.frequency.value = 2350; m.frequency.value = 38; mg.gain.value = 130; m.connect(mg).connect(o.frequency); g.gain.setValueAtTime(.05, t); g.gain.setValueAtTime(.05, t + d); g.gain.linearRampToValueAtTime(0, t + d + .05); o.connect(g).connect(c.destination); o.start(t); m.start(t); o.stop(t + d + .1); m.stop(t + d + .1); }
}
function coro(dur) { // "uhhh" de milhares de vozes: sobe junto e desce decepcionado
  const c = abrir(); if (!c) return; const t = c.currentTime, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(900, t + .35); f.frequency.linearRampToValueAtTime(380, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + .18); g.gain.linearRampToValueAtTime(.035, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur); f.connect(g).connect(c.destination);
  for (const h of [138, 147, 156, 165, 176, 196, 208, 233]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(h, t); o.frequency.linearRampToValueAtTime(h * 1.12, t + .3); o.frequency.linearRampToValueAtTime(h * .86, t + dur); o.connect(f); o.start(t); o.stop(t + dur + .05); }
}
const PADRAO = [0, .42, .84, 1.06, 1.28]; // tum, tum, tum-tum-tum
function tum(t, v) { const c = abrir(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(48, t + .14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .22); }
let vaia = null; const pararVaia = () => { if (!vaia) return; try { vaia.vs.forEach(o => o.stop()); vaia.g.disconnect(); } catch (e) { /* já parou */ } vaia = null; };
const pararCanto = () => { if (!coroCanto) return; try { coroCanto.s.stop(); coroCanto.g.disconnect(); } catch (e) { /* já parou */ } coroCanto = null; };
let cantos = null, calado = 0; // cantos = { CASA: semente, FORA: semente }: cada torcida tem a sua melodia
function cantoGravado() { // arquibancada inteira cantando e batendo palma (gravação), entrando e saindo devagar
  const c = abrir(); if (!c || !AM.canto || coroCanto) return false; const r = tocar('canto', .0001, varia()); if (!r) return false; const t = c.currentTime, d = AM.canto.duration / r.s.playbackRate.value, v = .18 + emo * .2;
  r.g.gain.setValueAtTime(.0001, t); r.g.gain.linearRampToValueAtTime(v, t + 1.2); r.g.gain.setValueAtTime(v, t + d - 1.4); r.g.gain.linearRampToValueAtTime(.0001, t + d); coroCanto = r; r.s.onended = () => { r.g.disconnect(); if (coroCanto === r) coroCanto = null; }; return d;
}
let puxada = 0; // por quantas batidas o batuque gravado ainda segura depois que o ataque esfria
function bateria() { // a torcida organizada puxa o bumbo quando o time ataca; com a gravação aberta, é a bateria inteira (surdo, caixa e repique)
  const Mu = raiz.WFM.Musica; let tem = false; if (torcida && Mu && Mu.batuque) { puxada = emo >= .42 ? 5 : puxada - 1; tem = Mu.batuque(puxada <= 0 ? 0 : coroCanto || calado > 3 ? .14 : .3 + emo * .6); }
  if (torcida && --calado <= 0 && AM.canto && Math.random() < .14 + emo * .2) { const d = cantoGravado(); if (d) { calado = Math.ceil(d / 2.4) + 2; return; } }
  if (torcida && cantos && calado <= 0 && raiz.WFM.Musica && Math.random() < .3 + emo * .5) { const fora = Math.random() < .12 + cantos.peso * .3; calado = Math.ceil(raiz.WFM.Musica.canto(fora ? cantos.FORA : cantos.CASA, (fora ? .35 + cantos.peso * .4 : .7) * (.6 + emo * .6)) / 2.4) + 3; return; }
  if (tem || calado > 3) return; if (!torcida || (emo < .42 && ++batida % 4)) return; const c = abrir(); if (!c) return;
  for (const a of PADRAO) tum(c.currentTime + .05 + a, .05 + emo * .12);
}
// volume da torcida parada e no auge (gravação e chiado sintetizado têm forças diferentes)
const volTorcida = v => torcida && torcida.am ? .1 + v * v * .3 : .028 + v * v * .15, corteTorcida = v => torcida && torcida.am ? 1500 + v * 4500 : 430 + v * 420;
function trocarTorcida() { // a gravação chegou: troca o chiado por ela sem parar o ambiente
  const c = ctx; if (!c || !torcida || !AM.torcida || !filtro) return; const s = c.createBufferSource(); s.buffer = AM.torcida; s.loop = true; s.am = true;
  try { torcida.stop(); } catch (e) { /* já parou */ } torcida = s; filtro.type = 'lowpass'; filtro.Q.value = .4; s.connect(filtro); s.start(c.currentTime, Math.random() * AM.torcida.duration); Som.empolgar(emo);
}
const Som = {
  contexto: abrir, ligado: () => ligado, ruidoBranco: () => ruido, bumbo: tum, torcidas(v) { cantos = v; calado = 2; }, // v = { CASA, FORA, peso } ou null
  empolgar(v) { emo = v; if (ganho && ctx) { ganho.gain.setTargetAtTime(volTorcida(v), ctx.currentTime, .25); if (filtro) filtro.frequency.setTargetAtTime(corteTorcida(v), ctx.currentTime, .4); } }, // no perigo a torcida fica mais alta e mais aguda
  ligar(v) { ligado = v; if (!v) { Som.ambiente(false); if (raiz.WFM.Musica) raiz.WFM.Musica.parar(); } },
  sirene(seg) { // sirene da escolta chegando
    const c = abrir(); if (!c) return; const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; for (let i = 0; i < seg * 1.6; i++) { o.frequency.setValueAtTime(620, t + i / 1.6); o.frequency.linearRampToValueAtTime(1080, t + (i + .5) / 1.6); o.frequency.linearRampToValueAtTime(620, t + (i + 1) / 1.6); } f.type = 'lowpass'; f.frequency.value = 2200; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + seg * .6); g.gain.linearRampToValueAtTime(.0001, t + seg + .6); o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + seg + .7); o.onended = () => g.disconnect();
  },
  vaiar(v) { // coro de "uuuh" contra o adversário (gravação de vaia ou vozes graves, chiado e assobios). v de 0 a 1
    if (!ctx || !ligado) return;
    if (!vaia) { if (v < .05) return; const c = abrir(); if (!c) return;
      if (AM.vaia) { const g = c.createGain(), f = c.createBiquadFilter(), s = c.createBufferSource(); s.buffer = AM.vaia; s.loop = true; g.gain.value = .0001; f.type = 'lowpass'; f.frequency.value = 1800; s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime, Math.random() * AM.vaia.duration); vaia = { g, vs: [s], f, am: true }; }
      else { const g = c.createGain(), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), n = c.createBufferSource(), fn = c.createBiquadFilter(), gn = c.createGain(), l = c.createOscillator(), lg = c.createGain(), vs = []; g.gain.value = .0001; f.type = 'bandpass'; f.frequency.value = 330; f.Q.value = 1.6; f2.type = 'lowpass'; f2.frequency.value = 760; l.frequency.value = 4.6; lg.gain.value = 3.2; l.connect(lg); for (const h of [146, 153, 163, 171, 184, 205]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; lg.connect(o.frequency); o.connect(f); o.start(); vs.push(o); } n.buffer = ruido; n.loop = true; fn.type = 'bandpass'; fn.frequency.value = 390; fn.Q.value = 1.1; gn.gain.value = 1.5; n.connect(fn).connect(gn).connect(f2); f.connect(f2).connect(g).connect(c.destination); n.start(); l.start(); vs.push(n, l); vaia = { g, vs, f }; } }
    const t = ctx.currentTime; if (vaia.am) { vaia.g.gain.setTargetAtTime(v < .05 ? .0001 : .06 + v * v * .34, t, .25); vaia.f.frequency.setTargetAtTime(1200 + v * 2400, t, .3); }
    else { vaia.g.gain.setTargetAtTime(v < .05 ? .0001 : .015 + v * v * .15, t, .18); vaia.f.frequency.setTargetAtTime(290 + v * 110, t, .3); }
    if (v > .55 && Math.random() < .035) { const o = ctx.createOscillator(), g = ctx.createGain(), a = 2100 + Math.random() * 900; o.frequency.setValueAtTime(a, t); o.frequency.linearRampToValueAtTime(a * 1.18, t + .16); o.frequency.linearRampToValueAtTime(a * .9, t + .5); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.012 * v, t + .06); g.gain.linearRampToValueAtTime(.0001, t + .55); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .6); }
  },
  bip() { const c = abrir(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.value = 740; g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.0001, t + .12); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .14); },
  apito,
  gol() { // a rede estufa e o estádio explode
    if (AM.gol) { const c = abrir(); if (!c) return; tocar('rede', .8, varia()); tocar('gol', .5, varia(), c.currentTime + .05); sopro(650, .6, .22, .3, 4.5); if (ganho) { ganho.gain.cancelScheduledValues(c.currentTime); ganho.gain.setTargetAtTime(volTorcida(1) * 1.15, c.currentTime + .3, .4); ganho.gain.setTargetAtTime(volTorcida(emo), c.currentTime + 6, 1.5); } return; }
    sopro(650, .6, .5, .15, 4); sopro(1100, .8, .22, .3, 3.2);
  },
  uuh() { if (tocar('uuh', .33, varia())) return; sopro(420, 1.2, .3, .2, 1.4); coro(1.7); },
  trave() { // bola na trave: o ferro vibra
    if (tocar('trave', .9, varia())) { tocar('uuh', .28, varia(), ctx.currentTime + .15); return; }
    const c = abrir(); if (!c) return; const t = c.currentTime; for (const [fq, v, d] of [[1180, .07, .9], [1765, .04, .6], [2950, .02, .35]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = fq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .05); } sopro(180, 1, .4, .004, .1);
  },
  batida(f) { // lataria amassando: pancada grave, ferro e vidro. f de 0 a 1
    const c = abrir(); if (!c) return; const t = c.currentTime; tum && sopro(95, .8, .5 + f * .5, .01, .3 + f * .25); sopro(900, .7, .12 + f * .25, .005, .2 + f * .3); if (f > .35) { sopro(4200, 1.4, .06 + f * .12, .01, .5 + f * .4); for (const [q, v] of [[310, .06], [523, .04], [1240, .025]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(q, t); o.frequency.exponentialRampToValueAtTime(q * .6, t + .3); g.gain.setValueAtTime(v * f, t); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .4); } }
  },
  agua(f) { const c = abrir(); if (!c) return; sopro(1500, .6, .1 + f * .22, .02, .25 + f * .45); sopro(420, .8, .08 + f * .2, .02, .2 + f * .3); }, // mergulho e braçadas
  buzina() { const c = abrir(); if (!c) return; const t = c.currentTime; for (const q of [392, 494]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = q; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.025, t + .02); g.gain.setValueAtTime(.025, t + .32); g.gain.linearRampToValueAtTime(.0001, t + .38); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .4); } },
  chute(forca) { // batida na bola: três gravações sorteadas, mais forte no chute que no passe
    const n = ['chute1', 'chute2', 'chute3'].filter(k => AM[k]); if (n.length) { const k = n[Math.floor(Math.random() * n.length)], f = forca === undefined ? .8 : forca; tocar(k, (k === 'chute1' ? .9 : .5) * (.55 + .45 * f), varia() * (1.08 - .12 * f)); return; }
    sopro(140, 1, .7, .005, .12);
  },
  fanfarra(n, vol) { // melodia curta, diferente para cada número
    const c = abrir(); if (!c) return; const E = [0, 2, 4, 7, 9, 12, 14, 16], base = 196 * Math.pow(2, (n * 5 % 12) / 12), ritmo = [[1, 1, 2, 1, 1, 4], [2, 1, 1, 2, 2, 4], [1, 1, 1, 1, 2, 4], [3, 1, 2, 2, 4], [1, 2, 1, 2, 4], [2, 2, 1, 1, 1, 5]][n % 6]; let t = c.currentTime + .03;
    ritmo.forEach((d, i) => { const ult = i === ritmo.length - 1, nota = ult ? E[5] : E[(n * 3 + i * (1 + n % 4)) % 6], dur = d * .13; for (const [m, v] of [[1, .07], [1.5, .035], [2, .03]]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1700; o.frequency.value = base * m * Math.pow(2, nota / 12); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * (vol || 1), t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur * (ult ? 2.2 : 1.05)); o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + dur * 2.3 + .05); } t += dur; });
  },
  ambiente(v) {
    if (!v) { pararVaia(); pararCanto(); puxada = 0; if (raiz.WFM.Musica && raiz.WFM.Musica.batuque) raiz.WFM.Musica.batuque(0); if (torcida) { try { torcida.stop(); } catch (e) { /* já parou */ } torcida = ganho = filtro = null; } clearInterval(bumbo); bumbo = null; return; }
    const c = abrir(); if (!c || torcida) return; const f = c.createBiquadFilter(), g = c.createGain(); filtro = f; ganho = g; clearInterval(bumbo); bumbo = setInterval(bateria, 2400); f.connect(g).connect(c.destination);
    if (AM.torcida) { torcida = c.createBufferSource(); torcida.buffer = AM.torcida; torcida.loop = true; torcida.am = true; f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = corteTorcida(emo); g.gain.value = volTorcida(emo); torcida.connect(f); torcida.start(c.currentTime, Math.random() * AM.torcida.duration); return; }
    torcida = c.createBufferSource(); torcida.buffer = ruido; torcida.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .5; g.gain.value = .045; torcida.connect(f); torcida.start();
  }
};
raiz.WFM.Som = Som;
})(window);
