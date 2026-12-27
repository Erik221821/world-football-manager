/* DIREÇÃO DE CENA: a parte que toda cena de cinema repete, num lugar só.
   WF.Direcao.rodar({ t, sobre, titulo, cls, opcoes, marcas, dur, roteiro(D), palco(E, D), fim(resposta) })
     roteiro: o que é dito e quando. D.em(seg, fn) · D.pede(seg, opções, fn) para o tempo até a pessoa escolher · D.pe(html) · D.lado(html) · D.toca(som)
     palco: monta o cenário em E (classe Palco) e devolve quadro(q, dt, tv). q = tempo da cena, para na escolha; tv = tempo corrido
     marcas: os momentos que o botão Pular visita, um por toque (a revelação nunca se perde); depois da última, o botão fecha.
   Câmera: E.filma([[começa, acaba, de, até, para, atéPara, fov, balanço, emPé]...], q, tv). Luz: E.clima({ h, c: [força, cor, de, para], e: [força, cor, de] }), E.brilho(...), E.facho(...).
   As luzes são sempre as três do estúdio (js/assinatura.js), só mudando força, cor e lugar: outra quantidade de luzes faria a placa de vídeo
   compilar tudo de novo na primeira vez, o que trava muitos segundos em aparelho fraco. Clarão e facho são desenhados.
   Trilha: coração, nota grave e pancada feitos na hora, só com o som ligado. A tela abre preta com o título enquanto tudo é montado,
   aparelho lento baixa a definição sozinho e, sem 3D ou com "menos movimento", ficam os textos e as escolhas. Ao fechar, solta a memória. */
(function (W) {
'use strict';
const WF = W.WFM, T = W.THREE, B3 = WF && WF.Estudio3D, L3D = WF && WF.Lugar3D; if (!T || !B3 || !L3D) return;
const V = WF.Visual, M = WF.Motor, Som = WF.Som, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), mix = (a, b, f) => a + (b - a) * f, suave = (a, b, x) => { x = M.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, calmo = () => !!(W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

class Palco extends L3D.Lugar {
  cenario(t, o) { super.cenario(t, o); this.corte = -1; }
  brilho(w, h, cor, x, y, z, forca) { const m = this.placa(w, h, this.textura(128, 128, q => { const g = q.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); }), x, y, z, { vaza: 1 }); Object.assign(m.material, { blending: T.AdditiveBlending, depthWrite: false, opacity: forca === undefined ? 1 : forca, fog: false }); return m; }
  facho(l, h, cor, forca) { // facho de holofote de mentira: coluna de luz e a mancha no chão; mude .position.x e .userData.forca(v)
    const g = new T.Group(), a = this.brilho(l, h, cor, 0, h * .42, -.25, forca), b = this.brilho(l * 1.5, l * .9, cor, 0, .02, 0, forca); b.rotation.x = -Math.PI / 2; this.s.remove(a, b); g.add(a, b); g.userData.forca = v => { a.material.opacity = v; b.material.opacity = v * 1.4; g.visible = v > .01; }; this.s.add(g); return g;
  }
  clima(o) { // h: luz geral · c: luz principal, com sombra · e: luz de enchimento
    const L = this.luzes3 = this.luzes3 || this.s.children.filter(x => x.isLight), [h, c, e] = [L.find(x => x.isHemisphereLight), ...L.filter(x => x.isDirectionalLight)], poe = (l, v) => { if (!l || !v) return; l.intensity = v[0]; if (v[1] && l.corN !== v[1]) { l.corN = v[1]; l.color.set(v[1]); } if (v[3]) { l.target.position.set(...v[3]); if (!l.target.parent) this.s.add(l.target); } if (v[2]) l.position.set(...v[2]).add(l.target.position); }; if (o.h !== undefined) h.intensity = o.h; poe(c, o.c); poe(e, o.e);
  }
  naMao(a, m, y) { const b = this.bonecos.get(a.id), c = b && b.cotovelos && b.cotovelos[1]; if (c && m.parent !== c) { c.add(m); m.position.set(.02, y === undefined ? -.33 : y, 0); } } // prende um objeto na mão direita
  acao(a, k) { if (a.acao !== k) { a.acao = k; a.ta = 0; } }
  papel(n, cores) { // papel picado da comemoração: nasce de uma vez e cai
    const p = new Float32Array(n * 3), c = new Float32Array(n * 3), v = this.pv = new Float32Array(n * 3), cor = new T.Color(); for (let i = 0; i < n; i++) { cor.set(cores[i % cores.length]); c.set([cor.r, cor.g, cor.b], i * 3); v.set([(M.hash(i, 'px') % 100 - 50) / 11, 3 + M.hash(i, 'py') % 100 / 45, (M.hash(i, 'pz') % 100 - 50) / 24], i * 3); }
    const g = this.guardar(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); this.pp = new T.Points(g, this.guardar(new T.PointsMaterial({ size: .07, vertexColors: true, fog: false }))); this.pp.frustumCulled = false; this.pp.visible = false; this.s.add(this.pp);
  }
  cai(t, x, z) { const f = this.pp, v = this.pv; if (!f) return; f.visible = t >= 0 && t < 9; if (!f.visible) return; const p = f.geometry.attributes.position, a = p.array; for (let i = 0; i < a.length; i += 3) { a[i] = x + v[i] * Math.min(1, t * 1.6) + Math.sin(t * 2 + i) * .12; a[i + 1] = Math.max(.02, v[i + 1] + .8 - t * (.62 + i % 7 * .06)); a[i + 2] = z + v[i + 2]; } p.needsUpdate = true; }
  mira(de, para, fov, pe) { // em pé, no celular, abre a lente e sobe o assunto para o texto caber embaixo
    const alto = this.cam.aspect < 1; if (alto && pe) { de = pe.de || de; para = pe.para || para; fov = pe.fov || fov; } const f = fov * (alto ? 1.4 : 1); this.cam.position.set(...de); this.foco.set(...para); this.cam.fov = f; if (alto) { const l = 100 * this.cam.aspect; this.cam.setViewOffset(l, 100, 0, 9, l, 100); } else if (this.cam.view) this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); this.cam.lookAt(this.foco);
  }
  filma(L, q, tv) { // lista de planos: corte seco entre um e outro, movimento macio dentro de cada um e um leve balanço de câmera na mão
    let i = 0; while (i < L.length - 1 && q >= L[i + 1][0]) i++; const [a, b, de, ate, para, atePara, fov, bal, pe] = L[i], f = suave(a, b, q), s = bal === undefined ? .012 : bal, x = Math.sin(tv * 1.3) * s + Math.sin(tv * 2.9 + 1) * s * .4, y = Math.sin(tv * 1.7 + 2) * s * .7, m = (u, v) => v ? u.map((k, n) => mix(k, v[n], f)) : u.slice(), d = m(de, ate), p = m(para, atePara); d[0] += x; d[1] += y; p[0] += x * .5; p[1] += y * .5; this.mira(d, p, fov, pe); return this.corte = i;
  }
}

// ---------- trilha: tudo sintetizado, num volume só, que fecha junto com a cena ----------
function Trilha(liga) {
  let g = null, vs = [], prox = 0; const c = () => liga && Som && Som.ligado() ? Som.contexto() : null, mestre = x => { if (!g) { g = x.createGain(); g.gain.value = 1; g.connect(x.destination); } return g; };
  const nota = (x, tipo, f0, f1, v, t, d) => { const o = x.createOscillator(), a = x.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(mestre(x)); o.start(t); o.stop(t + d + .05); };
  return {
    bate(forca) { const x = c(); if (!x) return; const t = x.currentTime + .02; nota(x, 'sine', 78, 42, .34 * forca, t, .17); nota(x, 'sine', 66, 38, .24 * forca, t + .2, .19); }, // tum-tum
    pulso(dt, bpm, forca) { if (!bpm) { prox = 0; return; } if ((prox -= dt) <= 0) { prox = 60 / bpm; this.bate(forca || .8); } },
    grave(v) { const x = c(); if (!x) return; if (!vs.length && v > 0) { const a = x.createGain(), f = x.createBiquadFilter(); a.gain.value = .0001; f.type = 'lowpass'; f.frequency.value = 170; f.connect(a).connect(mestre(x)); for (const h of [55, 55.4, 82.5]) { const o = x.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(); vs.push(o); } vs.a = a; vs.f = f; } if (vs.a) { vs.a.gain.setTargetAtTime(Math.max(.0001, v * .085), x.currentTime, .5); vs.f.frequency.setTargetAtTime(130 + v * 330, x.currentTime, .6); } },
    tique() { const x = c(); if (x) nota(x, 'square', 1900, 1500, .022, x.currentTime + .01, .035); },
    golpe(bom) { const x = c(); if (!x) return; const t = x.currentTime + .01; nota(x, 'sine', 120, 32, .5, t, .8); if (bom !== undefined) for (const h of bom ? [262, 330, 392, 523] : [147, 175, 208]) nota(x, 'triangle', h, h * (bom ? 1 : .97), .07, t + .04, bom ? 1.5 : 1.9); },
    fecha() { if (!g) return; const x = g.context, a = g; g = null; try { a.gain.setTargetAtTime(.0001, x.currentTime, .08); vs.forEach(o => o.stop(x.currentTime + .5)); } catch (e) { /* já parou */ } vs = []; setTimeout(() => a.disconnect(), 700); }
  };
}

let atual = null;
function rodar(o) {
  if (atual) atual.sair(true); const t = o.t, op = o.opcoes || {}, som = op.som !== false, el = document.createElement('div'), $ = s => el.querySelector(s), marcas = (o.marcas || []).slice(), cenas = []; let E = null, quadro = null, vivo = true, tt = 0, tv = 0, espera = null, resposta = null, parado = false, mudo = false, montado = false, ult = performance.now(), nq = 0, ritmo = 0, corta = 0, flash = 0;
  el.className = 'assina cn ' + (o.cls || ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.titulo); el.style.setProperty('--c1', t.cor); el.style.setProperty('--c2', t.cor2); el.style.setProperty('--ct', V.contraste(t.cor));
  el.innerHTML = `<div class="as-3d"></div><div class="cn-lente"></div><div class="as-flash"></div><div class="cn-barra"></div><div class="cn-barra b"></div><div class="cn-lado"></div><div class="cn-pe" aria-live="polite"></div><div class="cn-preto"><div>${V.escudo(t, 74)}<small>${esc(o.sobre)}</small><b>${esc(o.titulo)}</b></div></div><div class="as-topo">${V.escudo(t, 34)}<span><small>${esc(o.sobre)}</small><b>${esc(o.titulo)}</b></span></div><button type="button" class="btn">Pular</button>`; document.body.appendChild(el);
  const b = $(':scope > .btn'), Mu = WF.Musica, tocava = som && Mu && op.musica; if (tocava) Mu.parar(); const trilha = Trilha(som);
  const D = {
    el, trilha, vai: s => anda(s), em(seg, fn) { cenas.push([seg, fn]); cenas.sort((x, y) => x[0] - y[0]); }, toca(k, ...a) { if (som && !mudo && Som && Som[k]) Som[k](...a); }, golpe(bom) { if (!mudo) trilha.golpe(bom); }, flash(v) { if (!mudo) flash = v; },
    pe(h) { const p = $('.cn-pe'); p.innerHTML = h; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); }, lado(h) { $('.cn-lado').innerHTML = h; }, fala(quem, txt) { D.pe(`<p class="papo3-fala"><b>${esc(quem)}</b>${esc(txt)}</p>`); }, carta(cls, ico, tit, txt, mais) { D.pe(`<div class="cn-carta ${cls}"><i aria-hidden="true">${ico}</i><div><strong>${esc(tit)}</strong><p>${esc(txt)}</p>${mais || ''}</div></div>`); },
    pede(seg, faz) { D.em(seg, () => { const x = faz(); if (!x) return; espera = x; D.pe(`${x.fala ? `<p class="papo3-fala"><b>${esc(x.quem || '')}</b>${esc(x.fala)}</p>` : ''}<div class="papo3-ops">${x.ops.map(y => `<button type="button" data-k="${esc(y.k)}"${y.pode === false ? ' disabled' : ''}><b>${y.ico} ${esc(y.nome)}</b><span>${esc(y.txt)}</span></button>`).join('')}</div>`); el.querySelectorAll('[data-k]').forEach(q => { q.onclick = () => escolher(q.dataset.k); }); const p = $('.papo3-ops button:not([disabled])'); if (p && montado) p.focus({ preventScroll: true }); }); }
  };
  const rotula = () => { const falta = marcas.some(m => m > tt + .05); b.textContent = espera ? espera.deixa || 'Sair sem escolher' : falta ? 'Pular' : 'Continuar'; b.classList.toggle('ouro', !espera && !falta); el.classList.toggle('fim', !espera && !falta); };
  function anda(ate) { while (cenas.length && cenas[0][0] <= ate + 1e-6 && !espera) { const [s, fn] = cenas.shift(); mudo = ate - s > .4; tt = Math.max(tt, s); fn(); mudo = false; } if (!espera) tt = Math.max(tt, Math.min(ate, o.dur)); rotula(); }
  function escolher(k) { if (!espera) return; const x = espera; espera = null; $('.cn-pe').innerHTML = ''; resposta = k; x.faz(k); rotula(); b.focus({ preventScroll: true }); if (!E) anda(proxima() || o.dur); }
  const proxima = () => marcas.find(m => m > tt + .05), toque = () => { const m = !espera && proxima(); if (m) anda(m); else sair(); }, tecla = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); toque(); } else if (/^Arrow|^ $|^Enter$/.test(e.key)) e.stopPropagation(); };
  function solta() { if (E) { try { E.fechar(); } catch (e) { /* já fechou */ } E.gente = []; E.anda = []; E = null; } quadro = null; }
  function sair(sem) { if (!vivo) return; vivo = false; document.removeEventListener('keydown', tecla, true); trilha.fecha(); solta(); el.remove(); if (atual === h) atual = null; if (tocava) Mu.tocar(); if (sem !== true && o.fim) o.fim(resposta); }
  const sem3d = () => { solta(); el.classList.add('sem3d'); $('.cn-preto').classList.add('foi'); if (!espera && marcas.length && tt < marcas[0]) anda(marcas[0]); };
  function pinta(dt) { flash = Math.max(0, flash - dt * 4); $('.as-flash').style.opacity = (flash * .5).toFixed(3); if (!quadro) return; const r = quadro(tt, dt, tv) || {}; for (const a of E.gente) a.ta += dt; for (const f of E.anda) f(dt, tv); E.cena(r.gente || E.gente, dt); return r; }
  function monta() {
    if (!vivo) return; const t0 = performance.now(); if (calmo()) { montado = true; return sem3d(); }
    try { E = new Palco($('.as-3d'), { time: o.marca ? { ...t, patro: { camisa: o.marca } } : t, daltonico: op.daltonico }); quadro = o.palco(E, D); const r = E.r, desenha = r.render; r.render = () => {}; for (const m of marcas) quadro(m, 0, 0); quadro(tt, 0, tv); E.cena(E.gente, 0); r.render = desenha; for (const q of E.bonecos.values()) q.raiz.visible = true; } catch (e) { console.warn('A cena não abriu em 3D:', e.message); montado = true; return sem3d(); } // passa pelos momentos no escuro: o que é pesado é montado aqui, sem travar depois
    const pronta = () => { if (!vivo || montado || !E) return; try { pinta(0); } catch (e) { console.warn('A cena não abriu em 3D:', e.message); montado = true; return sem3d(); } h.montou = Math.round(performance.now() - t0); montado = true; ult = performance.now(); setTimeout(() => { if (vivo) $('.cn-preto').classList.add('foi'); }, Math.max(60, 900 - h.montou)); };
    h.armou = Math.round(performance.now() - t0); const mats = E.r.compile(E.s, E.cam), PR = E.r.properties, falta = () => { if (!vivo || !E) return; let n = 0; if (mats && mats.forEach && PR) mats.forEach(m => { const p = PR.get(m).currentProgram; if (p && p.isReady && !p.isReady()) n++; }); n && performance.now() - t0 < 14000 ? setTimeout(falta, 30) : pronta(); }; falta(); // a placa de vídeo prepara os materiais em paralelo, com o título na tela e sem congelar o aparelho
  }
  const h = atual = { el, sair, escolher, ir: anda, pausa(v) { parado = v; }, passo(dt) { tv += dt; if (!espera) anda(tt + dt); pinta(dt); }, get E() { return E; }, montou: 0, estado: () => ({ tt: +tt.toFixed(2), espera: !!espera, resposta, montou: h.montou, armou: h.armou, chamadas: E ? E.r.info.render.calls : 0, triangulos: E ? E.r.info.render.triangles : 0, ritmo: Math.round(ritmo), corta }) };
  b.onclick = toque; document.addEventListener('keydown', tecla, true); b.focus({ preventScroll: true }); o.roteiro(D); rotula(); requestAnimationFrame(() => requestAnimationFrame(monta));
  requestAnimationFrame(function laco(agora) {
    if (!vivo) return; if (!el.isConnected) return sair(true); requestAnimationFrame(laco); if (!montado || agora - ult < 15) return; const real = agora - ult, dt = M.clamp(real / 1000, 0, .1); ult = agora; if (parado || document.hidden || !E) return;
    if (real < 900 && ++nq > 8) { ritmo = ritmo ? ritmo * .9 + real * .1 : real; if (nq > 40 && ritmo > 42 && corta < 2) { corta++; nq = 9; E.r.setPixelRatio(corta === 1 ? Math.min(1, W.devicePixelRatio || 1) * .85 : .6); if (corta === 2) E.s.traverse(x => { if (x.isLight) x.castShadow = false; }); E.medir(); } } // lento: menos definição, a cena não engasga
    tv += dt; if (!espera) anda(tt + dt); try { const r = pinta(dt) || {}; trilha.pulso(dt, r.pulso, r.forca); if (r.grave !== undefined && r.grave !== h.grave) trilha.grave(h.grave = r.grave); } catch (e) { console.warn('A cena parou:', e); sem3d(); }
  });
  return h;
}
WF.Direcao = { rodar, Palco, suave, mix, esc, calmo, get atual() { return atual; } };
})(window);
