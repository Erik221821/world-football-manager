/* Sons gerados pelo próprio jogo (Web Audio). Nenhum arquivo de áudio externo. */
(function (raiz) {
'use strict';
let ctx = null, ruido = null, torcida = null, ganho = null, filtro = null, bumbo = null, emo = .3, batida = 0, ligado = true;
function abrir() {
  if (!ligado) return null;
  try {
    if (!ctx) {
      ctx = new (raiz.AudioContext || raiz.webkitAudioContext)(); ruido = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const d = ruido.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { u = u * .96 + (Math.random() * 2 - 1) * .04; d[i] = u * 5; }
    }
    if (ctx.state === 'suspended') ctx.resume(); return ctx;
  } catch (e) { return null; }
}
function sopro(freq, q, vol, ini, dur) { // ruído filtrado
  const c = abrir(); if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = ruido; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + ini); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(c.destination); s.start(); s.stop(t + dur + .1);
}
function apito(n) { const c = abrir(); if (!c) return; for (let i = 0; i < (n || 1); i++) { const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(), t = c.currentTime + i * .38, d = i === (n || 1) - 1 ? .5 : .22; o.frequency.value = 2350; m.frequency.value = 38; mg.gain.value = 130; m.connect(mg).connect(o.frequency); g.gain.setValueAtTime(.05, t); g.gain.setValueAtTime(.05, t + d); g.gain.linearRampToValueAtTime(0, t + d + .05); o.connect(g).connect(c.destination); o.start(t); m.start(t); o.stop(t + d + .1); m.stop(t + d + .1); } }
function coro(dur) { // "uhhh" de milhares de vozes: sobe junto e desce decepcionado
  const c = abrir(); if (!c) return; const t = c.currentTime, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(900, t + .35); f.frequency.linearRampToValueAtTime(380, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + .18); g.gain.linearRampToValueAtTime(.035, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur); f.connect(g).connect(c.destination);
  for (const h of [138, 147, 156, 165, 176, 196, 208, 233]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(h, t); o.frequency.linearRampToValueAtTime(h * 1.12, t + .3); o.frequency.linearRampToValueAtTime(h * .86, t + dur); o.connect(f); o.start(t); o.stop(t + dur + .05); }
}
const PADRAO = [0, .42, .84, 1.06, 1.28]; // tum, tum, tum-tum-tum
function tum(t, v) { const c = abrir(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(48, t + .14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .22); }
let vaia = null; const pararVaia = () => { if (!vaia) return; try { vaia.vs.forEach(o => o.stop()); vaia.g.disconnect(); } catch (e) { /* já parou */ } vaia = null; };
let cantos = null, calado = 0; // cantos = { CASA: semente, FORA: semente }: cada torcida tem a sua melodia
function bateria() { // a torcida organizada puxa o bumbo quando o time ataca
  if (torcida && cantos && --calado <= 0 && raiz.WFM.Musica && Math.random() < .3 + emo * .5) { const fora = Math.random() < .12 + cantos.peso * .3; calado = Math.ceil(raiz.WFM.Musica.canto(fora ? cantos.FORA : cantos.CASA, (fora ? .35 + cantos.peso * .4 : .7) * (.6 + emo * .6)) / 2.4) + 3; return; }
  if (calado > 3) return; if (!torcida || (emo < .42 && ++batida % 4)) return; const c = abrir(); if (!c) return;
  for (const a of PADRAO) tum(c.currentTime + .05 + a, .05 + emo * .12);
}
const Som = {
  contexto: abrir, ligado: () => ligado, ruidoBranco: () => ruido, bumbo: tum, torcidas(v) { cantos = v; calado = 2; }, // v = { CASA, FORA, peso } ou null
  empolgar(v) { emo = v; if (ganho && ctx) { ganho.gain.setTargetAtTime(.028 + v * v * .15, ctx.currentTime, .25); if (filtro) filtro.frequency.setTargetAtTime(430 + v * 420, ctx.currentTime, .4); } }, // no perigo a torcida fica mais alta e mais aguda
  ligar(v) { ligado = v; if (!v) { Som.ambiente(false); if (raiz.WFM.Musica) raiz.WFM.Musica.parar(); } },
  sirene(seg) { // sirene da escolta chegando
    const c = abrir(); if (!c) return; const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; for (let i = 0; i < seg * 1.6; i++) { o.frequency.setValueAtTime(620, t + i / 1.6); o.frequency.linearRampToValueAtTime(1080, t + (i + .5) / 1.6); o.frequency.linearRampToValueAtTime(620, t + (i + 1) / 1.6); } f.type = 'lowpass'; f.frequency.value = 2200; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + seg * .6); g.gain.linearRampToValueAtTime(.0001, t + seg + .6); o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + seg + .7); o.onended = () => g.disconnect();
  },
  vaiar(v) { // coro de "uuuh" contra o adversário: vozes graves, chiado e assobios. v de 0 a 1
    if (!ctx || !ligado) return; if (!vaia) { if (v < .05) return; const c = abrir(); if (!c) return; const g = c.createGain(), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), n = c.createBufferSource(), fn = c.createBiquadFilter(), gn = c.createGain(), l = c.createOscillator(), lg = c.createGain(), vs = []; g.gain.value = .0001; f.type = 'bandpass'; f.frequency.value = 330; f.Q.value = 1.6; f2.type = 'lowpass'; f2.frequency.value = 760; l.frequency.value = 4.6; lg.gain.value = 3.2; l.connect(lg); for (const h of [146, 153, 163, 171, 184, 205]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; lg.connect(o.frequency); o.connect(f); o.start(); vs.push(o); } n.buffer = ruido; n.loop = true; fn.type = 'bandpass'; fn.frequency.value = 390; fn.Q.value = 1.1; gn.gain.value = 1.5; n.connect(fn).connect(gn).connect(f2); f.connect(f2).connect(g).connect(c.destination); n.start(); l.start(); vs.push(n, l); vaia = { g, vs, f }; }
    const t = ctx.currentTime; vaia.g.gain.setTargetAtTime(v < .05 ? .0001 : .015 + v * v * .15, t, .18); vaia.f.frequency.setTargetAtTime(290 + v * 110, t, .3);
    if (v > .55 && Math.random() < .035) { const o = ctx.createOscillator(), g = ctx.createGain(), a = 2100 + Math.random() * 900; o.frequency.setValueAtTime(a, t); o.frequency.linearRampToValueAtTime(a * 1.18, t + .16); o.frequency.linearRampToValueAtTime(a * .9, t + .5); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.012 * v, t + .06); g.gain.linearRampToValueAtTime(.0001, t + .55); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .6); }
  },
  bip() { const c = abrir(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.value = 740; g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.0001, t + .12); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .14); },
  apito, gol() { sopro(650, .6, .5, .15, 4); sopro(1100, .8, .22, .3, 3.2); }, uuh() { sopro(420, 1.2, .3, .2, 1.4); coro(1.7); }, trave() { // bola na trave: o ferro vibra
    const c = abrir(); if (!c) return; const t = c.currentTime; for (const [fq, v, d] of [[1180, .07, .9], [1765, .04, .6], [2950, .02, .35]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = fq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .05); } sopro(180, 1, .4, .004, .1);
  }, chute() { sopro(140, 1, .7, .005, .12); },
  fanfarra(n, vol) { // melodia curta, diferente para cada número
    const c = abrir(); if (!c) return; const E = [0, 2, 4, 7, 9, 12, 14, 16], base = 196 * Math.pow(2, (n * 5 % 12) / 12), ritmo = [[1, 1, 2, 1, 1, 4], [2, 1, 1, 2, 2, 4], [1, 1, 1, 1, 2, 4], [3, 1, 2, 2, 4], [1, 2, 1, 2, 4], [2, 2, 1, 1, 1, 5]][n % 6]; let t = c.currentTime + .03;
    ritmo.forEach((d, i) => { const ult = i === ritmo.length - 1, nota = ult ? E[5] : E[(n * 3 + i * (1 + n % 4)) % 6], dur = d * .13; for (const [m, v] of [[1, .07], [1.5, .035], [2, .03]]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1700; o.frequency.value = base * m * Math.pow(2, nota / 12); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * (vol || 1), t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur * (ult ? 2.2 : 1.05)); o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + dur * 2.3 + .05); } t += dur; });
  },
  ambiente(v) {
    if (!v) { pararVaia(); if (torcida) { try { torcida.stop(); } catch (e) { /* já parou */ } torcida = ganho = filtro = null; } clearInterval(bumbo); bumbo = null; return; }
    const c = abrir(); if (!c || torcida) return; const f = c.createBiquadFilter(), g = c.createGain(); torcida = c.createBufferSource(); torcida.buffer = ruido; torcida.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .5; g.gain.value = .045; ganho = g; clearInterval(bumbo); bumbo = setInterval(bateria, 2400); filtro = f; torcida.connect(f).connect(g).connect(c.destination); torcida.start();
  }
};
raiz.WFM.Som = Som;
})(window);
