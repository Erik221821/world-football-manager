/* LISO: o 3D abre e muda de cena sem congelar a tela. Vem logo depois do three.min.js, antes de tudo que desenha em 3D.
   Causa das travadas: na primeira vez que um material aparece, a placa de vídeo precisa montar o "programa" dele. O Three.js pede o
   programa e, na mesma hora, para o jogo inteiro até ele ficar pronto (de 0,2 s a 15 s no estádio, com tudo congelado).
   Aqui o pedido é feito do mesmo jeito, mas o jogo não espera parado: a peça que ainda não está pronta fica fora do desenho e entra
   assim que a placa avisa. No primeiro quadro de cada tela, a imagem só aparece quando tudo ficou pronto (nada de cidade pela metade).
     r.liso.pronta          a primeira imagem inteira desta tela já saiu?
     r.liso.faltam          quantos programas ainda estão sendo montados
     WF.Liso.esperando(r)   true antes da primeira imagem: cenas com relógio seguram o tempo (dt = 0) em vez de passar sem ninguém ver
     WF.Liso.recomeca(r)    outro lugar com a mesma placa (entrar numa casa): espera ficar inteiro de novo
     r.liso.forca = true    desenha mesmo esperando (aquecimento do que está escondido)
     WF.Liso.preparar(...)  troca de qualidade sem parar o jogo: os programas do jeito novo ficam prontos antes
     WF.Liso.completo(r, cena, câmera)  promessa: tudo pronto (para tirar foto da tela logo depois de desenhar)
   Só vale para desenho na tela (ou no alvo dos efeitos de tela). Reflexo, ambiente e outros desenhos guardados continuam como antes.
   Navegador sem montagem em paralelo: nada muda. Apagar este arquivo volta ao comportamento antigo, sem quebrar nada. */
(function (W) {
'use strict';
const T = W.THREE, WF = W.WFM = W.WFM || {}; if (!T || !T.WebGLRenderer || T.WebGLRenderer.liso) return;
const LIMITE = 12000; // passou disso, desenha do jeito antigo
const Base = T.WebGLRenderer, agora = () => performance.now();

function tipo(mat, obj, geo, alvo) { // o que, além do material, faz o programa ser outro
  const c = geo.attributes && geo.attributes.color;
  return (obj.isInstancedMesh ? 1 : 0) | (obj.instanceColor ? 2 : 0) | (obj.isSkinnedMesh ? 4 : 0) | (c && c.itemSize === 4 ? 8 : 0) | (geo.morphAttributes && geo.morphAttributes.position ? 16 : 0) | (alvo ? 32 : 0) | mat.side << 6;
}
const todos = new Set(); // cada tela 3D aberta (o menu pode ter duas): a placa é uma só, então quem ainda não apareceu espera a outra terminar de montar
function ligar(r) {
  const L = r.liso = { pronta: true, faltam: 0, fim: 0, forca: false, cerca: null }; let temPar = false; try { temPar = r.capabilities.isWebGL2 && !!r.getContext().getExtension('KHR_parallel_shader_compile'); } catch (e) { /* sem a extensão */ }
  if (!temPar) return; L.pronta = false; L.pediu = 0; todos.add(L); const outros = () => { for (const x of todos) if (x !== L && x.faltam > 0 && agora() - x.pediu < LIMITE) return true; return false; };
  const desenha0 = r.render, peca0 = r.renderBufferDirect, vistos = new WeakMap(), novos = [], espera = [], sombraRT = new T.WebGLRenderTarget(1, 1), cenas = new WeakSet(), semNevoa = new WeakMap();
  let ligado = false, alvo = null, pulou = 0, sombra = false;
  let avisoEl = null, avisoT = 0; // demorou mais de meio segundo numa tela grande: diz que está preparando, em vez de ficar tudo vazio
  const aviso = liga => { if (!liga) { clearTimeout(avisoT); avisoT = 0; if (avisoEl) avisoEl.remove(); avisoEl = null; return; } if (avisoT) return; avisoT = setTimeout(() => {
    const c = r.domElement, p = c.parentElement; if (L.pronta || !p || c.clientWidth < 300 || c.clientHeight < 220 || getComputedStyle(p).position === 'static') return; avisoEl = document.createElement('div'); avisoEl.setAttribute('role', 'status'); avisoEl.textContent = 'Preparando a cena…';
    avisoEl.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.6);color:#fff;padding:8px 16px;border-radius:20px;font:600 14px system-ui,sans-serif;pointer-events:none;white-space:nowrap'; c.after(avisoEl); }, 500); };
  // telas que param de desenhar quando nada mexe (menos movimento, aparelho lento): se ainda falta peça, desenha de novo por elas
  let guarda = 0, tUlt = 0, uCena = null, uCam = null, morta = false; const vigia = () => { guarda = 0; if (morta || !uCena || L.pronta && !espera.length) { uCena = uCam = null; return; } guarda = setTimeout(vigia, 250); if (agora() - tUlt < 400) return;
    const t = tUlt; requestAnimationFrame(() => requestAnimationFrame(() => { if (morta || tUlt !== t || !uCena) return; const so = r.shadowMap.needsUpdate; r.setRenderTarget(null); r.render(uCena, uCam); if (so) r.shadowMap.needsUpdate = true; })); }; // (dois quadros sem ninguém desenhar: parou mesmo, não é só a placa ocupada)
  // a primeira imagem inteira ainda faz a placa trabalhar muito (texturas, malhas): só mostra e solta o tempo quando ela acabou de desenhar
  const gl = r.getContext(); let tCerca = 0; const cercar = () => { if (L.cerca) gl.deleteSync(L.cerca); L.cerca = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!tCerca) tCerca = agora(); }, secou = () => { if (gl.isContextLost() || agora() - tCerca > 8000 || gl.getSyncParameter(L.cerca, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(L.cerca); L.cerca = null; tCerca = 0; return true; } return false; }, mostrar = () => { L.pronta = true; L.fim = agora(); r.domElement.style.visibility = ''; aviso(false); };
  L.recomeca = () => { L.pronta = false; };
  const esquece = e => { vistos.delete(e.target); };
  r.renderBufferDirect = function (cam, cena, geo, mat, obj, grupo) {
    if (L.so && (cena === null || !L.so.has(mat))) return;
    if (ligado) {
      let m = vistos.get(mat); if (!m) { vistos.set(mat, m = new Map()); mat.addEventListener('dispose', esquece); }
      const so = cena === null, k = tipo(mat, obj, geo, so || alvo) | (so ? 1024 | (mat.map ? 2048 : 0) | (mat.alphaMap ? 4096 : 0) : 0), e = m.get(k);
      if (e !== 1 || L.forca && !L.pronta && !L.cerca) { /* no aquecimento só descobre o que falta: usar um programa pronto com outros na fila também trava */ pulou++; if (so) sombra = true; if (e === undefined) { m.set(k, 0); novos.push({ mat, obj, so, m, k }); } return; }
    }
    return peca0.call(this, cam, cena, geo, mat, obj, grupo);
  };
  function pedir(cena, cam) { // manda montar de uma vez tudo que apareceu agora
    const lista = novos.splice(0), t = L.pediu = agora(), props = r.properties, volta = r.getRenderTarget();
    for (const so of [false, true]) {
      const q = lista.filter(n => n.so === so); if (!q.length) continue;
      let alvoC = cena; if (so) { alvoC = semNevoa.get(cena); if (!alvoC) semNevoa.set(cena, alvoC = Object.create(cena, { fog: { value: null, writable: true }, environment: { value: null, writable: true } })); r.setRenderTarget(sombraRT); } // na sombra o Three desenha sem névoa
      const faz = { traverseVisible() {}, traverse(f) { for (const n of q) { const lado = n.mat.side; if (n.k >> 6 & 3) n.mat.side = n.k >> 6 & 3; else n.mat.side = T.FrontSide; const um = n.mat.forceSinglePass; n.mat.forceSinglePass = true; try { f(Object.create(n.obj, { material: { value: n.mat } })); const p = props.get(n.mat).currentProgram; espera.push({ p, m: n.m, k: n.k, t, prazo: n.prazo || LIMITE }); } catch (e) { n.m.set(n.k, 1); } n.mat.side = lado; n.mat.forceSinglePass = um; } } };
      try { r.compile(faz, cam, alvoC); } catch (e) { for (const n of q) n.m.set(n.k, 1); }
      if (so) r.setRenderTarget(volta);
    }
  }
  // a placa ainda termina de montar no primeiro desenho: faz esse desenho num pontinho da tela, poucos materiais por vez, logo antes do quadro de verdade
  const esquentar = (so, cena, cam, noAlvo, muda, volta) => { const rt = r.getRenderTarget(), au = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate, ac = r.autoClear, st = r.getScissorTest(), sc = r.getScissor(new T.Vector4()), lg = ligado; ligado = false; L.so = so; if (muda) muda();
    try { r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; r.autoClear = false; r.setRenderTarget(noAlvo || null); r.setScissorTest(true); r.setScissor(0, 0, 1, 1); if (noAlvo) { noAlvo.scissorTest = true; noAlvo.scissor.set(0, 0, 1, 1); r.setRenderTarget(noAlvo); } desenha0.call(r, cena, cam); } catch (e) { /* monta na hora da troca */ }
    if (noAlvo) { noAlvo.scissorTest = false; noAlvo.scissor.set(0, 0, noAlvo.width, noAlvo.height); } L.so = null; if (volta) volta(); ligado = lg; r.setScissor(sc); r.setScissorTest(st); r.setRenderTarget(rt); r.autoClear = ac; r.shadowMap.autoUpdate = au; r.shadowMap.needsUpdate = nu; };
  // troca de qualidade no meio do jogo: muda a cena, pede os programas do jeito novo, desfaz e só troca de verdade quando estão prontos
  // Vai em pedaços, para a placa continuar desenhando o jogo enquanto monta. Devolve false se não terminou: aí a troca não deve ser feita.
  L.preparar = (cena, cam, noAlvo, muda, volta) => new Promise(ok => {
    const lista = [], jaFoi = new Map(), t0 = agora(); let meus = [], lote = null;
    try { cena.traverse(o => { const g = o.geometry; if (!g || !o.material) return; for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
      let m = vistos.get(mat); if (!m) { vistos.set(mat, m = new Map()); mat.addEventListener('dispose', esquece); } let q = jaFoi.get(mat); if (!q) jaFoi.set(mat, q = new Set());
      const base = tipo(mat, o, g, noAlvo), dois = mat.transparent && mat.side === T.DoubleSide && !mat.forceSinglePass; for (const k of dois ? [base & -193 | 64, base & -193] : [base]) if (!q.has(k)) { q.add(k); lista.push({ mat, obj: o, so: false, m, k, prazo: 60000 }); } } }); } catch (e) { return ok(false); }
    const passo = () => { if (morta) return; conferir(); if (agora() - t0 > 60000) return ok(false); meus = meus.filter(e => espera.includes(e)); if (meus.length || L.depois) return void setTimeout(passo, 50);
      if (lote) { const so = lote; lote = null; L.depois = () => esquentar(so, cena, cam, noAlvo, muda, volta); return void setTimeout(passo, 30); } if (!lista.length) return ok(true);
      const guardados = novos.splice(0), rt = r.getRenderTarget(), n0 = espera.length; const l = lista.splice(0, muda ? 8 : 6); lote = new Set(l.map(n => n.mat)); novos.push(...l); if (muda) muda(); r.setRenderTarget(noAlvo || null); try { pedir(cena, cam); } catch (e) { /* essas entram do jeito antigo */ } r.setRenderTarget(rt); if (muda) volta(); novos.push(...guardados); meus = espera.slice(n0); setTimeout(passo, 30); };
    setTimeout(passo, 0); });
  function conferir() { // o que já ficou pronto entra no desenho
    const t = agora(); let n = 0; for (let i = 0; i < espera.length; i++) { const e = espera[i]; let ok = true; try { ok = !e.p || !e.p.program || e.p.isReady() || t - e.t > e.prazo; } catch (x) { ok = true; } if (ok) e.m.set(e.k, 1); else espera[n++] = e; } espera.length = n; L.faltam = n;
    if (presos.size && !saindo) for (const p of presos) if (!montando(p)) { presos.delete(p); apaga0.call(gl, p); }
  }
  r.render = function (cena, cam) { // (a vigia também entra por aqui)
    alvo = r.getRenderTarget(); const vale = !ligado && cam && cam.isPerspectiveCamera && cena && cena.isScene && (alvo === null || alvo.samples > 0);
    if (!vale) { const l = ligado; ligado = false; try { return desenha0.call(this, cena, cam); } finally { ligado = l; } }
    tUlt = agora(); if (alvo === null) { uCena = cena; uCam = cam; } else uCena = uCam = null; if (!guarda && (!L.pronta || espera.length)) guarda = setTimeout(vigia, 250);
    if (L.depois && L.pronta) { const f = L.depois; L.depois = null; f(); alvo = r.getRenderTarget(); }
    if (!cenas.has(cena)) { cenas.add(cena); try { r.compile(cena, cam); } catch (e) { /* cada peça pede o seu */ } } // o que ainda está escondido também já vai montando
    if (espera.length) { const antes = espera.length; conferir(); if (!L.pronta && espera.length && !L.forca) return; if (espera.length < antes && sombra) { r.shadowMap.needsUpdate = true; if (!espera.length) sombra = false; } }
    if (!L.pronta && !L.cerca && !L.forca && L.pediu && outros()) return;
    if (!L.pronta && L.cerca && !L.forca && !espera.length) { if (!secou()) return; mostrar(); }
    for (let vez = 0; vez < 3; vez++) {
      pulou = 0; ligado = true; const so = r.shadowMap.needsUpdate; try { desenha0.call(this, cena, cam); } finally { ligado = false; }
      if (!novos.length) break; pedir(cena, cam); conferir(); if (!L.pronta && (espera.length || outros())) break; if (so) r.shadowMap.needsUpdate = true; // já estava montado (material irmão): desenha de novo agora mesmo, sem piscar
      if (vez === 2) break;
    }
    if (!pulou) { L.fim = L.pronta && L.fim ? L.fim : agora(); if (!L.pronta) { cercar(); if (!L.cerca) mostrar(); else { r.domElement.style.visibility = 'hidden'; aviso(true); } } } else { L.fim = agora(); if (!L.pronta) { r.domElement.style.visibility = 'hidden'; aviso(true); } }
  };
  // fechar uma tela enquanto a placa ainda monta programas dela parava o jogo até acabar (de 1 a 7 s): agora a limpeza espera acabar, sem segurar ninguém
  const presos = new Set(), FEITO = 37297, apaga0 = gl.deleteProgram, perde0 = r.forceContextLoss; let saindo = false;
  const montando = p => { try { return gl.getProgramParameter(p, FEITO) === false; } catch (e) { return false; } };
  gl.deleteProgram = function (p) { if (p && espera.some(e => e.p && e.p.program === p) && montando(p)) presos.add(p); else apaga0.call(gl, p); };
  const guardar = () => { for (const e of espera) if (e.p && e.p.program) presos.add(e.p.program); };
  r.forceContextLoss = function () { if (saindo) return; saindo = true; guardar(); const t0 = agora(); let fim = null; try { fim = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } catch (e) { /* já perdida */ }
    const v = () => { if (gl.isContextLost()) return; if (agora() - t0 < 20000) { for (const x of todos) if (x !== L && (x.faltam > 0 || !x.pronta) && agora() - x.pediu < LIMITE) return void setTimeout(v, 200); /* outra tela montando: esperaria por ela também */ for (const p of presos) { if (montando(p)) return void setTimeout(v, 150); presos.delete(p); } if (fim && gl.getSyncParameter(fim, gl.SYNC_STATUS) !== gl.SIGNALED) return void setTimeout(v, 50); } perde0.call(r); }; setTimeout(v, 0); };
  const solta0 = r.dispose; r.dispose = function () { aviso(false); guardar(); morta = true; todos.delete(L); clearTimeout(guarda); uCena = uCam = null; espera.length = novos.length = 0; L.pronta = true; L.faltam = 0; sombraRT.dispose(); return solta0.apply(this, arguments); };
}
class Liso extends Base { constructor(p) { super(p); try { ligar(this); } catch (e) { this.liso = { pronta: true, faltam: 0 }; } } }
Liso.liso = true; T.WebGLRenderer = Liso;
WF.Liso = {
  esperando: r => !!(r && r.liso && !r.liso.pronta),
  ocupada: r => !!(r && r.liso && (r.liso.faltam > 0 || r.liso.fim && agora() - r.liso.fim < 600)), // ainda montando ou acabou agora: não serve para medir a fluidez
  recomeca(r) { if (r && r.liso && r.liso.recomeca) r.liso.recomeca(); }, // vai desenhar outro lugar com a mesma placa: espera ficar inteiro de novo
  dt: (r, dt) => r && r.liso && !r.liso.pronta ? 0 : dt, // o tempo da cena só anda quando ela já está na tela
  preparar: (r, cena, cam, noAlvo, muda, volta) => r && r.liso && r.liso.preparar ? r.liso.preparar(cena, cam, noAlvo, muda, volta) : { then(f) { f(true); } }, // sem o recurso: troca na hora
  completo(r, cena, cam, para) { return new Promise(ok => { const t0 = agora(), v = () => { r.render(cena, cam); if (!r.liso || r.liso.pronta && !r.liso.faltam || agora() - t0 > LIMITE || para && para()) return ok(); setTimeout(v, 16); }; v(); }); }
};
})(window);
