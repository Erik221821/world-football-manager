/* MODO FOTO (na pausa da partida no controle): câmera livre em volta do lance, painel escondido e foto salva em PNG.
   Arrastar gira, dois dedos (ou a roda do mouse) aproximam, arrastar com o botão direito (ou setas/WASD) anda pelo campo.
   Usa a câmera 'livre' que o leitor 3D já tem; o jogo continua parado enquanto a foto está aberta. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {};
const MF = WF.ModoFoto = {
  // câmera em volta de um ponto do campo: giro (yaw), altura (pitch) e distância, em metros
  orbita(p) { const cp = Math.cos(p.pitch); return { de: [p.x + Math.sin(p.yaw) * cp * p.dist, Math.max(.4, Math.sin(p.pitch) * p.dist), p.z + Math.cos(p.yaw) * cp * p.dist], para: [p.x, .6, p.z], fov: p.fov } },
  limitar(p) { p.pitch = Math.min(1.45, Math.max(.05, p.pitch)); p.dist = Math.min(70, Math.max(3, p.dist)); p.x = Math.min(60, Math.max(-60, p.x)); p.z = Math.min(40, Math.max(-40, p.z)); p.fov = Math.min(70, Math.max(15, p.fov)); return p; }
};
if (!raiz.document) { if (typeof module !== 'undefined' && module.exports) module.exports = MF; return; }

/* o: { raiz (tela do jogo), leitor (Leitor3D), bola, nome, aoSair } */
MF.abrir = o => {
  const L = o.leitor, R = o.raiz, B = o.bola || { x: 52.5, y: 34 }, p = MF.limitar({ x: B.x - 52.5, z: B.y - 34, yaw: .5, pitch: .32, dist: 16, fov: 40 }), toque = raiz.matchMedia && matchMedia('(pointer:coarse)').matches;
  const el = document.createElement('div'); el.className = 'mf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Modo foto');
  el.innerHTML = `<div class="mf-toque"></div><div class="mf-barra"><b>📷 Modo foto</b><span>${toque ? 'Arraste para girar · dois dedos aproximam e andam' : 'Arraste para girar · roda aproxima · botão direito ou setas andam'}</span><div><button type="button" class="btn" data-mf="painel">🙈 Esconder botões</button><button type="button" class="btn ouro" data-mf="salvar">💾 Salvar foto</button><button type="button" class="btn" data-mf="sair">✕ Sair</button></div></div><button type="button" class="btn mini mf-volta" data-mf="mostrar" hidden>📷</button>`;
  R.appendChild(el); R.classList.add('foto-on'); const barra = el.querySelector('.mf-barra'), volta = el.querySelector('.mf-volta'), zona = el.querySelector('.mf-toque');
  const pinta = () => { L.camera = 'livre'; L.livre = { ...MF.orbita(p), corta: true, foto: 1 }; }; pinta(); const t0 = setInterval(() => { if (L.camera !== 'livre' || !L.livre || !L.livre.foto) pinta(); }, 200); // nada tira a câmera da foto
  const dedos = new Map(); let ant = null;
  zona.onpointerdown = e => { e.preventDefault(); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); try { zona.setPointerCapture(e.pointerId); } catch (x) { /* segue */ } ant = null; };
  zona.onpointermove = e => { const d = dedos.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (dedos.size >= 2) { const v = [...dedos.values()], m = Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y); if (ant) p.dist *= ant / Math.max(10, m); ant = m; andar(-dx * .04, -dy * .04); } // dois dedos: pinça aproxima e arrasto anda
    else if (d.b === 2 || e.shiftKey) andar(-dx * .05, -dy * .05); else { p.yaw -= dx * .008; p.pitch += dy * .006; } MF.limitar(p); pinta(); };
  zona.onpointerup = zona.onpointercancel = e => { dedos.delete(e.pointerId); ant = null; }; zona.oncontextmenu = e => e.preventDefault();
  zona.onwheel = e => { e.preventDefault(); p.dist *= e.deltaY > 0 ? 1.1 : .9; MF.limitar(p); pinta(); };
  function andar(fx, fz) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = p.dist / 16; p.x += (fx * c + fz * s) * k; p.z += (-fx * s + fz * c) * k; MF.limitar(p); }
  const tecla = e => { const k = e.code; if (/^(Escape|KeyP)$/.test(k)) { e.preventDefault(); e.stopPropagation(); return sair(); } const mv = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[k]; if (mv) { andar(mv[0] * .8, mv[1] * .8); pinta(); } else if (k === 'KeyQ' || k === 'KeyE') { p.dist *= k === 'KeyQ' ? .9 : 1.1; MF.limitar(p); pinta(); } else if (k === 'KeyH') painel(); else if (k === 'Enter') salvar(); else return; e.preventDefault(); e.stopPropagation(); };
  document.addEventListener('keydown', tecla, true);
  function painel(mostra) { const v = mostra === undefined ? !barra.hidden : !mostra; barra.hidden = v; volta.hidden = !v; }
  function salvar() { // desenha agora e copia a imagem no mesmo instante (o WebGL limpa a tela depois)
    try { if (L.r && L.s && L.cam) { if (L.pintar) L.pintar(); else L.r.render(L.s, L.cam); } const url = (L.r ? L.r.domElement : R.querySelector('canvas')).toDataURL('image/png'), a = document.createElement('a'), d = new Date(), z = n => String(n).padStart(2, '0'); a.href = url; a.download = `WFM-${(o.nome || 'foto').replace(/[^\w-]/g, '')}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.png`; document.body.appendChild(a); a.click(); a.remove(); MF.ultima = url.length; if (WF.UI && WF.UI.avisar) WF.UI.avisar('📷 Foto salva na pasta de downloads.'); }
    catch (e) { if (WF.UI && WF.UI.avisar) WF.UI.avisar('Não foi possível salvar a foto neste aparelho.'); }
  }
  let vivo = true; function sair() { if (!vivo) return; vivo = false; clearInterval(t0); document.removeEventListener('keydown', tecla, true); el.remove(); R.classList.remove('foto-on'); if (L.livre && L.livre.foto) L.livre = null; if (o.aoSair) o.aoSair(); }
  el.querySelectorAll('[data-mf]').forEach(b => b.onclick = () => ({ painel: () => painel(false), mostrar: () => painel(true), salvar, sair })[b.dataset.mf]());
  return { sair, salvar, estado: () => ({ ...p }) };
};
if (typeof module !== 'undefined' && module.exports) module.exports = MF;
})(typeof window !== 'undefined' ? window : globalThis);
