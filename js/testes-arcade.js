/* TESTES DA PARTIDA NO CONTROLE (recursos novos): ajustes de jogabilidade, tática rápida, escanteio ensaiado, contadores do treino,
   cenas do tutorial, narração com contexto, botões ajustáveis, modo foto e a gravação para rever o lance.
   Entram na mesma lista de testes.js (tela "Testes" e node testes/rodar.js). */
(function (raiz) {
'use strict';
const WF = raiz.WFM, T = WF && WF.Testes; if (!T) return;
const ok = (c, m) => { if (!c) throw new Error(m); };
const cfg = (s, x) => { const t = WF.Dados.criarTimes(2026, 8); return { seed: s, casa: { time: t[0], formacao: '4-3-3' }, fora: { time: t[1], formacao: '4-4-2' }, regras: {}, ...(x || {}) }; };
const novo = (s, o, x) => new WF.Arcade(cfg(s, x), { minutos: 2, modo: 'dls', dificuldade: 'normal', humanos: { CASA: true }, ...(o || {}) });
const rodar = (J, seg, c) => { for (let i = 0; i < seg * 60; i++) { J.atualizar(1 / 60, { CASA: typeof c === 'function' ? c(J, i) : c || { x: 0, y: 0 } }); if (J.fase === 'intervalo') J.segundoTempo(); } };
T.LISTA.push(
  ['AR1', 'Jogabilidade: velocidade, ajuda no passe e defesa automática', () => {
    const A = WF.Arcade; if (!A || !A.AJUDA) return 'Sem o modo no controle';
    const a = novo(1), b = novo(1, { velocidade: 1.15 }), c = novo(1, { velocidade: .85 }); rodar(a, 10); rodar(b, 10); rodar(c, 10);
    ok(b.relogio > a.relogio * 1.1 && c.relogio < a.relogio * .9, 'a velocidade não mudou o ritmo do jogo'); ok(Math.abs(b.min - a.min) < .05 && Math.abs(c.min - a.min) < .05, 'o relógio da partida não pode mudar com a velocidade');
    const m = novo(2, { ajuda: 'manual', dificuldade: 'facil' }), s = novo(2, { ajuda: 'assistido', dificuldade: 'lenda' }); ok(m.aj < .2 && m.ajChute > 1 && s.aj === 1 && s.ajChute < 1, 'ajuda escolhida não vale mais que a dificuldade');
    ok(novo(3).autoDef === 1 && novo(3, { autoDef: 0 }).autoDef === 0 && novo(3, { autoDef: 9 }).autoDef === 2, 'defesa automática fora de 0 a 2');
    if (!WF.Treino) return 'velocidade e ajuda conferidas (sem o treino para montar a cena da defesa)';
    const dist = n => { const J = novo(4, { autoDef: n }); J.ritmo = 0; WF.Treino.cena(J, 'rival'); J.calmo.FORA = true; const eu = J.ctl.CASA, r = J.com; ok(eu && r && r.lado === 'FORA', 'cena sem rival com a bola'); eu.x = r.x - 9; eu.y = r.y; const d0 = Math.hypot(eu.x - r.x, eu.y - r.y); for (let i = 0; i < 50; i++) J.atualizar(1 / 60, { CASA: { x: 0, y: 0 } }); return d0 - Math.hypot(eu.x - J.com.x, eu.y - J.com.y); }; // quanto o seu jogador andou até o rival sem você mexer
    const d0 = dist(0), d2 = dist(2); ok(d2 > d0 + .5, `com "bastante" o seu jogador devia ir sozinho no rival (${d2.toFixed(1)} x ${d0.toFixed(1)} m)`);
    return `relógio igual em 3 velocidades; sem mexer, seu jogador foi ${d2.toFixed(1)} m na direção do rival (bastante) x ${d0.toFixed(1)} m (nada)`;
  }],
  ['AR2', 'Tática rápida: postura, pressão alta e linha mudam o time sem pausar', () => {
    const A = WF.Arcade; if (!A || !A.prototype.taticaRapida) return 'Sem a tática rápida';
    const media = k => { const J = novo(5); if (k) J.taticaRapida('CASA', k); const T = J.T.CASA; let s = 0, n = 0; for (const w of [0, .6]) for (const a of T.campo) if (a.slot[0] !== 'GOL') { s += J.lugarIA(a, T, 'CASA', { w, u: 50, v: 34 }, 80, null, 1 / 60)[0]; n++; } return s / n; }; // mesmo lance, só muda a tática
    const r = media('retranca'), e = media(null), at = media('ataque'); ok(r < e && e < at, `o time não muda de altura: retranca ${r.toFixed(1)}, equilibrado ${e.toFixed(1)}, ataque ${at.toFixed(1)}`);
    const J = novo(6); let n = 0; for (let i = 0; i < 10; i++) J.atualizar(1 / 60, { CASA: { x: 0, y: 0, cmd: { n: 77, t: 'tat', v: 'pressao' } } }); n = J.eventos.filter(x => x.tipo === 'TATICA').length; ok(n === 1 && J.T.CASA.tatica.pressao === 1, 'o comando repetido deve valer uma vez só');
    J.atualizar(1 / 60, { CASA: { x: 0, y: 0, cmd: { n: 78, t: 'tat', v: 'linha' } } }); ok(J.T.CASA.tatica.linha === 1 && J.ultTatica.k === 'linha', 'linha alta não ligou');
    const f = new WF.Narrador(J.cfg).frase(J.eventos.filter(x => x.tipo === 'TATICA').pop()); ok(/linha/.test(f), 'a narração não falou da tática');
    const P = novo(7, { trava: { L: 'CASA', id: J.T.CASA.campo[9].id } }); P.atualizar(1 / 60, { CASA: { x: 0, y: 0, cmd: { n: 1, t: 'tat', v: 'ataque' } } }); ok(!P.eventos.some(x => x.tipo === 'TATICA'), 'na carreira de jogador quem joga não é o técnico');
    return `altura média do time: retranca ${r.toFixed(1)} m · equilibrado ${e.toFixed(1)} m · ataque total ${at.toFixed(1)} m`;
  }],
  ['AR3', 'Escanteio ensaiado: alvo, posições, corrida e cobrança curta', () => {
    const A = WF.Arcade; if (!A || !A.ENSAIOS) return 'Sem jogadas ensaiadas'; const v = [];
    for (const [tipo, L, x] of [['primeiro', 'CASA', 104.7], ['segundo', 'CASA', 104.7], ['rebote', 'FORA', .3]]) {
      const J = novo(8, { humanos: { CASA: true, FORA: true } }); J.parar('ESCANTEIO', L, x, .3, true); ok(J.ensaio(L, tipo), 'não aceitou ' + tipo); const D = J.pd, cv = J.v(L, J.bola.y) < 34 ? -1 : 1, E = A.ENSAIOS[tipo];
      ok(Math.abs(J.u(L, D.alvo.x) - E.alvo[0]) < .01 && Math.abs(J.v(L, D.alvo.y) - (34 + cv * E.alvo[1])) < .01, 'alvo errado em ' + tipo); const p = D.alvos.get(D.area[0]); ok(Math.abs(J.u(L, p[0]) - E.ini[0][0]) < .5, 'atacante não foi para o lugar da jogada ' + tipo);
      let k = 0; while (J.fase === 'parada' && k++ < 900) J.atualizar(1 / 60, { [L]: { x: 0, y: 0, chute: k > 140 && k < 175 } }); ok(J.fase !== 'parada', 'não cobrou ' + tipo); ok(J.T[L].campo.some(a => a.ensaio), 'ninguém correu na jogada ' + tipo); v.push(tipo);
    }
    const J = novo(9); J.parar('ESCANTEIO', 'CASA', 104.7, 67.7, true); ok(!J.ensaio('FORA', 'curto'), 'quem defende não escolhe a jogada'); J.atualizar(1 / 60, { CASA: { x: 0, y: 0, cmd: { n: 5, t: 'ens', v: 'curto' } } }); ok(J.pd.ensaio === 'curto', 'comando de jogada não chegou'); let k = 0; while (J.fase === 'parada' && k++ < 600) J.atualizar(1 / 60, { CASA: { x: 0, y: 0 } }); ok(J.passe && !J.passe.alto || J.com && J.com.lado === 'CASA', 'cobrança curta não saiu rasteira'); v.push('curto');
    return 'jogadas: ' + v.join(', ');
  }],
  ['AR4', 'Treino: cenas do tutorial e o que a pessoa fez', () => {
    const Tr = WF.Treino; if (!Tr || !Tr.cena) return 'Sem o treino'; const J = novo(10, { minutos: 3 }, { treino: true }); J.ritmo = 0;
    for (const P of Tr.PASSOS) { const dono = Tr.cena(J, P.cena); if (P.cena === 'falta' || P.cena === 'penalti') ok(J.fase === 'parada' && J.pd.time === 'CASA', 'bola parada errada: ' + P.id); else { ok(J.fase === 'jogo' && J.com === dono, 'cena sem dono da bola: ' + P.id); ok(dono.lado === (P.cena === 'rival' ? 'FORA' : 'CASA'), 'bola com o time errado: ' + P.id); } for (const a of J.P.values()) ok(isFinite(a.x + a.y) && a.x >= 0 && a.x <= 105, 'jogador fora do campo'); }
    Tr.cena(J, 'meio'); const eu = J.ctl.CASA; ok(eu === J.com, 'a pessoa não ficou com quem tem a bola'); let t = 0; while (!J.feitos.passe && t++ < 120) J.atualizar(1 / 60, { CASA: { x: 1, y: 0, passe: t > 20 && t < 30 } }); ok(J.feitos.passe >= 1, 'passe não contou');
    Tr.cena(J, 'frente'); t = 0; while (!J.feitos.chute && t++ < 240) J.atualizar(1 / 60, { CASA: { x: 1, y: 0, chute: t > 10 && t < 100 } }); ok(J.feitos.chute >= 1 && J.feitos.chuteForte >= 1, 'chute com força não contou');
    Tr.cena(J, 'penalti'); t = 0; while (!J.feitos.penalti && t++ < 900) J.atualizar(1 / 60, { CASA: { x: 0, y: 0, chute: t > 120 && t < 160 } }); ok(J.feitos.penalti === 1, 'pênalti não contou');
    ok(J.min === 0, 'no treino o relógio não anda'); const r = Tr.rotulos({ dev: 2, modo: 'pes' }); ok(/✕/.test(r.b('passe')) && r.mover === 'a alavanca', 'rótulos do celular errados');
    return `${Tr.PASSOS.length} passos montados; contou ${Object.entries(J.feitos).filter(x => x[1] >= 1).map(x => x[0]).join(', ')}`;
  }],
  ['AR5', 'Narração com contexto: hat-trick, estreia, acréscimos, clássico e pênalti defendido', () => {
    const N = WF.Narrador; if (!N || !N.prototype.contexto) return 'Sem narração com contexto'; const c = cfg(11, { regras: { classico: true }, contexto: { seqGols: {}, golsClube: {} } }), a = c.casa.time.jogadores[9], b = c.casa.time.jogadores[8], g = c.fora.time.jogadores[0]; a.jogos = 3; b.jogos = 0; c.contexto.seqGols[a.id] = 3;
    const n = new N(c); let id = 0; const gol = (autor, p, x) => n.frase({ id: id++, tipo: 'GOL', time: 'CASA', autor: autor.id, placar: p, minuto: 30, acrescimo: 0, periodo: 1, ...(x || {}) });
    ok(/PERIODO|clássico/i.test(n.frase({ id: id++, tipo: 'PERIODO', resultado: 'INICIO', periodo: 1 })), 'não avisou que é clássico');
    const f1 = gol(a, [1, 0]); ok(/4º jogo seguido/.test(f1) && /clássico/i.test(f1), 'faltou a sequência ou o clássico: ' + f1);
    const f2 = gol(a, [2, 0]); ok(/segundo dele|Dois|De novo/i.test(f2), 'não contou o segundo gol: ' + f2); const f3 = gol(a, [3, 0]); ok(/hat-trick|Três/i.test(f3), 'faltou o hat-trick: ' + f3);
    ok(/estreia/i.test(gol(b, [4, 0])), 'faltou o gol na estreia'); c.contexto.golsClube[b.id] = 0;
    ok(/apagar das luzes|acréscimos|último suspiro/i.test(gol(b, [5, 4], { minuto: 90, acrescimo: 3, periodo: 2 })), 'faltou o gol nos acréscimos');
    n.frase({ id: id++, tipo: 'PENALTI', resultado: 'DEFENDIDO', time: 'FORA', autor: c.fora.time.jogadores[9].id }); const d = n.frase({ id: id++, tipo: 'DEFESA', resultado: 'DIFICIL', time: 'CASA', autor: g.id });
    ok(/pênalti|cobrança|canto/i.test(d) && d.includes(c.fora.time.jogadores[9].nome), 'faltou o goleiro pegando o pênalti: ' + d);
    return f3;
  }],
  ['AR6', 'Botões ajustáveis, modo foto, predefinições e gravação para rever', () => {
    const BA = WF.BotoesAjuste, MF = WF.ModoFoto, AJ = WF.AjustesJogo; if (!BA || !MF || !AJ) return 'Sem os módulos de tela';
    const l = BA.limpo({ tam: 9, alfa: .1, canhoto: 1, pos: { 'd:a': [10.4, -3], ruim: ['x', 2], 'e:manche': [1, 2, 3] } }); ok(l.tam === 1.5 && l.alfa === .3 && l.canhoto === true && l.pos['d:a'][0] === 10 && !l.pos.ruim && !l.pos['e:manche'], 'ajuste de botões aceitou valor ruim');
    ok(BA.chave({ canhoto: true }, 'a') !== BA.chave({ canhoto: false }, 'a'), 'mão esquerda devia ter posições próprias');
    const p = MF.limitar({ x: 0, z: 0, yaw: 0, pitch: 3, dist: 1, fov: 5 }), o = MF.orbita(p); ok(p.pitch <= 1.45 && p.dist >= 3 && p.fov >= 15 && o.de[1] > 0 && o.para[1] > 0, 'câmera da foto fora do limite');
    const op = { velJogo: 1, ajuda: 'semi', autoDef: 1, dificuldade: 'normal', tempoArcade: 3 }; ok(AJ.preset(op) === 'meu', 'predefinição errada'); AJ.aplicarPreset(op, 'casual'); ok(AJ.preset(op) === 'casual' && op.autoDef === 2 && op.ajuda === 'assistido', 'casual não aplicou'); AJ.aplicarPreset(op, 'realista'); ok(AJ.preset(op) === 'realista' && op.ajuda === 'manual', 'realista não aplicou');
    const J = novo(12); rodar(J, 12); ok(J.fitas.length >= 300 && J.fitas.length <= 330, 'gravação curta para rever ~10 s: ' + J.fitas.length); const f = J.fitas[J.fitas.length - 1]; ok(f.P.length >= 20 && isFinite(f.bola.x), 'quadro gravado inválido');
    return `${J.fitas.length} quadros (${(J.fitas.length / 30).toFixed(1)} s) para rever`;
  }],
  ['AR7', 'Dificuldade mexe na IA: Amador recua e Lenda aperta em dupla', () => {
    const A = WF.Arcade; if (!A || !A.NIVEL.lenda.pressa) return 'Sem os níveis novos'; const alt = d => { const J = new A(cfg(13), { minutos: 2, modo: 'dls', dificuldade: d, humanos: { CASA: true } }); let s = 0, n = 0, du = 0; rodar(J, 30, (J2, i) => { if (i % 20 === 0) { for (const a of J2.T.FORA.campo) if (a.slot[0] === 'ZAG') { s += J2.u('FORA', a.x); n++; } if (J2.T.FORA.ic) du++; } const a = J2.ctl.CASA, g = J2.gol('CASA'); return a && J2.com === a ? { x: (g.x - a.x) / 60, y: 0, correr: true } : { x: 0, y: 0, passe: i % 50 === 0 }; }); return { u: s / n, du }; };
    const f = alt('facil'), l = alt('lenda'); ok(l.u > f.u, `a zaga da Lenda devia jogar mais adiantada (${l.u.toFixed(1)} x ${f.u.toFixed(1)})`); ok(l.du > 0 && f.du === 0, `só a Lenda pressiona em dupla (${l.du} x ${f.du})`);
    return `zaga: Amador ${f.u.toFixed(1)} m, Lenda ${l.u.toFixed(1)} m; pressão em dupla: ${l.du} vezes`;
  }],
  ['AR8', 'Passe errado vira evento e entra na % de passes das metas', () => {
    const MP = WF.MetasPartida; if (!WF.Arcade) return 'Sem o modo no controle'; const J = novo(14, { dificuldade: 'lenda' }); rodar(J, 50, (J2, i) => ({ x: Math.sin(i / 40), y: Math.cos(i / 55), passe: i % 45 === 0 }));
    const er = J.eventos.filter(e => e.tipo === 'PASSE_ERRADO'); ok(er.length > 0, 'nenhum passe errado registrado'); ok(er.every(e => e.autor && e.time && e.resultado === 'ERRADO' && J.P.get(e.alvo) && J.P.get(e.alvo).lado !== e.time), 'passe errado com dados errados');
    if (!MP) return `${er.length} passes errados (sem as metas para conferir)`; const id = er[0].autor, s = MP.estatisticas(J.partida(), id); ok(s.passesErrados >= er.filter(e => e.autor === id).length && s.pctPasse < 100, 'as metas não contaram o passe errado');
    return `${er.length} passes errados; ${s.passes} certos e ${s.passesErrados} errados do primeiro (${s.pctPasse}%)`;
  }],
  ['AR9', 'Lateral com as mãos: a bola sobe acima da cabeça, sai do alto e chega em alguém', () => {
    if (!WF.Arcade) return 'Sem o modo no controle'; let n = 0, certos = 0; for (let s = 0; s < 8; s++) for (const L of ['CASA', 'FORA']) { const J = novo(40 + s, { humanos: {} }); rodar(J, 1); const sons = []; J.aoSom = k => sons.push(k); const y = s % 2 ? .1 : 67.9; J.parar('LATERAL', L, 30 + s * 6, y); const q = J.pd.quem; let alto = 0, solta = null;
      for (let i = 0; i < 60 * 7 && !solta; i++) { const z0 = J.bola.z; J.atualizar(1 / 60, {}); if (J.fase === 'parada') { if (q.acao === 'lateral') alto = Math.max(alto, J.bola.z); } else solta = { z: J.bola.z, z0, ac: q.acao }; }
      ok(solta && alto > 1.9 && solta.z > 1.7, `a bola não saiu das mãos (altura ${alto.toFixed(2)})`); ok(solta.ac === 'arremessa' && !sons.includes('chute'), 'o lateral saiu com o pé'); n++; const x0 = q.x; for (let i = 0; i < 15; i++) J.atualizar(1 / 60, {}); ok(Math.abs(q.x - x0) < .8, 'os pés saíram do lugar no arremesso'); for (let i = 0; i < 150 && !(J.com && J.com !== q); i++) J.atualizar(1 / 60, {}); if (J.com && J.com.lado === L) certos++; }
    ok(certos >= n * .5, `só ${certos} de ${n} laterais chegaram no time`); return `${n} laterais com as mãos; ${certos} chegaram num colega`;
  }],
  ['AR10', 'Interceptação: parte dos passes é cortada, nem pouco nem demais', () => {
    if (!WF.Arcade) return 'Sem o modo no controle'; let c = 0, e = 0, i2 = 0; for (let s = 0; s < 3; s++) { const J = novo(60 + s * 7, { humanos: {} }); rodar(J, 130); for (const x of J.eventos) { if (x.tipo === 'PASSE') c++; if (x.tipo === 'PASSE_ERRADO') { e++; if (x.corte) i2++; } } }
    const p = e / (c + e); ok(c > 80, 'poucos passes para medir'); ok(p > .09 && p < .3 && i2 > 5, `passes cortados fora do esperado: ${Math.round(p * 100)}% (${i2} interceptações)`);
    const J = novo(3), a = J.T.CASA.campo[2], bom = { ...a, x: 50, y: 34, j: { ...a.j, attr: { ...a.j.attr, des: 85 } } }, ruim = { ...bom, j: { ...a.j, attr: { ...a.j.attr, des: 40 } } }; Object.assign(J.bola, { x: 50.3, y: 34, z: 0 }); ok(J.lerPasse(bom, 12) > J.lerPasse(ruim, 12) + .15 && J.lerPasse(bom, 25) < J.lerPasse(bom, 8), 'bom desarme e bola devagar deviam ajudar a cortar');
    return `${Math.round(p * 100)}% dos passes cortados, ${i2} interceptações em ${c + e} passes`;
  }],
  ['AR11', 'Ir para o resultado: a partida termina na hora no modo treinador e no modo jogador, em qualquer momento', () => {
    const c = cfg(31), id = (c.casa.titulares || WF.Motor.escalar(c.casa.time, c.casa.formacao))[9], casos = []; for (const [nome, mais, seg] of [['treinador no começo', {}, 0], ['treinador no meio', {}, 40], ['jogador no começo', { trava: { L: 'CASA', id } }, 0], ['jogador no meio', { trava: { L: 'CASA', id } }, 40]]) {
      const J = new WF.Arcade(cfg(31), { minutos: 4, modo: 'dls', humanos: { CASA: true }, ...mais }); for (let i = 0; i < seg * 60; i++) J.atualizar(1 / 60, { CASA: { x: 0, y: 0 } }); const g0 = { ...J.placar }, a = J.P.get(id), x0 = a.x; let andou = 0; const f = J.atualizar; J.atualizar = function (dt, k) { f.call(this, dt, k); const q = this.P.get(id); if (q) andou = Math.max(andou, Math.abs(q.x - x0)); }; J.adiantar(999);
      ok(J.fase === 'fim', nome + ': não terminou'); ok(J.placar.CASA >= g0.CASA && J.placar.FORA >= g0.FORA, nome + ': perdeu gols'); const p = J.partida(); ok(p.placar.CASA === J.placar.CASA, nome + ': súmula diferente'); ok(andou > 8, nome + ': o jogador ficou parado'); if (mais.trava) ok(p.notas && p.notas[id] > 0, nome + ': ficou sem nota'); casos.push(`${nome} ${J.placar.CASA} x ${J.placar.FORA}`); }
    return casos.join('; ');
  }]
);
})(typeof window !== 'undefined' ? window : globalThis);
