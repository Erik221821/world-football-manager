/* COREOGRAFIA: transforma o log em posições de bola e jogadores. Compartilhada pelos leitores 2D e 3D. */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor, GK = raiz.WFM.Goleiro, SEM_BOLA = { TATICA: 1, CONVERSA: 1, SUBSTITUICAO: 1, PERIODO: 1, CARTAO: 1, LESAO: 1 };
const PARADA = { SAIDA: 1, TIRO_META: 1, ESCANTEIO: 1, PENALTI: 1, COBRANCA_FALTA: 1 };
const mix = (a, b, t) => a + (b - a) * t, suave = t => t * t * (3 - 2 * t);
const ALT_CAB = 2.65; // altura da bola (do chão até a base dela) quando encontra a testa de quem salta para cabecear, na escala dos bonecos
const gIdDe = (q, L) => { const p = q[L].find(p => p.slot[0] === 'GOL'); return p && p.id; };

class Coreografia {
  constructor(partida) {
    this.info = {}; this.P = new Map(); this.ultimo = null; this.bola = { x: 52.5, y: 34, z: 0 };
    for (const L of ['casa', 'fora']) partida.cfg[L].time.jogadores.forEach(j => this.info[j.id] = { j, lado: L.toUpperCase() });
    this.trocar(partida);
  }
  trocar(partida) { this.partida = partida; this.mov = partida.eventos.filter(e => !SEM_BOLA[e.tipo]); this.im = 0; this.iq = 0; }
  achar(v, i, tl) { // avança ou volta o índice até o último item com tl <= atual
    while (i > 0 && v[i].tl > tl) i--;
    while (i + 1 < v.length && v[i + 1].tl <= tl) i++;
    return i;
  }
  atualizar(tl, dt, ritmo) {
    const salto = this.ultimo === null || Math.abs(tl - this.ultimo) > Math.max(30, dt * ritmo * 4); this.ultimo = tl;
    this.im = this.achar(this.mov, this.im, tl); this.iq = this.achar(this.partida.quadros, this.iq, tl);
    const e = this.mov[this.im], n = this.mov[this.im + 1], q = this.partida.quadros[this.iq], B = this.bola;
    const f = e.dur ? M.clamp((tl - e.tl) / e.dur, 0, 1) : 1, fimE = e.tl + e.dur;
    const g = n ? M.clamp((tl - fimE) / Math.max(.5, n.tl - fimE), 0, 1) : 0;
    const chute = e.tipo === 'FINALIZACAO' || e.tipo === 'PENALTI', gol = e.tipo === 'GOL', rr = Math.max(.3, ritmo || 1), real = s => s / rr; // segundos de jogo -> segundos na tela
    // cruzamento para cabeceio: o voo vai até o instante do cabeceio, no ponto de onde ele sai (a bola não fica parada no ar)
    const cab = e.tipo === 'CRUZAMENTO' && n && n.cabeca && n.tipo === 'FINALIZACAO', fv = cab ? M.clamp((tl - e.tl) / Math.max(.5, n.tl - e.tl), 0, 1) : f, pf = cab ? n.pos_inicio : e.pos_fim;
    // ---- bola ----
    B.z = 0;
    if (fv < 1) {
      const t = chute ? fv : fv * (1.35 - .35 * fv); // passes perdem velocidade
      B.x = mix(e.pos_inicio[0], pf[0], t); B.y = mix(e.pos_inicio[1], pf[1], t);
      const d = Math.hypot(pf[0] - e.pos_inicio[0], pf[1] - e.pos_inicio[1]), arco = 4 * fv * (1 - fv);
      if (e.tipo === 'CRUZAMENTO') B.z = arco * Math.min(8, d * .2) + fv * (cab ? ALT_CAB : 1.2);
      else if (e.tipo === 'CORTE') B.z = arco * 4 + (1 - fv) * ALT_CAB;
      else if (chute) B.z = mix(e.cabeca ? ALT_CAB : 0, e.alt || 0, fv) + arco * Math.min(2, d * .05);
      else if (e.tipo === 'PASSE' && d > 32) B.z = arco * Math.min(5, (d - 28) * .22); // só o lançamento longo sobe; o passe curto vai rasteiro
    } else {
      const para = n && !gol ? n.pos_inicio : e.pos_fim;
      let t = n && PARADA[n.tipo] ? suave(M.clamp((g - .55) / .4, 0, 1)) : g;
      if (gol) t = 0;
      B.x = mix(e.pos_fim[0], para[0], t); B.y = mix(e.pos_fim[1], para[1], t);
    }
    // defesa do goleiro: se agarrou, a bola fica nas mãos dele até ele repor; se espalmou (vira escanteio), ela sai
    const ich = chute ? this.im : e.tipo === 'DEFESA' ? this.im - 1 : -1, sh = ich >= 0 ? this.mov[ich] : null;
    if (sh && sh.resultado === 'DEFENDIDO' && (chute ? f >= 1 : true)) {
      const dz = this.mov[ich + 1] && this.mov[ich + 1].tipo === 'DEFESA' ? ich + 1 : -1, dep = this.mov[(dz < 0 ? ich : dz) + 1], agarrou = !dep || dep.tipo !== 'ESCANTEIO', G = this.P.get(gIdDe(q, sh.time === 'CASA' ? 'FORA' : 'CASA'));
      if (agarrou && G && (!dep || tl < dep.tl - .3)) { const caiu = G.acao === 'mergulha', campo = G.x > 52.5 ? -1 : 1, k = M.clamp((tl - (sh.tl + sh.dur)) * 1.6, 0, 1);
        if (caiu) { B.x = sh.pos_fim[0]; B.y = sh.pos_fim[1]; B.z = mix(sh.alt || .4, .22, k); } // no chão com ele, abraçado à bola
        else { B.x = G.x + campo * .32; B.y = G.y; B.z = 1.05; } } // de pé, bola presa junto ao peito
      else if (!agarrou && dep && tl < dep.tl) { // espalmou: a bola bate na luva e sai pela linha de fundo, depois vai para o escanteio
        const t0 = sh.tl + sh.dur, u = M.clamp((tl - t0) / 1.4, 0, 1), gl = suave(M.clamp(((tl - t0) / Math.max(.5, dep.tl - t0) - .55) / .4, 0, 1));
        const sx = sh.pos_fim[0] > 52.5 ? 1 : -1, sy = sh.pos_fim[1] >= 34 ? 1 : -1, z = mix(sh.alt || .4, 0, u) + 1.6 * u * (1 - u) * 4;
        B.x = mix(sh.pos_fim[0] + sx * 2.4 * u, dep.pos_inicio[0], gl); B.y = mix(sh.pos_fim[1] + sy * 3 * u, dep.pos_inicio[1], gl); B.z = z * (1 - gl);
      }
    }
    // ---- quem tem a posse ----
    let posse = e.time || 'CASA';
    if (e.tipo === 'FALTA') posse = posse === 'CASA' ? 'FORA' : 'CASA';
    if (gol && n) posse = n.time;
    const prox = n && n.tipo === 'SAIDA' && (gol ? g > .5 : g > .2);
    const saida = e.tipo === 'SAIDA' || prox;
    // ---- alvos especiais ----
    const alvo = {}, acao = {}, vFim = r => Math.max(.12, r / Math.max(1, ritmo));
    const acaoTa = {}, olhar = {}, por = (id, x, y, tempo, a, ta, ol) => { if (id) { alvo[id] = [x, y, tempo]; if (a) acao[id] = a; if (ta !== undefined) acaoTa[id] = ta; if (ol) olhar[id] = ol; } };
    const gId = L => gIdDe(q, L), BATE = .2; // a batida na bola (pé ou testa) acontece .2 s depois do começo da pose
    const recebe = v => { const dx = v.pos_fim[0] - v.pos_inicio[0], dy = v.pos_fim[1] - v.pos_inicio[1], d = Math.hypot(dx, dy) || 1, k = v.tipo === 'CRUZAMENTO' ? 0 : .55; return [v.pos_fim[0] + dx / d * k, v.pos_fim[1] + dy / d * k]; }; // a bola chega no pé, não no meio do corpo
    if (n && n.autor && !gol && f >= 1 && n.tipo !== 'GOL' && n.tipo !== 'DEFESA' && n.tipo !== 'VAR' && e.tipo !== 'VAR') { // quem vai tocar já se ajeita na bola e arma o chute no tempo certo
      const r = real(n.tl - tl), bate = (n.tipo === 'PASSE' || n.tipo === 'CRUZAMENTO' || n.tipo === 'FINALIZACAO' || n.tipo === 'PENALTI') && r < BATE;
      por(n.autor, n.pos_inicio[0], n.pos_inicio[1], vFim(n.tl - tl), bate ? (n.cabeca ? 'cabeceia' : 'chuta') : null, bate ? BATE - r : undefined, r < 1.2 ? n.pos_fim : null); } // e já se vira para onde vai mandar a bola
    if (n && (n.tipo === 'PASSE' || n.tipo === 'CRUZAMENTO') && n.alvo && f >= 1 && !gol) { const [x, y] = recebe(n); por(n.alvo, x, y, vFim(n.tl + n.dur - tl)); } // quem recebe o próximo passe já vai para lá antes
    if (e.tipo === 'PASSE' || e.tipo === 'CRUZAMENTO') {
      const chega = real(fimE - tl), dom = e.tipo === 'PASSE' && (!n || n.autor !== e.alvo || real(n.tl - tl) > .45); // domínio: amortece virado para a bola
      if (fv < 1) { por(e.autor, e.pos_inicio[0], e.pos_inicio[1], .3, f < .3 ? 'chuta' : null, undefined, f < .3 ? pf : null); const [x, y] = cab ? pf : recebe(e); if (!cab || !alvo[e.alvo]) por(e.alvo, x, y, vFim((cab ? n.tl : fimE) - tl), dom && chega < .25 ? 'domina' : null, dom && chega < .25 ? .25 - chega : undefined, chega < 1 ? e.pos_inicio : null); }
      else por(e.alvo, B.x, B.y, .12, acao[e.alvo] || (dom && real(tl - fimE) < .3 ? 'domina' : null), acaoTa[e.alvo], olhar[e.alvo]); // segue a bola; se já vai tocar de novo, mantém a pose do toque
    } else if (chute) {
      por(e.autor, e.pos_inicio[0], e.pos_inicio[1], .2, f < .5 ? (e.cabeca ? 'cabeceia' : 'chuta') : null, undefined, f < .5 ? e.pos_fim : null);
    } else if (gol) {
      const casa = e.time === 'CASA', cx = casa ? 99 : 6, cy = B.y > 34 ? 62 : 6; let k = 0;
      por(e.autor, cx, cy, 2.2, 'comemora');
      for (const p of q[e.time]) if (p.id !== e.autor && p.slot[0] !== 'GOL' && k < 5) { k++; por(p.id, cx + (casa ? -1 : 1) * (2 + k % 3 * 1.6), cy + (k - 3) * 1.7, 2.8, 'comemora'); }
      for (const p of q[e.time === 'CASA' ? 'FORA' : 'CASA']) acao[p.id] = 'lamenta';
    } else if (e.autor && f < 1 && e.tipo !== 'FALTA') por(e.autor, e.tipo === 'CORTE' ? e.pos_inicio[0] : B.x, e.tipo === 'CORTE' ? e.pos_inicio[1] : B.y, .15, e.tipo === 'CORTE' ? 'cabeceia' : e.tipo === 'ESCANTEIO' ? null : null);
    if (e.tipo === 'FALTA') { por(e.alvo, e.pos_inicio[0], e.pos_inicio[1], .2, g < .6 ? 'caido' : null); por(e.autor, e.pos_inicio[0] + 1.2, e.pos_inicio[1] + .8, .3); }
    if (e.tipo === 'CONFUSAO' && g < .7) [e.autor, e.alvo].concat(e.quem || []).forEach((id, i) => { const a = i * 2.4, r = i < 2 ? .42 : 1.1 + i * .16, m = Math.sin(tl * 2.2 + i) * .18; por(id, M.clamp(e.pos_inicio[0] + Math.cos(a) * r + m, 1, 104), M.clamp(e.pos_inicio[1] + Math.sin(a) * r, 1, 67), i < 2 ? .5 : 1.4, 'empurra'); });
    // goleiro no chute
    const ch = chute ? e : (gol || e.tipo === 'DEFESA' || e.tipo === 'VAR') && this.im > 0 ? this.mov[this.im - 1] : null;
    if (ch && (ch.tipo === 'FINALIZACAO' || ch.tipo === 'PENALTI') && (chute || tl - e.tl < 3)) {
      const L = ch.time === 'CASA' ? 'FORA' : 'CASA', id = gId(L), pen = ch.tipo === 'PENALTI', xg = L === 'CASA' ? 1.3 : 103.7, gy = 34 + (pen ? 0 : (ch.pos_inicio[1] - 34) * .08), s = pen ? (ch.ladoGoleiro - 1) * (ch.time === 'CASA' ? 1 : -1) : undefined;
      if (this.chSalto !== ch) { this.chSalto = ch; this.plano = GK.plano(gy, ch.pos_fim[1], ch.alt || .4, ch.resultado === 'DEFENDIDO', s); }
      if (ch.resultado !== 'BLOQUEADO') {
        if (chute && real((1 - f) * e.dur) > .3) por(id, xg, 34 + (ch.tipo === 'PENALTI' ? 0 : (ch.pos_inicio[1] - 34) * .08), .2); // espera a bola: o salto sai para as luvas chegarem junto com ela
        else { const p = this.plano, q = this.P.get(id), deitado = !chute && !p.parado && real(tl - (ch.tl + ch.dur)) > 1.2; por(id, xg, GK.corpo(p).y, .25, p.parado ? 'defende' : deitado ? 'levanta' : 'mergulha'); if (q) q.salto = p; }
      }
    }
    // marcação: os dois defensores mais próximos pressionam a bola
    const rival = posse === 'CASA' ? 'FORA' : 'CASA', penal = e.tipo === 'PENALTI' || (n && n.tipo === 'PENALTI' && g > .25);
    if (!saida && !gol && !penal && e.tipo !== 'CONFUSAO' && !(n && PARADA[n.tipo])) {
      const s = rival === 'CASA' ? -1 : 1;
      q[rival].filter(p => p.slot[0] !== 'GOL' && !alvo[p.id]).map(p => { const a = this.P.get(p.id); return { id: p.id, d: a ? Math.hypot(a.x - B.x, a.y - B.y) : 99 }; })
        .sort((a, b) => a.d - b.d).slice(0, 2).forEach((p, i) => { if (p.d < 22) por(p.id, B.x + s * (1.6 + i * 3), B.y + (i ? 2.5 : .4), .5); });
    }
    const parada = e.tipo === 'ESCANTEIO' || (n && (n.tipo === 'ESCANTEIO' || n.tipo === 'COBRANCA_FALTA') && g > .3) || e.tipo === 'COBRANCA_FALTA';
    const tParada = parada ? (e.tipo === 'ESCANTEIO' || e.tipo === 'COBRANCA_FALTA' ? e.time : n.time) : null;
    // ---- move todo mundo ----
    const vistos = new Set();
    for (const L of ['CASA', 'FORA']) q[L].forEach((p, i) => {
      vistos.add(p.id);
      let a = this.P.get(p.id);
      const bu = L === 'CASA' ? B.x : 105 - B.x, bv = L === 'CASA' ? B.y : 68 - B.y, tem = L === posse;
      let [u, v] = M.posTatica(p.slot, bu, bv, tem), tempo = 0;
      if (p.slot[0] !== 'GOL') {
        if (saida) { u = Math.min(50, p.slot[1] * .72 + 2); v = p.slot[2]; if (p.slot[0] === 'ATA' && L === (e.tipo === 'SAIDA' ? e.time : n.time)) u = Math.min(52, u + 3); }
        else if (penal) { const at = L === (e.tipo === 'PENALTI' ? e.time : n.time); u = at ? Math.min(86, p.slot[1] + 18) : Math.max(19, p.slot[1] - 10); }
        else if (tParada) {
          if (L === tParada && (p.slot[0] === 'ZAG' || p.slot[0] === 'ATA' || (p.slot[0] === 'MEI' && i % 2))) { u = 91 + (i * 37 % 8); v = 25 + (i * 53 % 18); }
          else if (L !== tParada && p.slot[0] !== 'ATA') { u = 4.5 + (i * 41 % 10); v = 25.5 + (i * 29 % 17); }
        } else { u += Math.sin(tl * .07 + i * 1.7) * 1.4; v += Math.cos(tl * .06 + i * 2.3) * 1.6; }
      }
      let x = L === 'CASA' ? u : 105 - u, y = L === 'CASA' ? v : 68 - v;
      if (alvo[p.id]) [x, y, tempo] = alvo[p.id];
      if (!a) { a = { id: p.id, lado: L, j: this.info[p.id].j, x: salto ? x : 52.5, y: salto ? y : -1, vel: 0, dir: L === 'CASA' ? 0 : Math.PI, passo: i, acao: null, ta: 0 }; this.P.set(p.id, a); }
      if (salto) { a.x = x; a.y = y; a.vel = 0; }
      else if (dt > 0) {
        const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), k = Math.max(1, Math.min(4, ritmo / 12));
        const vm = tempo ? M.clamp(d / Math.max(tempo, dt), 5, 34 * k) : Math.min(d * 2.2, 8.5 * k), passo = Math.min(d, vm * dt);
        if (d > .02) { a.x += dx / d * passo; a.y += dy / d * passo; }
        const vr = passo / dt; a.vel += (vr - a.vel) * Math.min(1, dt * 10); a.passo += passo * 1.5;
        const parado = a.vel < 1.2, alvoDir = parado ? Math.atan2(B.y - a.y, B.x - a.x) : Math.atan2(dy, dx);
        let dd = alvoDir - a.dir; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); a.dir += dd * Math.min(1, dt * 9); const ol = olhar[p.id]; if (ol) { let d2 = Math.atan2(ol[1] - a.y, ol[0] - a.x) - a.dir; d2 = Math.atan2(Math.sin(d2), Math.cos(d2)); a.dir += d2 * Math.min(1, dt * 14); } // no toque, o corpo fica de frente para o destino da bola
      }
      const ac = acao[p.id] || null; if (ac !== a.acao) { a.acao = ac; a.ta = 0; } else a.ta += dt; if (acaoTa[p.id] !== undefined && ac) a.ta = Math.max(a.ta, acaoTa[p.id]); // toque sincronizado com a chegada da bola
      if (ac === 'mergulha') a.lado_m = a.salto ? a.salto.s : y >= 34 ? 1 : -1;
      a.slot = p.slot;
    });
    for (const id of this.P.keys()) if (!vistos.has(id)) this.P.delete(id);
    this.evento = e; this.posse = posse;
    this.dono = chute || gol ? null : f >= 1 && n && !PARADA[n.tipo] ? n.autor : null;
  }
}
raiz.WFM.Coreografia = Coreografia;
if (typeof module !== 'undefined' && module.exports) module.exports = Coreografia;
})(typeof window !== 'undefined' ? window : globalThis);
