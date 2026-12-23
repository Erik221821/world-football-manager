/* BANCO 3D: a vida em volta do campo durante a partida. Reservas de colete aquecendo atrás da linha lateral, o auxiliar do
   técnico, a substituição (o técnico chama, o reserva tira o colete e vai até a linha do meio, o quarto árbitro levanta a placa
   com os números e quem sai caminha até o banco), o técnico reclamando do cartão e os gandulas que buscam a bola quando ela sai
   e voltam para o banquinho. Só lê o estado do jogo (co) e usa os bonecos do corpo3d.js; apagar este arquivo não muda o resto. */
(function (raiz) {
'use strict';
const T = raiz.THREE, WF = raiz.WFM; if (!T || !WF.Leitor3D) return;
const Leitor3D = WF.Leitor3D, L3 = Leitor3D.prototype, POSES = L3.POSES; if (!POSES || !L3.posar || !Leitor3D.GANCHOS) return;
const lim = (v, a, b) => v < a ? a : v > b ? b : v, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI;
const COLETES = ['#c6f02a', '#ff7a1a', '#22d3ff', '#ff3d8b', '#ffe14a'], GANDULA = { camisa: '#3a4654', detalhe: '#f2b705', calcao: '#262e38', meia: '#262e38' };
const GANDULAS = [ // [x, y do campo, para onde olha sentado, nível mínimo de gráficos]: dois de cada lado e um atrás de cada gol
  [25.5, -4.7, PI / 2, 0], [79.5, -4.7, PI / 2, 0], [-4.4, 6, 0, 1], [109.4, 6, PI, 1], [22.5, 72.7, -PI / 2, 2], [82.5, 72.7, -PI / 2, 2], [-4.4, 62, 0, 2], [109.4, 62, PI, 2]]; // celular (médio): 4; baixo: 2
const ASSENTO = .55; // altura do quadril do gandula sentado (o banquinho fica um pouco abaixo)
const corLonge = (a, b) => { const p = new T.Color(a), q = new T.Color(b); return Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b); };
const hashId = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 5);

// poses novas (somam às do corpo3d.js)
POSES.reclamaTec = ({ braco, R, N, ta }) => { const q = Math.sin(ta * 9); braco(0, .75 + .15 * q, .85, .9, 0); braco(1, -.75 - .15 * q, .85, .9, 0); R.rotation.z = .06; N.rotation.set(0, Math.sin(ta * 3) * .25, .18 + .06 * q); }; // "o que é isso, juiz?!": braços abertos, palmas para cima
POSES.devolve = ({ braco, R, N, ta }) => { const q = lim(ta / .5, 0, 1), e = q * q; braco(0, .25, 2.9 - 1.9 * e, .8 * (1 - e) + .1); braco(1, -.25, 2.9 - 1.9 * e, .8 * (1 - e) + .1); R.rotation.z = .18 - .4 * e; N.rotation.z = .12; }; // arremesso com as duas mãos por cima da cabeça

// o técnico (e o auxiliar dele) reclama do cartão e chama o reserva na substituição; gol e chance perdida já vêm do corpo3d.js
const posar0 = L3.posar;
L3.posar = function (b, a, t) {
  const g = a.papel === 'tecnico' && this.tecG && this.tecG[a.lado];
  if (!g || a.humor || !(this.t < g.ate)) return posar0.call(this, b, a, t);
  const ac = a.acao, ta = a.ta; a.acao = g.acao; a.ta = this.t - g.de; try { return posar0.call(this, b, a, t); } finally { a.acao = ac; a.ta = ta; }
};

Object.assign(L3, {
  pessoaBanco(id, papel, lado, kit, x, y, dir, extra) { const h = hashId(id); return Object.assign({ id, papel, lado, kit, slot: ['MEI'], j: { nome: '', num: '', pele: h % 5, cabelo: h % 4 }, x, y, vel: 0, dir, passo: 0, acao: null, ta: h % 7 }, extra || {}); },
  bonecoBanco(a, sombra) { const b = this.boneco(a); if (!sombra) b.raiz.traverse(o => { o.castShadow = false; }); return b; },
  tirarBoneco(b) { if (b) this.s.remove(b.raiz); },
  andarAte(a, x, y, v, dt) { // anda em linha reta; devolve true quando chegou
    const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d < .06) { a.vel = 0; return true; } const p = Math.min(d, v * dt); a.x += dx / d * p; a.y += dy / d * p;
    a.dir += volta(Math.atan2(dy, dx) - a.dir) * Math.min(1, dt * 8); a.vel = dt ? p / dt : 0; return d - p < .06;
  },
  olhar(a, al, dt) { a.dir += volta(al - a.dir) * Math.min(1, dt * 5); a.vel = 0; },
  eventosBanco(co) { // eventos novos desde o último quadro (o jogo com controle manda a lista; a partida assistida, o evento da vez)
    const v = []; if (co.eventos) { const L = co.eventos; if (this.iEvB === undefined || this.iEvB > L.length) this.iEvB = L.length; for (; this.iEvB < L.length; this.iEvB++) v.push(L[this.iEvB]); }
    else if (co.evento !== this.evB) { this.evB = co.evento; v.push(co.evento); } return v;
  },
  montarBeira() { // cria tudo uma vez, no primeiro quadro em que o banco aparece
    const B = this.bc = { subs: [], tempo: 0, n: 0, cache: new Map(), aq: [], gan: [] }, { cil } = this.G;
    // aquecimento: três reservas de colete por time, no lado de lá do campo (o que a câmera da TV mostra)
    for (const L of ['CASA', 'FORA']) { const k = this.kit[L], c = COLETES.slice().sort((p, q) => Math.min(corLonge(q, k.camisa), corLonge(q, this.kit[L === 'CASA' ? 'FORA' : 'CASA'].camisa)) - Math.min(corLonge(p, k.camisa), corLonge(p, this.kit[L === 'CASA' ? 'FORA' : 'CASA'].camisa)))[0];
      B.colete = B.colete || {}; B.colete[L] = { camisa: c, detalhe: k.camisa, calcao: k.calcao || k.detalhe, meia: k.meia || k.camisa };
      for (let i = 0; i < 3; i++) { const x0 = L === 'CASA' ? 6 : 88, a = this.pessoaBanco('aq' + L + i, 'aquece', L, B.colete[L], x0 + i * 4, -3 - (i % 2) * .9, PI / 2, { x0, x1: x0 + 11, ida: i % 2, nivel: i < 1 ? 1 : 2, ta0: i * 3.1 + (L === 'FORA' ? 1.7 : 0) }); B.aq.push({ a, b: null }); } }
    // o auxiliar do técnico, em pé ao lado da área técnica
    B.aux = ['CASA', 'FORA'].map(L => { const l = L === 'CASA' ? -1 : 1, k = this.kit[L]; return { a: this.pessoaBanco('aux' + L, 'tecnico', L, { camisa: k.camisa, detalhe: k.detalhe, calcao: '#1a2129', meia: '#1a2129' }, 52.5 + l * 9.4, 70.9, -PI / 2, { acao: 'tecnico' }), b: null }; });
    // quarto árbitro na linha do meio, do lado dos bancos, com a placa eletrônica
    const roupa = this.roupaJuiz ? this.roupaJuiz() : { camisa: '#f4d03a', detalhe: '#15181d', calcao: '#15181d', meia: '#15181d' }; B.q = { a: this.pessoaBanco('quarto', 'quarto', 'CASA', roupa, 52.5, 70.5, -PI / 2), b: null };
    const tex = B.texPlaca = this.textura(256, 148, () => {}), mp = this.guardar(new T.MeshBasicMaterial({ map: tex })), gp = this.guardar(new T.PlaneGeometry(.95, .55)), pl = B.placa = new T.Group();
    for (const r of [0, PI]) { const m = new T.Mesh(gp, mp); m.rotation.y = r; m.position.z = r ? -.026 : .026; pl.add(m); } /* as duas faces, fora da moldura */ pl.add(new T.Mesh(this.guardar(new T.BoxGeometry(1.01, .61, .04)), this.material(0x15191f))); pl.visible = false; this.s.add(pl); this.placaTexto('', '');
    // gandulas e os banquinhos deles
    const ban = this.juntar([[cil(.2, .19, .05, 12), '#d9532a', 0, ASSENTO - .1], [cil(.022, .026, ASSENTO - .12, 5), '#3a4652', .12, (ASSENTO - .12) / 2], [cil(.022, .026, ASSENTO - .12, 5), '#3a4652', -.07, (ASSENTO - .12) / 2, .1], [cil(.022, .026, ASSENTO - .12, 5), '#3a4652', -.07, (ASSENTO - .12) / 2, -.1]]);
    B.bancos = new T.InstancedMesh(ban, this.mCorpo, GANDULAS.length); B.bancos.frustumCulled = false; const o = new T.Object3D();
    GANDULAS.forEach(([x, y, d, nv], i) => { o.position.set(x - 52.5, 0, y - 34); o.updateMatrix(); B.bancos.setMatrixAt(i, o.matrix); B.gan.push({ a: this.pessoaBanco('gan' + i, 'gandula', 'CASA', GANDULA, x, y, d, { alt: ASSENTO, acao: 'banco', casa: [x, y, d], nivel: nv, fase: 'senta' }), b: null }); });
    this.s.add(B.bancos);
  },
  placaTexto(sai, entra) { // placa do quarto árbitro: sai em vermelho, entra em verde
    const tex = this.bc.texPlaca, g = tex.image.getContext('2d'), w = 256, h = 148; g.fillStyle = '#05080c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a3038'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [n, x, cor, seta] of [[sai, 66, '#ff3b30', 1], [entra, 190, '#35f06a', -1]]) { g.fillStyle = cor; g.font = '800 88px Arial'; g.fillText(String(n || ''), x, 84, 112); g.beginPath(); g.moveTo(x - 14, 22 - seta * 6); g.lineTo(x + 14, 22 - seta * 6); g.lineTo(x, 22 + seta * 8); g.fill(); }
    tex.needsUpdate = true;
  },
  beiraDoCampo(co, dt) { // a cada quadro, antes de desenhar
    const e = co.evento || {}, mostra = !this.semBanco && this.op.camera !== 'livre' && co.P.size > 13 && e.tipo !== 'ENTRADA' && this.camera !== 'penalti' && !this.trofeu && !!this.G;
    if (!this.bc) { if (!mostra) return; this.montarBeira(); }
    const B = this.bc, t = this.t || 0, nivel = this.nivel === undefined ? 1 : this.nivel, replay = e.tipo === 'REPLAY', vis = new Set();
    for (const a of co.P.values()) B.cache.set(a.id, a); // quem sai some de co.P na troca: guarda a última posição e a camisa
    for (const ev of this.eventosBanco(co)) { if (!ev || replay) continue; const L = ev.time;
      if (ev.tipo === 'CARTAO' && (L === 'CASA' || L === 'FORA')) (this.tecG = this.tecG || {})[L] = { acao: 'reclamaTec', de: t, ate: t + 3.2 };
      if (ev.tipo === 'SUBSTITUICAO' && (L === 'CASA' || L === 'FORA') && B.subs.length < 3) this.novaTroca(co, ev, L); }
    if (!mostra) { this.esconderBeira(); return; }
    this.aquecer(co, dt, t, nivel, vis); this.trocas(co, dt, t, vis); this.gandulas(co, dt, t, nivel, replay, vis);
    for (const x of B.aux) { if (nivel < 1) continue; const a = x.a, L = a.lado, festa = this.tGol !== undefined && t - this.tGol < 9, lt = this.lamT && this.lamT[L]; a.humor = festa ? (this.golLado === L ? 'festa' : 'lamenta') : lt !== undefined && t > lt && t - lt < 2.4 ? 'lamenta' : null; a.ta += dt; if (!x.b) x.b = this.bonecoBanco(a); this.posar(x.b, a, t); vis.add(x.b); }
    for (const b of this.todosBeira()) b.raiz.visible = vis.has(b);
  },
  todosBeira() { const B = this.bc, v = []; for (const x of [...B.aq, ...B.aux, B.q, ...B.gan]) if (x.b) v.push(x.b); for (const s of B.subs) for (const p of [s.E, s.S]) if (p && p.b) v.push(p.b); return v; },
  esconderBeira() { for (const b of this.todosBeira()) b.raiz.visible = false; if (this.bc.placa) this.bc.placa.visible = false; },
  aquecer(co, dt, t, nivel, vis) { // trote de um lado para o outro, alongamento, polichinelo e skipping, cada um no seu tempo
    for (const x of this.bc.aq) { const a = x.a; if (a.usado === 2 || nivel < a.nivel) continue; a.ta += dt;
      if (a.usado === 1) { if (this.andarAte(a, a.lado === 'CASA' ? -5 : 110, a.y, 5.2, dt)) { a.usado = 2; continue; } } // chamado: sai correndo para o banco
      else { const fase = Math.floor((t + a.ta0) / 7.5) % 4; if (fase === 0 || fase === 2) { a.acao = null; const alvo = a.ida ? a.x1 : a.x0; if (this.andarAte(a, alvo, a.y, 2.7, dt)) a.ida = 1 - a.ida; }
        else { const p = fase === 1 ? 'alonga' : (a.id.length + (a.ta0 | 0)) % 2 ? 'polichinelo' : 'joelho'; if (a.acao !== p) { a.acao = p; a.ta = 0; } this.olhar(a, PI / 2, dt); } }
      if (!x.b) x.b = this.bonecoBanco(a); this.posar(x.b, a, t); vis.add(x.b); }
  },
  novaTroca(co, ev, L) { // o técnico chama, um reserva que aquecia sai correndo e o substituto vai para a linha do meio
    const B = this.bc, t = this.t || 0, l = L === 'CASA' ? -1 : 1, k = B.subs.filter(s => s.L === L).length, real = co.P.get(ev.alvo), sai = B.cache.get(ev.autor);
    (this.tecG = this.tecG || {})[L] = { acao: 'acena', de: t, ate: t + 2.4 };
    const w = B.aq.find(x => x.a.lado === L && !x.a.usado && x.b && x.b.raiz.visible); if (w) w.a.usado = 1;
    const j = real ? real.j : { nome: '', num: '' }, sub = { L, l, t0: t, entra: ev.alvo, slot: real ? real.slot : ['MEI'], j, numSai: sai && sai.j ? sai.j.num : '', fim: false };
    sub.E = { a: this.pessoaBanco('E' + ev.alvo, 'aquece', L, B.colete[L], 52.5 + l * (12.5 + k * 1.2), 71.3, -PI / 2), fase: 'chama', b: null, de: t };
    if (sai && !co.P.has(ev.autor)) sub.S = { a: Object.assign(this.pessoaBanco(ev.autor, null, L, undefined, sai.x, sai.y, sai.dir || 0), { j: sai.j, slot: sai.slot, papel: undefined, kit: undefined }), fase: 'sai', b: null };
    sub.lx = 52.5 + l * (1.1 + k * 1.3); B.subs.push(sub); this.placaTexto(sub.numSai, j.num);
  },
  trocas(co, dt, t, vis) {
    const B = this.bc, Q = B.q; let placa = false;
    for (const s of B.subs) { const E = s.E, S = s.S, a = E.a, d = t - s.t0; a.ta += dt;
      if (E.fase === 'chama' && d > 1.2) { E.fase = 'tira'; a.acao = 'ergue'; a.ta = 0; } // tira o colete por cima da cabeça
      else if (E.fase === 'tira' && a.ta > 1.1) { this.tirarBoneco(E.b); E.b = null; Object.assign(a, { id: s.entra, papel: undefined, kit: undefined, j: s.j, slot: s.slot, acao: null }); E.fase = 'vai'; }
      else if (E.fase === 'vai') { if (this.andarAte(a, s.lx, 68.5, 2.6, dt)) { E.fase = 'espera'; E.tEsp = t; } }
      else if (E.fase === 'espera') { this.olhar(a, -PI / 2, dt); const perto = S && Math.hypot(S.a.x - a.x, S.a.y - a.y) < 2.4, placa = t - E.tEsp > 2.5; // fica uns segundos na linha com a placa no alto
        if (perto && placa && !s.toque) { s.toque = t; a.acao = S.a.acao = 'cumprimenta'; a.ta = S.a.ta = 0; } if (s.toque && t - s.toque > .9 || !perto && placa && d > 11 || d > 16) { E.fase = 'entra'; a.acao = null; if (S) S.a.acao = null; } }
      else if (E.fase === 'entra') { const r = co.P.get(s.entra); if (!r || this.andarAte(a, r.x, r.y, 6.8, dt) || d > 18) { E.fase = 'fim'; this.tirarBoneco(E.b); E.b = null; } }
      if (S && S.fase !== 'fim') { const b = S.a; b.ta += dt;
        if (S.fase === 'sai') { if (b.acao !== 'cumprimenta' && this.andarAte(b, s.lx + s.l * 1.6, 68.4, 2.3, dt)) this.olhar(b, Math.atan2(a.y - b.y, a.x - b.x), dt); if (E.fase === 'entra' || E.fase === 'fim' || d > 17) S.fase = 'banco'; } // espera o substituto na linha
        else if (S.fase === 'banco' && (b.acao !== 'cumprimenta' || b.ta > .9)) { b.acao = null; if (this.andarAte(b, 52.5 + s.l * 15, 71.4, 1.9, dt) || d > 30) { S.fase = 'fim'; this.tirarBoneco(S.b); S.b = null; } }
        if (S.fase !== 'fim') { if (!S.b) S.b = this.bonecoBanco(b, true); this.posar(S.b, b, t); vis.add(S.b); } }
      if (E.fase !== 'fim') { if (!E.b) E.b = this.bonecoBanco(a, E.fase === 'entra'); this.posar(E.b, a, t); vis.add(E.b); const r = this.bonecos.get(s.entra); if (r) r.raiz.visible = false; } // o que entra de verdade só aparece quando o substituto chega
      if (d > 1 && (E.fase === 'vai' || E.fase === 'espera' || E.fase === 'entra' && a.ta < 1.5 || E.fase === 'tira')) placa = true;
      s.fim = E.fase === 'fim' && (!S || S.fase === 'fim'); }
    B.subs = B.subs.filter(s => !s.fim);
    // quarto árbitro: aparece no nível médio ou durante a troca
    const a = Q.a, nivel = this.nivel === undefined ? 1 : this.nivel; if (!placa && nivel < 1 && !B.subs.length) { B.placa.visible = false; return; }
    if (placa) { if (a.acao !== 'ergue') { a.acao = 'ergue'; a.ta = 0; } } else a.acao = null; a.ta += dt; this.olhar(a, -PI / 2, dt);
    if (!Q.b) Q.b = this.bonecoBanco(a, true); this.posar(Q.b, a, t); vis.add(Q.b);
    const sobe = placa ? lim(a.ta * 1.6, 0, 1) : 0; B.placa.visible = sobe > .3; B.placa.position.set(a.x - 52.5, 1.9 + 1.05 * sobe, a.y - 34 + .05);
  },
  gandulas(co, dt, t, nivel, replay, vis) { // buscam a bola que sai e voltam para o banquinho
    const B = this.bc, G = B.gan, b0 = co.bola, n = G.filter(g => g.a.nivel <= nivel).length; B.bancos.count = n;
    const fora = !replay && (b0.x < -.4 || b0.x > 105.4 || b0.y < -.4 || b0.y > 68.4) && !(Math.abs(b0.y - 34) < 4 && (b0.z || 0) < 2.6 && (b0.x < 0 || b0.x > 105));
    if (fora && !B.bolaFora) { let m = null, dm = 42; for (const g of G) { if (g.a.nivel > nivel || g.a.fase !== 'senta') continue; const d = Math.hypot(g.a.x - b0.x, g.a.y - b0.y); if (d < dm) { dm = d; m = g; } }
      if (m) Object.assign(m.a, { fase: 'vai', alvo: [lim(b0.x, -4.6, 109.6), lim(b0.y, -4.9, 72.9)], alt: 0, acao: null }); }
    B.bolaFora = fora;
    G.forEach((g, i) => { const a = g.a; if (a.nivel > nivel) return; a.ta += dt; const [hx, hy, hd] = a.casa, meio = Math.atan2(34 - a.y, 52.5 - a.x);
      if (a.fase === 'vai') { if (this.andarAte(a, a.alvo[0], a.alvo[1], 5.4, dt)) { a.fase = 'pega'; a.acao = 'pegabola'; a.ta = 0; } }
      else if (a.fase === 'pega') { this.olhar(a, meio, dt); if (a.ta > 1) { a.fase = 'joga'; a.acao = 'devolve'; a.ta = 0; } }
      else if (a.fase === 'joga') { this.olhar(a, meio, dt); if (a.ta > .75) { a.fase = 'volta'; a.acao = null; } }
      else if (a.fase === 'volta') { if (this.andarAte(a, hx, hy, 2.3, dt)) { a.fase = 'senta'; a.alt = ASSENTO; a.acao = 'banco'; a.dir = hd; a.ta = 0; } }
      else this.olhar(a, hd, dt);
      if (!g.b) { g.b = this.bonecoBanco(a); const m = g.mao = new T.Mesh(this.bola.geometry, this.bola.material); m.position.y = -.3; m.scale.setScalar(.92); m.visible = false; g.b.cotovelos[1].add(m); }
      g.mao.visible = a.fase === 'pega' && a.ta > .45 || a.fase === 'joga' && a.ta < .42;
      if (a.fase !== 'senta' || (B.n + i) % 3 === 0 || !g.pronto) { this.posar(g.b, a, t); g.pronto = true; } vis.add(g.b); }); // sentado e parado: atualiza um quadro a cada três
    B.n++;
  }
});
Leitor3D.GANCHOS.push(function (co, dt) { this.beiraDoCampo(co, dt); });
})(window);
