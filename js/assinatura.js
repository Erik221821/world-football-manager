/* ASSINATURA E SESSÃO DE FOTOS: toda contratação passa por aqui, como nos jogos de console.
   Três momentos em 3D, num estúdio leve (sem estádio): o jogador chega com o diretor, assina o contrato na mesa
   e veste a camisa para as fotos, com os flashes dos fotógrafos. Garoto da base tem a versão dele: primeiro contrato.
   Depois vem a carta do jogador, que já existia (intro, em app.js). Pula com botão, Enter, controle ou toque.
   Usa os mesmos bonecos da partida (corpo3d.js), com a camisa, o número e o patrocínio do clube. */
(function (W) {
'use strict';
const WF = W.WFM, T = W.THREE, L3 = WF && WF.Leitor3D && WF.Leitor3D.prototype; if (!T || !L3 || !L3.POSES) return;
const V = WF.Visual, M = WF.Motor, Som = WF.Som, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), suave = (a, b, x) => { x = M.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f;
const PASSOS = [['chega', 3.8], ['assina', 4.4], ['fotos', 5.6]], TOTAL = PASSOS.reduce((s, p) => s + p[1], 0);

// ---------- poses que só esta cena usa ----------
const sentado = ({ perna, c }) => { c.position.set(0, -.84, 0); c.rotation.set(0, 0, 0); perna(0, 1.5, -1.5, .1, .05); perna(1, 1.5, -1.5, -.1, .05); };
Object.assign(L3.POSES, {
  assina(o) { const { braco, R, N, ta } = o, q = Math.sin(ta * 9) * .05, p = Math.sin(ta * 3.1) * .06; sentado(o); R.rotation.set(0, -.06, -.3); N.rotation.set(0, -.1, -.34); braco(1, -.12 + p, .98 + q, .75, .5); braco(0, .3, .85, .95, -.55); }, // escreve com a direita, a esquerda segura o papel
  sentaMesa(o) { const { braco, R, N, ta, id } = o; sentado(o); R.rotation.set(0, 0, -.12); N.rotation.set(0, (o.a.olha || 0) + Math.sin(ta * .8 + id) * .05, -.08); braco(0, .22, .8, .95, -.5); braco(1, -.22, .8, .95, .5); },
  mao({ braco, R, N, ta }) { braco(1, -.02, .74 + Math.sin(ta * 9) * .07 * Math.max(0, 1 - ta * .5), .6, 0); braco(0, .1, .05, .12); R.rotation.set(0, .1, -.05); N.rotation.set(0, 0, .02); }, // aperto de mão
  foto0({ braco, R, N, perna }) { R.rotation.set(0, 0, .05); N.rotation.set(0, 0, .04); braco(0, .15, .62, 2.05, .95); braco(1, -.15, .62, 2.05, -.95); perna(0, .02, -.05, .09); perna(1, .02, -.05, -.09); }, // braços cruzados
  foto1({ braco, R, N, perna }) { R.rotation.set(0, 0, .04); N.rotation.set(0, 0, .06); braco(0, .1, .03, .12); braco(1, -.12, .62, 2.1, 1.1); perna(0, .02, -.05, .08); perna(1, .02, -.05, -.08); }, // mão no escudo
  foto2({ braco, R, N, perna }) { R.rotation.set(0, 0, .06); N.rotation.set(0, 0, .1); braco(0, -.42, 2.8, .2); braco(1, .42, 2.8, .2); perna(0, .03, -.06, .1); perna(1, .03, -.06, -.1); }, // braços para o alto
  foto3({ braco, R, N, perna }) { R.rotation.set(0, .1, .04); N.rotation.set(0, -.08, .05); braco(0, .62, -.25, 1.2, -1.2); braco(1, -.35, .35, 1.5, .25); perna(0, .02, -.05, .09); perna(1, .02, -.05, -.09); }, // positivo com o polegar
  camera({ braco, R, N, c, perna, a }) { if (a.agacha) { c.position.y = -.36; perna(0, 1.35, -1.75); perna(1, -.25, -1.35, undefined, -.9); } R.rotation.set(0, 0, -.12); N.rotation.set(0, 0, 0); braco(0, .25, 1.4, 1.55, -.6); braco(1, -.25, 1.4, 1.55, .6); } // fotógrafo
});

const clipe0 = L3.clipeAcao; L3.clipeAcao = function (b, a, ac, ta, sp) { return ac === 'foto0' ? ['cruza', ta] : clipe0.call(this, b, a, ac, ta, sp); }; // braços cruzados: animação de captura

class Estudio {
  constructor(caixa, o) {
    const t = o.time, cfg = { casa: { time: t }, fora: { time: t }, clima: 'sol', seed: 3 }; Object.assign(this, { caixa, cfg, op: {}, kit: V.uniformes(cfg, o.daltonico), bonecos: new Map(), lixo: [], camera: 'livre', nivel: WF.Graficos ? WF.Graficos.inicial() : 1, molhado: false, t: 0, foco: new T.Vector3() });
    const r = this.r = new T.WebGLRenderer({ antialias: this.nivel > 0, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(this.nivel ? 1.5 : 1, W.devicePixelRatio || 1)); r.debug.checkShaderErrors = false; r.shadowMap.enabled = this.nivel > 0; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; caixa.appendChild(r.domElement);
    const s = this.s = new T.Scene(); s.background = new T.Color(0x0b1016); this.cam = new T.PerspectiveCamera(36, 1, .1, 60);
    s.add(new T.HemisphereLight(0xffffff, 0x5a6470, 1.7)); const l = new T.DirectionalLight(0xfff4e2, 2.1); l.position.set(3.5, 6, 6); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -5, right: 5, top: 4, bottom: -3, near: 1, far: 18 }); l.shadow.bias = -.0012; l.shadow.normalBias = .02; s.add(l); const l2 = new T.DirectionalLight(0xdfe9ff, .7); l2.position.set(-5, 4, 3); s.add(l2);
    this.formas(); this.cenario(t, o); this.obs = new ResizeObserver(() => this.medir()); this.obs.observe(caixa); this.medir();
  }
  cenario(t, o) {
    const { caixa, cil } = this.G, c1 = t.cor, c2 = t.cor2, tinta = V.contraste(c1), patro = Object.values(t.patro || {}).filter(x => typeof x === 'string' && x).slice(0, 2), por = (g, m, x, y, z, som) => { const q = new T.Mesh(this.guardar(g), m); q.position.set(x, y, z); q.castShadow = som !== false; q.receiveShadow = true; this.s.add(q); return q; };
    const chao = this.material(0x2a323b), pano = this.material(new T.Color(c1).multiplyScalar(.85)), claro = this.material(0xf3f5f7), escuro = this.material(0x15191f), metal = this.material(0xaeb6bf);
    por(new T.PlaneGeometry(30, 20), chao, 0, 0, 2, false).rotation.x = -Math.PI / 2;
    const tapete = por(new T.PlaneGeometry(7.6, 4.6), pano, 0, .006, .6, false); tapete.rotation.x = -Math.PI / 2;
    // painel das entrevistas: escudo e patrocínios repetidos, sobre as cores do clube
    const tex = this.textura(1024, 512, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.globalAlpha = .16; for (let i = -4; i < 16; i += 2) { g.beginPath(); g.moveTo(i * 90, h); g.lineTo(i * 90 + 90, h); g.lineTo(i * 90 + 390, 0); g.lineTo(i * 90 + 300, 0); g.fill(); } g.globalAlpha = 1; g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) { const n = patro.length ? patro[(x + y * 2) % patro.length] : t.nome; g.font = '800 26px Arial'; g.globalAlpha = .92; g.fillText(String(n).toUpperCase().slice(0, 16), 110 + x * 201, 64 + y * 128, 180); } g.globalAlpha = 1; });
    V.pintarEscudo(t, i => { const g = tex.image.getContext('2d'), w = i.naturalWidth || 44, h = i.naturalHeight || 50, k = Math.min(96 / w, 100 / h); for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) if (!((x + y) % 2)) g.drawImage(i, 110 + x * 201 - w * k / 2, 64 + y * 128 - h * k / 2, w * k, h * k); tex.needsUpdate = true; });
    por(new T.PlaneGeometry(8.4, 4.2), this.material(0xffffff, { map: tex }), 0, 2.1, -1.9, false); por(caixa(8.6, .1, .1), metal, 0, 4.25, -1.9, false); for (const x of [-4.25, 4.25]) por(caixa(.1, 4.3, .1), metal, x, 2.15, -1.9, false);
    for (const x of [-7.5, 7.5]) por(new T.PlaneGeometry(6.4, 6), escuro, x, 3, -2.1, false);
    // a mesa do contrato
    const m = this.mesa = new T.Group(); this.s.add(m); const pm = (g, mt, x, y, z, som) => { const q = por(g, mt, x, y, z, som); m.add(q); return q; };
    pm(caixa(2.7, .05, .86), claro, 0, .76, 0); pm(caixa(2.62, .74, .04), pano, 0, .37, .4); for (const x of [-1.3, 1.3]) pm(caixa(.04, .74, .8), pano, x, .37, 0);
    const e = new T.Mesh(this.guardar(new T.PlaneGeometry(.44, .5)), this.escudoMat('CASA')); e.position.set(0, .4, .425); m.add(e);
    this.papel = this.textura(256, 340, (g, w, h) => { g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, h); g.fillStyle = c1; g.fillRect(0, 0, w, 26); g.fillStyle = '#333'; g.font = '700 17px Arial'; g.textAlign = 'center'; g.fillText('CONTRATO', w / 2, 54); g.fillStyle = '#b9bec4'; for (let i = 0; i < 12; i++) g.fillRect(24, 74 + i * 16, 208 - (i % 4 === 3 ? 70 : 0), 5); g.fillStyle = '#444'; g.fillRect(30, 306, 120, 2); });
    const f = new T.Mesh(this.guardar(new T.PlaneGeometry(.23, .31)), this.material(0xffffff, { map: this.papel })); f.rotation.set(-Math.PI / 2, 0, Math.PI); f.position.set(-.5, .79, -.12); m.add(f); // virada para quem assina
    for (const x of [-.12, .85]) { pm(cil(.045, .05, .03, 14), escuro, x, .8, .2); const h = pm(cil(.008, .008, .3, 6), escuro, x, .93, .16); h.rotation.x = -.35; pm(cil(.024, .02, .07, 10), escuro, x, 1.08, .1); }
    for (const x of [-1.05, 1.1]) { pm(cil(.03, .03, .2, 10), this.material(0x9fd4ee, { transparent: true, opacity: .6 }), x, .88, .1); }
    for (const x of [-.55, .6]) { pm(caixa(.5, .06, .48), escuro, x, .44, -.62); pm(caixa(.5, .62, .06), escuro, x, .82, -.9); }
    const cs = this.cameras = new T.Group(); this.s.add(cs); FOTO.forEach((x, i) => { const z = 3.3 + (i % 2) * .5 - .34, y = i % 2 ? 1.7 : 1.33, c = por(caixa(.17, .12, .08), escuro, x, y, z), l = por(cil(.04, .045, .14, 12), escuro, x, y, z - .1); l.rotation.x = Math.PI / 2; cs.add(c, l); });
    // a bola das fotos
    this.bola = new T.Mesh(this.guardar(new T.SphereGeometry(.155, 18, 14)), this.material(0xffffff, { map: this.texBola() })); this.bola.castShadow = true; this.bola.position.set(.55, .155, .55); this.s.add(this.bola);
  }
  assinar(nome) { // a assinatura aparece no papel, letra por letra
    if (this.nAss === nome) return; this.nAss = nome; const g = this.papel.image.getContext('2d'); g.fillStyle = '#fdfdfb'; g.fillRect(20, 268, 220, 36); g.fillStyle = '#1b3f8f'; g.font = 'italic 700 26px "Segoe Script","Brush Script MT",cursive'; g.textAlign = 'left'; g.fillText(nome, 32, 298, 190); this.papel.needsUpdate = true;
  }
  medir() { const w = this.caixa.clientWidth || 1, h = this.caixa.clientHeight || 1; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  cena(P, dt) { // põe cada um no lugar e desenha
    this.dtp = dt; this.t += dt; const vivos = new Set(); for (const a of P) { vivos.add(a.id); let b = this.bonecos.get(a.id); if (!b) this.bonecos.set(a.id, b = this.boneco(a)); b.raiz.visible = true; this.posar(b, a, this.t); } for (const [id, b] of this.bonecos) if (!vivos.has(id)) b.raiz.visible = false; this.r.render(this.s, this.cam);
  }
  fechar() { this.obs.disconnect(); this.lixo.forEach(x => x.dispose()); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); }
}
for (const k of Object.getOwnPropertyNames(L3)) if (!(k in Estudio.prototype)) Object.defineProperty(Estudio.prototype, k, Object.getOwnPropertyDescriptor(L3, k)); // os bonecos são os mesmos da partida

const FOTO = [-2.7, -1.45, 1.4, 2.3, 3.2], X = x => 52.5 + x, Z = z => 34 + z; // o boneco vive nas medidas do campo; aqui o meio do campo é o meio do estúdio
let aberta = null;
function mostrar(o) { // { j, t, de, valor, base, aux, emp, presidente, opcoes, fim }
  if (aberta) aberta.sair(true); const j = o.j, t = o.t, fim = o.fim || (() => {}), calmo = W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; if (calmo) return fim();
  const el = document.createElement('div'); el.className = 'assina'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${j.nome} assina com o ${t.nome}`); el.style.setProperty('--c1', t.cor); el.style.setProperty('--c2', t.cor2); el.style.setProperty('--ct', V.contraste(t.cor));
  el.innerHTML = `<div class="as-3d"></div><div class="as-flash"></div><div class="as-topo">${V.escudo(t, 38)}<span><small></small><b></b></span></div><div class="as-terco"><strong>${esc(j.nome)}</strong><span></span></div><button type="button" class="btn ouro">Pular</button>`; document.body.appendChild(el);
  const $ = s => el.querySelector(s), b = $('button'); let E = null; try { E = new Estudio($('.as-3d'), { time: o.marca ? { ...t, patro: { camisa: o.marca } } : t, daltonico: (o.opcoes || {}).daltonico }); } catch (e) { console.warn('Assinatura em 3D não abriu:', e.message); if (E) E.fechar(); el.remove(); return fim(); }
  const terno = c => ({ camisa: c, detalhe: new T.Color(c).lerp(new T.Color('#ffffff'), .16).getStyle(), calcao: '#161b22', meia: '#161b22' }), novo = (id, papel, kit, jj, x, z, dir) => ({ id, papel, lado: 'CASA', kit, slot: ['MEI'], j: jj, x: X(x), y: Z(z), vel: 0, dir, passo: 0, acao: null, ta: 0, alt: 0, lado_m: 1 });
  const h = M.hash(j.id, t.id), casual = novo('as-casual', 'tecnico', terno(o.base ? new T.Color(t.cor).getStyle() : ['#3b4554', '#5b4a3e', '#2f4a44', '#6d6f74'][h % 4]), { ...j, num: '' }, 4.6, .2, Math.PI), dir = novo('as-diretor', 'tecnico', terno('#1b222c'), { nome: 'Diretor', num: '', pele: h % 4, cabelo: (h >> 3) % 4 }, 5.5, -.25, Math.PI);
  casual.cara = j.id; const craque = { ...novo('as-' + j.id, undefined, undefined, j, 0, -.55, Math.PI / 2), slot: [j.pos === 'GOL' ? 'GOL' : j.pos], cara: j.id /* o mesmo cabelo e a mesma barba da partida */ }, foto = FOTO.map((x, i) => Object.assign(novo('as-f' + i, 'tecnico', terno(['#22303c', '#3a3a3f', '#4a3b30', '#26323a', '#333b2f'][i]), { nome: 'Foto', num: '', pele: i % 5, cabelo: i % 4 }, x, 3.3 + (i % 2) * .5, -Math.PI / 2), { acao: 'camera', agacha: i % 2 === 0 }));
  const ROT = o.base ? ['Da base para o profissional', 'Primeiro contrato profissional', 'O novo camisa ' + (j.num || '') ] : ['Chegada ao clube', o.emp ? 'Empréstimo assinado' : 'Assinatura do contrato', 'Apresentação oficial'];
  const DET = [o.base ? `Cria da base, ${+j.idade} anos` : o.de ? `Vem do ${o.de.nome}` : 'Estava sem clube', o.aux ? 'O auxiliar pediu a subida dele' : o.valor ? WF.Carreira.dinheiro(o.valor) + (o.emp ? ' de taxa' : '') : o.base ? 'Formado em casa' : o.emp ? 'Até o fim da temporada' : 'Sem custo de transferência', `Camisa ${j.num || '-'} do ${t.nome}`];
  $('.as-topo b').textContent = t.nome; let vivo = true, t0 = 0, ult = performance.now(), k = -1, flash = 0, nf = -1; const cam = E.cam, alvo = E.foco, mira = (de, para, fov) => { const r = cam.aspect < 1 ? 1.5 : 1; cam.position.set(...de); alvo.set(...para); if (Math.abs(cam.fov - fov * r) > .01) { cam.fov = fov * r; cam.updateProjectionMatrix(); } cam.lookAt(alvo); };
  const texto = i => { $('.as-topo small').textContent = ROT[i]; $('.as-terco span').textContent = DET[i]; const q = $('.as-terco'); q.classList.remove('on'); void q.offsetWidth; q.classList.add('on'); };
  const clique = () => { flash = 1; }; // no máximo um flash a cada 0,7 s, e fraco: não faz mal a quem tem os olhos sensíveis
  const tecla = e => { if (e.key === 'Escape') { e.preventDefault(); sair(); } };
  function sair(sem) { if (!vivo) return; vivo = false; aberta = null; document.removeEventListener('keydown', tecla, true); E.fechar(); el.remove(); if (!sem) fim(); }
  function quadro(dt) {
    t0 += dt; let i = 0, q = t0; while (i < 2 && q > PASSOS[i][1]) q -= PASSOS[i++][1]; if (i !== k) { k = i; texto(i); nf = -1; } const P = [];
    if (i === 0) { // os dois entram conversando e apertam a mão
      const f = Math.min(1, q / 2.4), g = f - Math.sin(f * Math.PI) * .03, v = f < 1 ? 1.25 : 0; casual.x = X(mix(3.6, .55, g)); dir.x = X(mix(2.4, -.7, g)); casual.y = Z(.6); dir.y = Z(.3); casual.vel = dir.vel = v; E.mesa.visible = false; E.bola.visible = E.cameras.visible = false;
      if (q > 2.4) { casual.dir = Math.PI; dir.dir = 0; if (casual.acao !== 'mao') { casual.acao = dir.acao = 'mao'; casual.ta = dir.ta = 0; } } else { casual.dir = dir.dir = Math.PI; casual.acao = dir.acao = null; } P.push(casual, dir);
      mira([mix(1.6, .1, suave(0, 3, q)), 1.55, mix(5, 3.6, suave(.6, 3.4, q))], [mix(1.9, .02, f), 1.34, 0], 42);
    } else if (i === 1) { // mesa: assina, olha para a câmera e os dois se cumprimentam
      E.mesa.visible = true; E.bola.visible = E.cameras.visible = false; Object.assign(casual, { x: X(-.55), y: Z(-.62), dir: Math.PI / 2, vel: 0, alt: .5 }); Object.assign(dir, { x: X(.6), y: Z(-.62), dir: Math.PI / 2, vel: 0, alt: .5, olha: -.5 }); const ac = q < 3 ? 'assina' : 'sentaMesa'; if (casual.acao !== ac) { casual.acao = ac; casual.ta = 0; } dir.acao = 'sentaMesa'; P.push(casual, dir);
      const n = String(j.nome).split(' ').slice(-1)[0]; E.assinar(q < .5 ? '' : n.slice(0, Math.ceil(n.length * Math.min(1, (q - .5) / 2)))); if (q < 2.5) mira([mix(.35, .1, q / 2.5), mix(1.62, 1.5, q / 2.5), mix(1.55, 1.2, q / 2.5)], [-.5, .98, -.4], 36); else mira([mix(-.1, .1, (q - 2.5) / 2), 1.42, mix(3.1, 2.8, (q - 2.5) / 2)], [0, 1.06, -.5], 38);
    } else { // fotos: camisa vestida, poses e flashes
      E.mesa.visible = false; E.bola.visible = true; const n = Math.min(3, Math.floor(q / 1.4)), ac = 'foto' + [(h % 2), (h % 2) ? 0 : 1, 3, 2][n]; if (craque.acao !== ac) { craque.acao = ac; craque.ta = 0; } const fs = n === 0 || n === 3; E.cameras.visible = fs; P.push(craque, ...(fs ? foto : []));
      const u = (q % 1.4) / 1.4, C = [[[mix(-.5, -.1, u), 1.75, 6], [0, 1.1, -.6], 34], [[mix(.6, .4, u), 1.7, 1.5], [0, 1.68, -.6], 34], [[mix(-.9, -.6, u), 1.45, 2.4], [0, 1.44, -.6], 37], [[mix(.3, 0, u), 1.35, mix(4.4, 5.4, u)], [0, 1.25, -.6], 36]][n]; if (n === 1 || n === 2) { const b = E.bonecos.get(craque.id), a = b ? (.93 + Math.floor(b.h / 3) % 12 * .011 - .97) * 1.9 : 0; C[0][1] += a; C[1][1] += a; } mira(...C); // o close acompanha a altura de cada um
      const m = Math.floor((q + .25) / .7); if (m !== nf) { nf = m; if (q > .25) clique(); }
    }
    for (const a of [casual, dir, craque, ...foto]) a.ta += dt; if (i !== 1) casual.alt = dir.alt = 0;
    flash = Math.max(0, flash - dt * 5); $('.as-flash').style.opacity = (flash * .5).toFixed(3); E.cena(P, dt);
  }
  requestAnimationFrame(function laco(agora) { if (!vivo) return; let dt = M.clamp((agora - ult) / 1000 || 0, 0, .1); ult = agora; if (WF.Liso) dt = WF.Liso.dt(E && E.r, dt); try { quadro(dt); } catch (e) { console.warn('Assinatura em 3D parou:', e); return sair(); } if (t0 >= TOTAL) return sair(); requestAnimationFrame(laco); });
  b.onclick = () => sair(); b.focus({ preventScroll: true }); document.addEventListener('keydown', tecla, true); if (Som && Som.uuh && (o.opcoes || {}).som !== false && (o.forte || M.geral(j) >= 78)) Som.uuh();
  aberta = { sair, el, ir: v => { t0 = v; }, estado: () => ({ t: t0, passo: k, E }), pausa: v => { ult = performance.now(); if (v !== undefined) t0 = v; } }; mostrar.atual = aberta;
}
// ---------- o jogador em 3D no painel (modo jogador): troca de pose sozinho, gira com o dedo e comemora o treino ----------
let P = null;
const Palco = {
  montar(el, o) {
    const k = [o.j.id, o.j.num, o.j.pele, o.j.cabelo, o.t.id, o.marca].join('|'); if (P && P.vivo && P.k === k) { el.appendChild(P.cx); return true; } if (P) P.fechar();
    const cx = document.createElement('div'); cx.className = 'palco3-cx'; el.appendChild(cx); let E; try { E = new Estudio(cx, { time: o.marca ? { ...o.t, patro: { camisa: o.marca } } : o.t, daltonico: (o.opcoes || {}).daltonico }); } catch (e) { console.warn('O jogador em 3D não abriu:', e.message); cx.remove(); return false; }
    E.mesa.visible = E.cameras.visible = false; E.r.setPixelRatio(Math.min(1.25, W.devicePixelRatio || 1)); E.cam.fov = 30; E.medir(); const calmo = W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, a = { id: 'palco-' + o.j.id, cara: o.j.id, lado: 'CASA', slot: [o.j.pos === 'GOL' ? 'GOL' : o.j.pos], j: o.j, x: X(0), y: Z(-.4), vel: 0, dir: Math.PI / 2, passo: 0, acao: null, ta: 0, alt: 0, lado_m: 1 }, POSES = [null, 'foto1', null, 'foto0', null, 'foto3']; let t = 0, ult = performance.now(), fora = 0, x0 = null, giro = 0, festa = 0, n = 0, ritmo = 0, nq = 0, parado = false; // aparelho muito fraco: fica parado até alguém tocar
    cx.style.touchAction = 'pan-y'; cx.onpointerdown = e => { x0 = e.clientX; try { cx.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ } }; cx.onpointermove = e => { if (x0 !== null) { giro += (e.clientX - x0) * .012; x0 = e.clientX; } }; cx.onpointerup = cx.onpointercancel = () => { x0 = null; };
    const eu = P = { k, cx, vivo: true, festa() { festa = 2.4; }, fechar() { if (!eu.vivo) return; eu.vivo = false; if (P === eu) P = null; E.fechar(); cx.remove(); } };
    requestAnimationFrame(function laco(agora) {
      if (!eu.vivo) return; if (!cx.isConnected) { fora = fora || agora; if (agora - fora > 4000) return eu.fechar(); return void setTimeout(() => requestAnimationFrame(laco), 250); } fora = 0; requestAnimationFrame(laco); if (agora - ult < 38 || document.hidden || document.querySelector('.assina,.intro,.cid-obra')) return; const r = cx.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { ult = agora; return; } if (parado && x0 === null && !festa) { ult = agora; return; } const real = agora - ult; if (real < 1500) { ritmo = ritmo ? ritmo * .75 + real * .25 : real; if (++nq > 6 && ritmo > 125) parado = true; } const dt = Math.max(0, Math.min(.1, (agora - ult) / 1000)); ult = agora; if (calmo && n++ > 8 && x0 === null) return;
      t += dt; festa = Math.max(0, festa - dt); if (x0 === null) giro *= Math.exp(-dt * .8); const ac = festa ? 'foto2' : POSES[Math.floor(t / 3.6) % POSES.length]; if (a.acao !== ac) { a.acao = ac; a.ta = 0; } a.ta += dt; a.dir = Math.PI / 2 - giro; const s = Math.sin(t * .25) * .35; E.cam.position.set(s * 1.4, 1.35, 4.6); E.foco.set(0, 1.12, -.4); E.cam.lookAt(E.foco); try { E.cena([a], dt); } catch (e) { console.warn('O jogador em 3D parou:', e); eu.fechar(); }
    }); return true;
  },
  festa() { if (P) P.festa(); }
};
WF.Palco = Palco; WF.Estudio3D = { Estudio, X, Z, sentado }; // js/casa3d.js faz outros cenários com os mesmos bonecos
WF.Assinatura = { mostrar, TOTAL, get aberta() { return aberta; } };
})(window);
