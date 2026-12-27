/* Checklist da seção 10. Roda igual na tela "Testes" do jogo e no Node (node testes/rodar.js). */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Disputa, Carreira, Reprodutor, Coreografia, Calibragem, Narrador } = raiz.WFM;
const ok = (c, m) => { if (!c) throw new Error(m); };
const igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m);
function cfg(seed, regras, ia) {
  const t = D.criarTimes(2026, 8);
  return { seed, casa: { time: t[0], formacao: '4-3-3', ia: !!ia }, fora: { time: t[1], formacao: '4-4-2', ia: true }, regras: regras || {} };
}
function assistir(r, dt, ate) { // percorre como a tela faz, com a coreografia ligada
  const c = new Coreografia(r.partida); let n = 0;
  while (!r.fim && (ate === undefined || r.tl < ate)) {
    r.avancar(dt); c.atualizar(r.tl, dt, r.ritmo);
    for (const p of c.P.values()) ok(isFinite(p.x) && isFinite(p.y), 'posição inválida');
    ok(isFinite(c.bola.x) && isFinite(c.bola.z), 'bola inválida');
    if (++n > 1e6) throw new Error('a partida não termina');
  }
  return c;
}
const placarEst = r => { const s = r.resumo(); return { placar: r.placar(), gols: s.gols.map(g => [g.autor, g.tl]), cartoes: s.cartoes.map(g => [g.autor, g.tl, g.resultado]), CASA: s.CASA, FORA: s.FORA }; };
const procurar = (fn, regras) => { for (let s = 1; s < 4000; s++) { const p = M.simular(cfg(s, regras), []); if (fn(p)) return p; } throw new Error('nenhuma partida de exemplo encontrada'); };

const LISTA = [
  ['C1', 'Mesma partida (semente 2026) em 2D, melhores momentos e resultado direto', () => {
    const a = new Reprodutor(cfg(2026), [], { modo: '2d' }), b = new Reprodutor(cfg(2026), [], { modo: 'melhores' }), c = new Reprodutor(cfg(2026), [], { modo: 'direto' });
    assistir(a, .1); assistir(b, .1); c.avancar(.1);
    igual(placarEst(a), placarEst(b), '2D diferente dos melhores momentos'); igual(placarEst(a), placarEst(c), '2D diferente do resultado direto');
    igual(a.placar(), a.partida.placar, 'placar da tela diferente do motor');
    return `Placar ${a.placar().CASA} x ${a.placar().FORA} nos três modos; estatísticas idênticas`;
  }],
  ['C2', 'Trocar 2D → 3D no minuto 60 e voltar', () => {
    const r = new Reprodutor(cfg(2026), [], { modo: '2d' }); assistir(r, .1, 60 * 61);
    const tl = r.tl, pl = r.placar(), rel = r.relogio(), part = r.partida;
    r.trocarModo('3d'); ok(r.tl === tl && r.relogio() === rel, 'o relógio mudou'); igual(r.placar(), pl, 'o placar mudou');
    assistir(r, .1, 60 * 70); r.trocarModo('2d'); ok(r.partida === part && r.tl >= 4200, 'a partida reiniciou'); assistir(r, .1); igual(r.placar(), part.placar, 'placar final errado');
    return `Trocou aos ${rel}; não reiniciou; final ${part.placar.CASA} x ${part.placar.FORA}`;
  }],
  ['C3', 'Pular para o resultado no meio da partida', () => {
    for (let s = 2026; s < 2046; s++) {
      const a = new Reprodutor(cfg(s)), b = new Reprodutor(cfg(s)); assistir(a, .25); assistir(b, .25, 2700); b.trocarModo('direto');
      igual(placarEst(a), placarEst(b), 'resultado diferente na semente ' + s);
    } return '20 partidas puladas no meio: resultados iguais';
  }],
  ['C4', 'Melhores momentos correspondem ao log', () => {
    let n = 0;
    for (let s = 0; s < 200; s++) { const p = M.simular(cfg(s), []);
      for (const d of ['curto', 'medio', 'completo']) {
        const l = M.melhoresMomentos(p, d), ids = new Set(l.map(e => e.id)); n += l.length;
        ok(l.every(e => p.eventos[e.id - 1] === e), 'lance inventado'); ok(l.every((e, i) => !i || l[i - 1].id < e.id), 'fora de ordem');
        ok(p.eventos.filter(e => e.tipo === 'GOL' || e.resultado === 'VERMELHO').every(e => ids.has(e.id)), 'gol ou expulsão faltando');
      } } return `${n} lances conferidos em 200 partidas`;
  }],
  ['C5', 'Mudar tática aos 30 e repetir com os mesmos comandos', () => {
    const r = new Reprodutor(cfg(2026)); assistir(r, .1, 30 * 60 + 5); const antes = r.partida;
    const sai = antes.quadros[0].CASA[9].id, entra = cfg(1).casa.time.jogadores.find(j => j.pos === 'ATA' && !antes.quadros[0].CASA.some(p => p.id === j.id)).id;
    r.comandar([{ lado: 'CASA', tipo: 'TATICA', dados: { mentalidade: 1, formacao: '4-2-3-1' } }, { lado: 'CASA', tipo: 'SUB', sai, entra }]);
    const passado = p => p.eventos.filter(e => e.tl < 31 * 60).map(e => [e.tl, e.tipo, e.autor]);
    igual(passado(antes), passado(r.partida), 'o passado mudou depois do comando');
    const b = M.simular(cfg(2026), r.partida.comandos); igual(b.eventos, r.partida.eventos, 'a repetição ficou diferente');
    ok(b.eventos.some(e => e.tipo === 'TATICA' && e.time === 'CASA' && e.minuto === 32) && b.eventos.some(e => e.tipo === 'SUBSTITUICAO' && e.autor === sai), 'comando não gravado no log');
    return `Log idêntico (${b.eventos.length} eventos); comandos gravados`;
  }],
  ['F1', 'Temporada completa: quatro séries, copa, acesso e rebaixamento', () => {
    const C = Carreira.nova({ seed: 2026, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }); while (C.calendario[C.data].comp !== 'liga') Carreira.avancar(C); Carreira.avancar(C);
    const nl = C.ligas.length; ok(C.times.length === D.TIMES.length && C.times.filter(t => t.div < 4).length === 80, 'faltam clubes');
    for (let d = 0; d < 4; d++) { const t = Carreira.tabela(C, d), g = C.ligas[d][0].reduce((s, j) => s + j.res.placar.CASA + j.res.placar.FORA, 0);
      ok(t.length === 20 && t.every(l => l.j === 1 && l.p === l.v * 3 + l.e), 'pontos errados'); ok(t.reduce((s, l) => s + l.sg, 0) === 0, 'saldo não fecha');
      ok(Carreira.artilheiros(C, Carreira.DIV[d]).reduce((s, a) => s + a.gols, 0) === g, 'artilharia não bate com os gols'); }
    while (!C.fim) { Carreira.avancar(C); const h = C.humanos[0]; if (h.ofertas) Carreira.assumir(C, h, h.ofertas[0]); }
    ok([0, 1, 2, 3].every(d => Carreira.tabela(C, d).every(l => l.j === 19)), 'nem todos jogaram 19 vezes'); ok(Carreira.listaComps(C).every(k => { const R = raiz.WFM.COMPETICOES[k]; return R.amistoso || R.eliminatoria || R.nacoes || C.campeoes.some(c => c.comp === k); }), 'faltou campeão'); ok(C.copa.length === 7 && C.copa[1].conf.length === 32, 'copa incompleta'); ok(C.mov.filter(m => m.de < 4).length === 24, 'acessos errados');
    const sobe = C.mov.filter(m => m.de < 4 && m.para < m.de).map(m => m.id), h = C.humanos[0]; if (h.ofertas) Carreira.assumir(C, h, h.ofertas[0]); const de = Object.fromEntries(C.times.map(t => [t.id, t.div])); Carreira.novaTemporada(C);
    ok([0, 1, 2, 3].every(d => C.times.filter(t => t.div === d).length === 20), 'séries desbalanceadas'); ok(sobe.every(id => Carreira.time(C, id).div === de[id] - 1), 'acesso não aplicado');
    return 'Campeões: ' + C.campeoes.map(c => Carreira.nomeComp(c.comp) + ' ' + c.nome).join(', ') + '; 12 sobem e 12 caem';
  }],
  ['F2', 'Mata-mata empatado: prorrogação e pênaltis', () => {
    const R = { desempate: true, prorrogacao: true, penaltis: true }, p = procurar(x => x.precisaPenaltis, R);
    ok(p.prorrogacao && p.minutos.some(m => m.minuto === 120) && p.placar.CASA === p.placar.FORA, 'prorrogação incorreta');
    const q = procurar(x => x.prorrogacao && x.vencedor, R); ok(!q.precisaPenaltis, 'pênaltis sem necessidade');
    const l = procurar(x => x.placar.CASA === x.placar.FORA, {}); ok(!l.prorrogacao && !l.precisaPenaltis, 'liga não deveria desempatar');
    const s = procurar(x => x.precisaPenaltis, { desempate: true, prorrogacao: false, penaltis: true }); ok(!s.prorrogacao, 'prorrogação desligada foi ignorada');
    const a = procurar(x => x.placar.CASA === 1 && x.placar.FORA === 0, { desempate: true, prorrogacao: true, penaltis: true, agregado: { CASA: 1, FORA: 2 }, golFora: true });
    ok(a.vencedor === 'CASA' && !a.prorrogacao, 'gol fora não aplicado'); return 'Prorrogação, pênaltis, agregado e gol fora conferidos';
  }],
  ['F3', 'Disputa de pênaltis: alternância, fim antecipado e morte súbita', () => {
    const R = { desempate: true, penaltis: true }, p = procurar(x => x.precisaPenaltis, R); let cedo = 0, sub = 0, rep = 0;
    for (let s = 0; s < 3000; s++) {
      const base = Disputa.daPartida(p, 5); base.cfg.seed = s; const d = new Disputa(base.cfg); d.simularAteFim();
      d.hist.forEach((h, i) => ok(h.time === (i % 2 ? (d.primeiro === 'CASA' ? 'FORA' : 'CASA') : d.primeiro), 'ordem errada'));
      ok(d.placar.CASA !== d.placar.FORA, 'terminou empatada'); if (d.hist.length < 10) cedo++; if (d.hist.length > 10) { sub++; ok(d.hist.length % 2 === 0, 'morte súbita desigual'); }
      for (const L of ['CASA', 'FORA']) { const c = d.hist.filter(h => h.time === L).slice(0, 11).map(h => h.cobrador); ok(new Set(c).size === c.length, 'repetiu cobrador antes da hora'); if (c.length === 11) rep++; }
    } ok(cedo && sub, 'faltou caso de teste'); return `3000 disputas: ${cedo} encerradas antes, ${sub} na morte súbita`;
  }],
  ['F3b', 'Pênaltis novos: mira, força ideal, cavadinha, tempo do goleiro e mergulho que encontra a bola', () => {
    const GA = raiz.WFM.GoleiroAnim; ok(GA, 'goleiro-anim.js não carregou'); const p = procurar(x => x.precisaPenaltis, { desempate: true, penaltis: true }), base = Disputa.daPartida(p, 5).cfg;
    igual(Disputa.zonaDaMira(-.9, .9), 0, 'mira no ângulo esquerdo'); igual(Disputa.zonaDaMira(.1, .2), 4, 'mira baixa no meio'); igual(Disputa.normalizar({ tipo: 'cavadinha', mira: { x: 1, y: 0 }, forca: 30 }).zona, 1, 'cavadinha fora do meio');
    ok(Disputa.qualidade('colocado', 65) > .9 && Disputa.qualidade('colocado', 98) < .2, 'qualidade da força');
    const conta = (esc, def, n) => { const r = { GOL: 0, DEFENDIDO: 0, FORA: 0, TRAVE: 0 }; for (let s = 0; s < n; s++) { const d = new Disputa({ ...base, seed: s * 7 + 1 }); r[d.cobrar(esc, def).resultado]++; } return r; };
    const ok70 = conta({ mira: { x: .6, y: .7 }, forca: 68, tipo: 'colocado' }, { lado: 0, esperar: false }, 1500), forte = conta({ mira: { x: .6, y: .7 }, forca: 100, tipo: 'forte' }, { lado: 0, esperar: false }, 1500);
    ok(forte.FORA > ok70.FORA * 1.6, `força demais não subiu: ${forte.FORA} x ${ok70.FORA}`);
    const cavFica = conta({ tipo: 'cavadinha', forca: 35 }, { lado: 1, esperar: false }, 800), cavPula = conta({ tipo: 'cavadinha', forca: 35 }, { lado: 0, esperar: false }, 800);
    ok(cavFica.DEFENDIDO > 500 && cavPula.GOL > 600, `cavadinha sem sentido: ${JSON.stringify([cavFica, cavPula])}`);
    const naHora = conta({ zona: 2, forca: 60 }, { lado: 2, esperar: false, momento: -.1 }, 1500), tarde = conta({ zona: 2, forca: 60 }, { lado: 2, esperar: false, momento: .3 }, 1500);
    ok(naHora.DEFENDIDO > tarde.DEFENDIDO * 1.5, `pular na hora não ajudou: ${naHora.DEFENDIDO} x ${tarde.DEFENDIDO}`);
    const d1 = new Disputa({ ...base, seed: 99 }); let k = 0; while (!d1.vencedor) { const e = d1.ia(); d1.cobrar(k % 3 ? e.esc : { mira: { x: (k % 5 - 2) / 2, y: .6 }, forca: 60 + k * 3, tipo: ['colocado', 'forte', 'cavadinha'][k % 3], paradinha: k % 4 === 0 }, k % 2 ? e.def : { lado: k % 3, esperar: false, momento: k * .05 - .2 }); k++; }
    const d2 = new Disputa({ ...base, seed: 99 }).repetir(d1.escolhas); igual(JSON.stringify(d2.hist.map(h => h.resultado)), JSON.stringify(d1.hist.map(h => h.resultado)), 'repetir não deu o mesmo resultado');
    let pior = 0, salto = 0; for (const [y, z, lado] of [[36.9, .3, 1], [31.2, 2.1, -1], [35.8, 1.2, 1], [33.9, .5, 0]]) { const pl = GA.plano({ gx: 104.55, gy: 34, tChute: 1, tBola: .44, alvo: { y, z }, lado, defende: true, semente: 3 }); const m = GA.quadro(pl, pl.tC).mao; if (lado) pior = Math.max(pior, Math.hypot(m.y - y, m.z - z));
      let ant = null; for (let t = 0; t < 6; t += 1 / 60) { const e = GA.quadro(pl, t); for (const c of ['y', 'h', 'rol']) ok(isFinite(e[c]), 'quadro inválido'); if (ant) salto = Math.max(salto, Math.abs(e.y - ant.y), Math.abs(e.h - ant.h), Math.abs(e.rol - ant.rol) * .5); ant = e; } }
    ok(pior < .95, 'luva longe da bola na defesa: ' + pior.toFixed(2)); ok(salto < .2, 'goleiro deu salto entre quadros: ' + salto.toFixed(2));
    return `Força 100: ${forte.FORA} fora em 1500 (ideal: ${ok70.FORA}); cavadinha: ${cavFica.DEFENDIDO} defesas de quem fica, ${cavPula.GOL} gols em quem pula; luva a ${pior.toFixed(2)} m da bola`;
  }],
  ['F4', 'Cobrar nas 6 zonas com atributos diferentes', () => {
    const t = D.criarTimes(2026, 8), g = { j: t[1].jogadores[0] }, bom = { j: t[0].jogadores.find(j => j.nome === 'Rafael Mendes'), cond: 90, moral: 70 }, ruim = { j: t[0].jogadores.find(j => j.pos === 'ZAG'), cond: 60, moral: 50 }, out = [];
    for (let z = 0; z < 6; z++) { const tx = c => { const r = M.criarRng(77 + z); let n = 0; for (let i = 0; i < 6000; i++) if (M.cobrarPenalti(r, c, g, { zona: z, forca: 65 }, { lado: r.int(3) }, .5).resultado === 'GOL') n++; return n / 60; };
      const a = tx(bom), b = tx(ruim); ok(a > b, 'atributos não influenciam a zona ' + z); out.push(Math.round(a)); }
    ok(new Set(out).size >= 3, 'zonas iguais demais'); return 'Conversão por zona: ' + out.join('%, ') + '%';
  }],
  ['F5', 'Expulsão: joga com 10 e se reorganiza', () => {
    const p = procurar(x => x.eventos.some(e => e.resultado === 'VERMELHO' && e.minuto < 80)), e = p.eventos.find(e => e.resultado === 'VERMELHO');
    const q = p.quadros.filter(q => q.tl >= e.tl)[0]; ok(q[e.time].length === 10, 'time não ficou com 10'); ok(!p.eventos.some(x => x.id > e.id && x.autor === e.autor), 'expulso continuou jogando');
    ok(p.eventos.some(x => x.tipo === 'TATICA' && x.time === e.time && x.id > e.id), 'tática não se ajustou'); return `Expulsão aos ${e.minuto}' registrada; time com 10`;
  }],
  ['F6', 'Substituições e lesões respeitam o limite', () => {
    let les = 0, subs = 0;
    for (let s = 0; s < 400; s++) { const p = M.simular(cfg(s, {}, true), []);
      for (const L of ['CASA', 'FORA']) { const n = p.eventos.filter(e => e.tipo === 'SUBSTITUICAO' && e.time === L).length; subs += n; ok(n <= 5, 'passou do limite'); }
      for (const e of p.eventos) if (e.tipo === 'LESAO') { les++; ok(!p.eventos.some(x => x.id > e.id + 1 && x.autor === e.autor), 'lesionado continuou'); } }
    const c = cfg(5), r = c.casa.time.jogadores, p = M.simular(c, [11, 12, 13, 14, 15, 16, 17].map((k, i) => ({ m: 20, lado: 'CASA', tipo: 'SUB', sai: M.escalar(c.casa.time, '4-3-3')[i + 1], entra: r[k].id })));
    ok(p.subs.CASA === 5, 'limite manual não respeitado'); return `${subs} substituições e ${les} lesões em 400 partidas; limite respeitado`;
  }],
  ['F7', 'Pausa e velocidades 1x, 2x, 4x', () => {
    const fim = [1, 2, 4].map(v => { const r = new Reprodutor(cfg(2026)); r.vel = v; let t = 0; while (!r.fim) { r.avancar(.05); t += .05; } return { t, e: placarEst(r) }; });
    igual(fim[0].e, fim[1].e, '2x mudou o resultado'); igual(fim[0].e, fim[2].e, '4x mudou o resultado'); ok(fim[0].t > fim[1].t * 1.8 && fim[1].t > fim[2].t * 1.8, 'velocidade não funciona');
    const r = new Reprodutor(cfg(2026)); r.avancar(1); r.pausado = true; const t = r.tl; r.avancar(5); ok(r.tl === t, 'a pausa não parou o relógio');
    return 'Duração real: ' + fim.map((f, i) => [1, 2, 4][i] + 'x = ' + (f.t / 60).toFixed(1).replace('.', ',') + ' min').join('; ');
  }],
  ['F8', 'Salvar, fechar e abrir', () => {
    const C = Carreira.nova({ seed: 7, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }], idaVolta: true, golFora: true }); for (let i = 0; i < 3; i++) Carreira.avancar(C);
    const B = JSON.parse(JSON.stringify(C)); ok(Carreira.validar(B), 'save inválido'); for (let i = 0; i < 4; i++) { Carreira.avancar(C); Carreira.avancar(B); }
    igual(C, B, 'a carreira carregada seguiu outro caminho'); const X = JSON.parse(JSON.stringify(C)); X.times[0].nome = '<img src=x>'; ok(!Carreira.validar(X), 'aceitou save adulterado'); return `Carreira salva e retomada segue idêntica (${Math.round(JSON.stringify(C).length / 1024)} KB)`;
  }],
  ['N1', 'Lance de ouro: muda o lance, não o passado, e não garante gol', () => {
    let n = 0, g = 0, orig = 0; const r = new Reprodutor(cfg(2026)); let viu = 0; r.querChance = () => true; r.aoChance = e => { viu++; ok(r.tl < e.tl, 'parou tarde demais'); r.comandar([{ tipo: 'OURO', ev: e.id, lado: e.time, zona: 3, forca: 60 }]); ok(r.partida.eventos[e.id - 1].id === e.id && r.partida.eventos[e.id - 1].tl === e.tl, 'perdeu o lance'); r.pausado = false; }; assistir(r, .1); ok(viu > 0, 'nenhuma chance oferecida'); igual(r.placar(), r.partida.placar, 'placar errado');
    for (let s = 0; s < 900; s++) { const p = M.simular(cfg(s), []), e = p.eventos.find(e => e.tipo === 'FINALIZACAO' && !e.cabeca && !e.falta && e.xg >= .16); if (!e) continue; const q = M.simular(cfg(s), [{ m: 1, tipo: 'OURO', ev: e.id, lado: e.time, zona: s % 6, forca: 60 }]), x = q.eventos[e.id - 1]; igual(p.eventos.slice(0, e.id - 1).map(v => [v.tl, v.tipo]), q.eventos.slice(0, e.id - 1).map(v => [v.tl, v.tipo]), 'o passado mudou'); ok(x.ouro, 'escolha ignorada'); n++; if (x.resultado === 'GOL' || x.resultado === 'ANULADO') g++; if (e.resultado === 'GOL' || e.resultado === 'ANULADO') orig++; }
    ok(g > orig * .9 && g < orig * 1.9 && g < n * .6, `desequilibrado: ${g} contra ${orig} em ${n}`); return `Chances claras: ${Math.round(100 * orig / n)}% de gol no automático e ${Math.round(100 * g / n)}% escolhendo o canto`;
  }],
  ['N2', 'VAR: revisão rara, anula gol e pode ser desligado', () => {
    let gols = 0, rev = 0, anu = 0, pen = 0; for (let s = 0; s < 1500; s++) { const p = M.simular(cfg(s), []), r = M.resumo(p); igual({ CASA: r.CASA.gols, FORA: r.FORA.gols }, p.placar, 'gol anulado contou no placar'); gols += r.gols.length; p.eventos.forEach(e => { if (e.tipo === 'VAR') { if (e.resultado === 'REVISAO') e.lance === 'GOL' ? rev++ : pen++; if (e.resultado === 'ANULADO' && e.lance === 'GOL') { anu++; ok(p.eventos[e.id - 3].resultado === 'ANULADO', 'chute não foi marcado como anulado'); } } }); }
    ok(anu > 20 && pen > 10 && rev < gols * .12, 'frequência errada'); const c = cfg(1); c.semSurpresas = true; for (let s = 0; s < 200; s++) ok(!M.simular({ ...c, seed: s }, []).eventos.some(e => e.tipo === 'VAR'), 'VAR não desligou'); return `Em 1500 jogos: ${rev} gols revisados, ${anu} anulados, ${pen} pênaltis revisados`;
  }],
  ['N3', 'Árbitro com perfil muda cartões e pênaltis', () => {
    const tx = a => { let c = 0, p = 0; for (let s = 0; s < 1200; s++) { const x = M.simular({ ...cfg(s), arbitro: a }, []); c += x.eventos.filter(e => e.tipo === 'CARTAO').length; p += x.eventos.filter(e => e.tipo === 'PENALTI').length; } return [c / 1200, p / 1200]; };
    const d = tx({ rigor: .95, pen: .9 }), l = tx({ rigor: .15, pen: .25 }); ok(d[0] > l[0] * 1.4 && d[1] > l[1] * 1.2, 'perfil sem efeito'); return `Rigoroso: ${d[0].toFixed(1)} cartões e ${d[1].toFixed(2)} pênalti por jogo; tolerante: ${l[0].toFixed(1)} e ${l[1].toFixed(2)}`;
  }],
  ['N4', 'Mercado: compra, venda, base, obras e limites', () => {
    const C = Carreira.nova({ seed: 5, curta: true, humanos: [{ nome: 'Teste', clube: 'serra' }] }), h = C.humanos[0], t = Carreira.time(C, 'serra'), n = t.jogadores.length; let alvo = null;
    for (const c of C.times) if (c !== t && c.div === 1) for (const j of c.jogadores) if (!alvo && Carreira.querVir(C, j, c, t) && Carreira.pedido(C, j, c) < t.caixa / 2) alvo = { j, c };
    const pede = Carreira.pedido(C, alvo.j, alvo.c), cx = t.caixa; ok(!Carreira.oferecer(C, h, alvo.j.id, pede * .3).ok, 'aceitou oferta baixa'); ok(Carreira.oferecer(C, h, alvo.j.id, 1e9).msg.includes('caixa'), 'gastou sem ter'); const r = Carreira.oferecer(C, h, alvo.j.id, pede);
    ok(r.ok && t.jogadores.length === n + 1 && t.caixa === cx - pede, 'compra errada'); ok(Carreira.clubeDe(C, alvo.j.id) === t && !alvo.c.jogadores.includes(alvo.j) && alvo.c.jogadores.length >= 22, 'transferência errada'); ok(new Set(t.jogadores.map(j => j.num)).size === t.jogadores.length, 'número repetido');
    t.jogadores[5].venda = Carreira.valor(t.jogadores[5]); let p = null; for (let i = 0; i < 4 && !p; i++) { Carreira.avancar(C); p = C.propostas.find(x => x.de === 'serra'); } ok(p, 'nenhuma proposta recebida'); const j = p.jogador; Carreira.responder(C, p.id, 'aceitar'); ok(Carreira.clubeDe(C, j).id === p.para, 'venda errada');
    const b = t.base[0]; b.idade = 19; ok(Carreira.promover(C, t, b) && t.base.includes(b), 'subiu antes dos 20 anos'); b.idade = 20; b.pot = 90; for (const a in b.attr) b.attr[a] = Math.max(b.attr[a], 66); ok(b && !Carreira.promover(C, t, b) && t.jogadores.includes(b), 'base não subiu'); const cap = t.capacidade; ok(!Carreira.investir(C, t, 'lugares', 1000) && !Carreira.investir(C, t, 'gramado'), 'obra recusada'); ok(Carreira.investir(C, t, 'gramado'), 'obra duplicada'); const gr = t.infra.gramado; for (let i = 0; i < 8; i++) { Carreira.avancar(C); if (!h.clube) break; } ok(t.capacidade === cap + 1000 && t.infra.gramado === gr + 1, 'obra não terminou'); ok(!Carreira.janela(C), 'a janela não fechou');
    return `${alvo.j.nome} comprado por ${Carreira.dinheiro(pede)}; venda, base e obras conferidas`;
  }],
  ['N5', 'Diretoria demite por mau desempenho e surgem propostas', () => {
    const C = Carreira.nova({ seed: 9, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0]; Carreira.time(C, 'porto').jogadores.forEach(j => { for (const a in j.attr) j.attr[a] = 25; }); let n = 0; while (h.clube && n++ < 48) Carreira.avancar(C);
    ok(!h.clube && h.ofertas.length === 3 && C.noticias.some(x => x.ico === '🚪'), 'não demitiu'); ok(Carreira.assumir(C, h, h.ofertas[0]) && h.clube && h.conf === 60, 'não assumiu o novo clube'); Carreira.avancar(C); ok(Carreira.validar(JSON.parse(JSON.stringify(C))), 'save inválido'); return `Demitido depois de ${n} datas; assumiu o ${Carreira.time(C, h.clube).nome}`;
  }],
  ['M1', 'Ligas e copas oficiais: Libertadores, Champions, copas nacionais, Copa do Mundo e Mundial', () => {
    if (D.LIGAS.length < 5) return 'Pacote de nomes conhecidos não instalado (js/mundo.js): o jogo usa os 80 clubes fictícios';
    const ids = D.TIMES.map(t => t.id); ok(new Set(ids).size === ids.length, 'clube repetido'); D.DIVISOES.forEach((d, i) => { const v = D.TIMES.filter(t => t.div === i); ok(D.LIGAS[i].convidados || v.length >= 18 && v.length % 2 === 0, 'liga incompleta: ' + d); ok(new Set(v.map(t => t.sigla)).size === v.length, 'sigla repetida: ' + d); if (i === 2 || i === 3) ok(v.every(t => Object.values(t.elenco).flat().length >= 7), 'clube sem jogadores conhecidos: ' + d); });
    const C = Carreira.nova({ seed: 31, curta: true, humanos: [{ nome: 'Teste', clube: 'xespbar' }] }); const K = Carreira, KC = raiz.WFM.COMPETICOES, ids0 = k => C[k][0].grupos.flatMap(g => g.ids), joga = () => { while (!C.fim) { const us = K.jogosDaData(C).flatMap(j => [j.casa, j.fora]); ok(new Set(us).size === us.length, 'clube com dois jogos na mesma data'); K.avancar(C); const h = C.humanos[0]; if (h.ofertas) K.assumir(C, h, h.ofertas[0]); } for (const k of K.listaComps(C)) if (!KC[k].amistoso && !KC[k].eliminatoria && !KC[k].nacoes) ok(C[k].length === KC[k].fases.length && C.campeoes.some(c => c.comp === k && c.temporada === C.temporada), 'sem campeão: ' + k); };
    for (const [k, n] of [['lib', 32], ['sula', 32], ['ucl', 36], ['uel', 36]]) ok(new Set(ids0(k)).size === n, 'vagas erradas: ' + k); ok(!ids0('lib').some(id => ids0('sula').includes(id)) && !ids0('ucl').some(id => ids0('uel').includes(id)), 'clube em duas copas continentais');
    if (D.SELECOES) { ok(C.selecoes.length >= 48 && C.cm[0].grupos.flatMap(g => g.ids).length === 48 && C.selecoes.every(t => t.jogadores.length >= 23), 'seleções incompletas'); ok(K.assumirSelecao(C, C.humanos[0], 'sel_bra'), 'não assumiu a seleção'); } joga(); const lib = C.campeoes.find(c => c.comp === 'lib');
    for (let d = 0; d < C.ligas.length; d++) ok(Carreira.tabela(C, d).every(l => l.j === Carreira.tabela(C, d).length - 1), 'liga não terminou: ' + D.DIVISOES[d]); ok(C.mov.every(m => [K.sobeDe(C, m.de), K.desceDe(C, m.de)].some(x => x && x.para === m.para)), 'acesso para a liga errada'); ok(C.mov.some(m => m.de > 3), 'segundas divisões sem acesso'); const tam = D.LIGAS.map((_, i) => C.times.filter(t => t.div === i).length); Carreira.novaTemporada(C); ok(tam.every((n, i) => C.times.filter(t => t.div === i).length === n), 'liga mudou de tamanho'); ok(Carreira.validar(C), 'nova temporada inválida'); ok(C.mdc && new Set(ids0('mdc')).size === 32 && ids0('mdc').includes(lib.id), 'Mundial sem 32 clubes ou sem o campeão da Libertadores'); ok(ids0('lib').includes(lib.id), 'campeão fora da Libertadores seguinte'); joga();
    return `${C.ligas.length} ligas, ${D.TIMES.length} clubes. ${C.campeoes.filter(c => ['lib', 'ucl', 'cm', 'mdc'].includes(c.comp)).map(c => `${K.curtoComp(c.comp)}: ${c.nome}`).join(', ')}`;
  }],
  ['V1', 'Entrevistas, torcida, partida vendida e olheiros', () => {
    const K = Carreira, C = K.nova({ seed: 77, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0], t = K.time(C, 'porto'), rng = M.criarRng(3); ok(K.fe(h) === 60, 'torcida inicial');
    for (const tema of ['vitoria', 'derrota', 'empate', 'classico', 'decisao', 'mercado', 'crise', 'invicto']) for (const i of [0, 1, 2, null]) { K.chamarImprensa(C, h, tema, rng); ok(h.entrevista && h.entrevista.r.length === 3, 'entrevista sem opções'); const r = K.responderImprensa(C, h, i); ok(r && r.frase && !h.entrevista, 'resposta sem efeito'); }
    while (C.calendario[C.data].comp !== 'liga') K.avancar(C); h.suborno = null; const acha = () => K.proximoJogo(C, h), cx = t.caixa; ok(!K.procurarVenda(C, h) && h.suborno, 'não chegou proposta'); ok(K.responderVenda(C, h, 'recusar') && !h.vendido && t.caixa === cx, 'recusar mudou algo'); K.procurarVenda(C, h); K.responderVenda(C, h, 'aceitar'); ok(h.vendido && t.caixa > cx, 'sinal não entrou');
    const j = acha(), L = j.casa === 'porto' ? 'casa' : 'fora', c = K.config(C, j); ok(M.geral(c[L].time.jogadores[0]) < M.geral(t.jogadores[0]), 'o time vendido deveria render menos'); K.avancar(C); ok(!h.vendido && h.acerto, 'faltou o acerto'); const f = K.fe(h), conf = h.conf; K.escandalo(C, h, 100); ok(h.clube ? K.fe(h) <= Math.max(0, f - 49) && h.conf < conf && K.tabela(C, t.div).find(l => l.id === 'porto').p < 4 : true, 'a descoberta não pesou');
    if (!h.clube) K.assumir(C, h, h.ofertas[0]); const n = K.time(C, h.clube); n.caixa = 1e6; ok(!K.contratarOlheiro(C, h, 3), 'olheiro não veio'); ok(!K.mandarOlheiro(C, h, h.olheiros[0].id, '0', '', 30), 'não viajou'); for (let i = 0; i < 4; i++) { K.avancar(C); if (h.ofertas) K.assumir(C, h, h.ofertas[0]); } ok(h.relatorios.length === 1, 'sem relatório'); ok(C.noticias.some(x => x.cat === 'mercado') && C.noticias.some(x => x.cat === 'jogos') && C.noticias.some(x => x.cat === 'entrevista') && !C.noticias.some(x => /undefined|null|NaN/.test(x.txt + x.q)), 'notícias com defeito'); ok(K.validar(JSON.parse(JSON.stringify(C))), 'save inválido');
    return `32 respostas de entrevista, venda com acerto e punição, relatório com ${h.relatorios[0].itens.length} nomes, ${C.noticias.length} notícias`;
  }],
  ['V2', 'Copa do Mundo avulsa', () => {
    if (!D.SELECOES) return 'Pacote de seleções não instalado (js/selecoes.js)'; const K = Carreira, C = K.novaCopa({ seed: 3, humanos: [{ nome: 'Teste', selecao: 'sel_bra' }] }); ok(C.calendario.length === 8 && C.cm[0].grupos.length === 12, 'formato errado'); ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(C))))), 'save inválido'); while (!C.fim) K.avancar(C); ok(C.cm[0].grupos.every((_, g) => K.tabelaGrupo(C, 'cm', g).every(l => l.j === 3)) && C.cm[1].conf.length === 16 && new Set(C.cm[1].conf.flatMap(x => [x.a, x.b])).size === 32, 'mata-mata errado');
    return `48 seleções, campeã: ${C.campeoes[0].nome}`;
  }],
  ['M2', 'Auxiliar técnico: dicas possíveis e que ajudam', () => {
    let nc = 0, ns = 0; for (const clube of ['porto', 'serra', D.TIMES[70].id, D.TIMES[D.TIMES.length - 1].id]) {
      const C = Carreira.nova({ seed: 3, curta: true, humanos: [{ nome: 'Teste', clube }] }), h = C.humanos[0], t = Carreira.time(C, clube), A = Carreira.auxiliar(C, h, C.times.find(x => x !== t)), f = x => { const z = M.forcaTime(t, x); return z.ataque + z.meio + z.defesa + z.goleiro * .5; };
      ok(Object.keys(M.FORMACOES).every(x => f(x) <= f(A.formacao) + .001), 'não sugeriu a melhor formação'); ok(A.plano && A.txtFormacao, 'faltou explicação'); ok(t.base.some(j => j.pos === 'GOL'), 'base sem goleiro');
      for (const x of A.contratar) { nc++; const j = Carreira.jogador(C, x.id); ok(x.preco <= t.caixa && Carreira.querVir(C, j, Carreira.clubeDe(C, x.id), t), 'sugeriu quem não pode vir'); ok(t.jogadores.filter(y => y.pos === j.pos).some(y => M.geral(y) < M.geral(j)), 'não melhora o time'); }
      for (const x of A.subir) { ns++; const j = t.base.find(y => y.id === x.id); ok(j, 'garoto não é da base'); ok(!Carreira.promover(C, t, j) && t.jogadores.includes(j), 'não subiu'); } }
    ok(nc > 0, 'nenhuma contratação sugerida'); return `${nc} contratações e ${ns} garotos sugeridos em 4 clubes, todos possíveis`;
  }],
  ['M3', 'Base: campeonato sub-20 e save compacto', () => {
    const C = Carreira.nova({ seed: 8, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0]; for (let i = 0; i < 6; i++) Carreira.avancar(C); const s = h.sub; ok(s.v + s.e + s.d === C.calendario.slice(0, C.data).filter(c => c.comp === 'liga').length && s.ult.length <= 5, 'sub-20 não jogou'); const t = Carreira.time(C, h.clube || 'porto'); ok(t.base.concat(t.jogadores).reduce((a, j) => a + (j.gb || 0), 0) === s.gp, 'gols do sub-20 não batem');
    const z = JSON.stringify(Carreira.compactar(C)), B = Carreira.expandir(JSON.parse(z)); ok(Carreira.validar(B), 'save compacto inválido'); for (let i = 0; i < 3; i++) { Carreira.avancar(C); Carreira.avancar(B); } ok(C.times.every((x, i) => B.times[i].jogadores.every((j, k) => j.id === x.jogadores[k].id && j.cond === x.jogadores[k].cond && M.geral(j) === M.geral(x.jogadores[k]))) && JSON.stringify(C.ligas) === JSON.stringify(B.ligas), 'o save compacto seguiu outro caminho'); ok(z.length < 4.5e6, 'save grande demais: ' + z.length);
    return `Sub-20: ${s.v}V ${s.e}E ${s.d}D. Save com ${Math.round(z.length / 1024)} KB`;
  }],
  ['M4', 'Jogo no controle: partida inteira e registro na carreira', () => {
    const A = raiz.WFM.Arcade; if (!A) return 'Modo não instalado'; let g = 0, n = 0; const C = Carreira.nova({ seed: 12, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), jogo = Carreira.jogosDaData(C).find(j => j.casa === 'porto' || j.fora === 'porto');
    for (let s = 0; s < 3; s++) { const c = Carreira.config(C, jogo); c.seed += s; const J = new A(c, { minutos: 2, dificuldade: ['facil', 'normal', 'craque'][s], humanos: { CASA: true } }); let k = 0; while (J.fase !== 'fim' && k++ < 40000) { const a = J.ctl.CASA, q = k % 90; J.atualizar(1 / 60, { CASA: { x: 1, y: Math.sin(k / 50), correr: true, passe: q === 10, chute: q > 30 && q < 60, lanca: q === 80 } }); if (J.fase === 'intervalo') J.segundoTempo(); ok(isFinite(J.bola.x + J.bola.y + J.bola.z) && (!a || isFinite(a.x + a.y)), 'posição inválida'); }
      ok(J.fase === 'fim', 'a partida não terminou'); const p = J.partida(), r = M.resumo(p), nar = new Narrador(c); igual({ CASA: r.CASA.gols, FORA: r.FORA.gols }, p.placar, 'placar não bate com os gols'); p.eventos.forEach(e => ok(!/undefined|null/.test(nar.frase(e) || ''), 'frase quebrada')); g += r.gols.length; n++; if (s === 2) { Carreira.registrar(C, jogo, p, null); ok(jogo.res.placar.CASA === p.placar.CASA && Carreira.avancar(C) !== null, 'não registrou na carreira'); } }
    return `${n} partidas completas, ${g} gols, resultado registrado`;
  }],
  ['RG1', 'Replay do gol: chute em câmera lenta e três câmeras dentro do tempo', () => {
    const RG = raiz.WFM.ReplayGol, A = raiz.WFM.Arcade; if (!RG || !A) return 'Sem o replay do gol';
    let F = null; for (let s = 0; s < 4 && !F; s++) { const J = new A({ ...cfg(90 + s), quente: 1 }, { minutos: 2, modo: 'dls', dificuldade: 'facil', humanos: { CASA: true } }); let n = 0; while (J.fase !== 'fim' && n++ < 60 * 900) { const a = J.ctl.CASA, g = J.gol('CASA'), c = { x: 0, y: 0 }; if (a) { const d = Math.hypot(g.x - a.x, g.y - a.y) || 1; if (J.fase === 'parada') c.passe = c.chute = n % 40 < 5; else if (J.com === a) { c.x = (g.x - a.x) / d; c.y = (g.y - a.y) / d; if (d < 22) c.chute = n % 40 < 22; else c.passe = n % 70 < 5; } else c.passe = true; } J.atualizar(1 / 60, { CASA: c }); if (J.replay && J.replay.length > 40) { F = J.replay; break; } if (J.fase === 'intervalo') J.segundoTempo(); } }
    ok(F, 'nenhum gol para o replay'); const r = RG.roteiro(F, F.length / 15 - .35); ok(r && r.chute < r.gol && r.gol < F.length, 'não achou o chute antes do gol');
    ok(r.planos.map(p => p.tipo).join() === 'lado,artilheiro,gol', 'faltam câmeras'); r.planos.forEach(p => ok(p.ini >= 0 && p.ini < p.fim && p.fim < F.length && p.fim >= r.chute, 'plano fora do lance'));
    ok(r.dur <= F.length / 15 + .05, `replay mais longo que a gravação (${r.dur.toFixed(1)} s)`); ok(r.ritmo(r.chute) < r.ritmo(r.chute - 30) * .5, 'sem câmera lenta no chute');
    ok(RG.roteiro([]) === null && RG.roteiro(null) === null, 'gravação vazia quebrou'); const q = RG.entre(F[0], F[1], .5); ok(isFinite(q.bola.x + q.P[0].x), 'quadro do meio inválido');
    return `${F.length} quadros: chute no ${r.chute}, gol no ${r.gol}, ${r.planos.length} câmeras em ${r.dur.toFixed(1)} s`;
  }],
  ['E1', '1000 partidas seguidas: metas da seção 6.3', () => {
    const c = Calibragem.rodar(1000), ruins = c.linhas.filter(l => !l.ok); ok(!ruins.length, 'fora da meta: ' + ruins.map(l => l.nome + ' ' + l.valor).join(', '));
    return c.linhas.map(l => `${l.nome}: ${l.valor} (meta ${l.meta})`).join(' · ');
  }],
  ['J1', 'Pré-temporada, evolução jogando, opiniões, posição nova e torcida', () => {
    const K = Carreira, C = K.nova({ seed: 12, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0], t = K.time(C, 'porto'), rng = M.criarRng(5), meu = () => K.jogosDaData(C).find(j => j.casa === 'porto' || j.fora === 'porto');
    ok(C.nPre === 2 && meu() && meu().comp === 'pre', 'sem amistoso'); for (const g of ['leve', 'parelho', 'gigante']) { K.escolherPre(C, h, 'jovens', g); ok(C.pre[0].rodadas.every(r => r.length === 1), 'amistosos repetidos'); } const f = K.fe(h), conf = h.conf; K.avancar(C); K.avancar(C); ok(C.preFim && C.calendario[C.data].comp === 'liga' && h.jogos === 0 && h.conf === conf && Math.abs(K.fe(h) - f) <= 14, 'a pré-temporada contou como jogo oficial');
    const j = t.jogadores.find(x => x.idade <= 24 && x.pos !== 'GOL') || t.jogadores[12], g0 = M.geral(j); j.pot = Math.max(j.pot, g0 + 6); j.xp = 0; let n = 0; while (M.geral(j) < g0 + 3 && n++ < 90) K.ganharXp(C, h, j, 7.2, t); ok(n > 8 && n < 60 && h.evol.length, 'evolução fora do ritmo: ' + n);
    for (const tipo in K.FALAS) for (let i = 0; i < K.FALAS[tipo].ops.length; i++) { h.conversa = { tipo, j: tipo === 'base' ? t.base[t.base.length - 1].id : j.id, x: 'MEI', txt: 'a', vence: 99 }; delete j.treino; const r = K.responderConversa(C, h, i); ok(r && !h.conversa && !/undefined|null/.test(r), 'conversa quebrada: ' + tipo); }
    delete j.venda; const novo = j.pos === 'MEI' ? 'ATA' : 'MEI', g = M.geral(j); K.iniciarTreino(j, novo); K.fimDoTreino(C, t, j); ok(j.pos === novo && M.geral(j) >= g - 2 && !j.treino, 'posição não mudou');
    t.base[0].idade = 20; for (const a in t.base[0].attr) t.base[0].attr[a] = Math.max(t.base[0].attr[a], 78); h.pedido = { tipo: 'subir', j: t.base[0].id, nome: t.base[0].nome, vence: 99 }; const t0 = K.fe(h); const er = K.promover(C, t, t.base[0]); ok(!h.pedido && K.fe(h) > t0, er + ' a torcida não viu o pedido atendido'); let c = 0; for (let i = 0; i < 30; i++) { h.conversa = null; t.jogadores.forEach(x => { delete x.falou; x.semJogar = 6; }); K.puxarConversa(C, h, rng); if (h.conversa) c++; } ok(c > 20, 'ninguém opinou');
    const vistos = Object.keys(K.TIPOS_AUX).map(k => { const o = K.opcoesAux(C, h, k, 0); ok(o.itens.every(x => K.jogador(C, x.id) && x.txt && !/undefined|NaN/.test(x.txt)), 'dica quebrada'); if (k === 'jovens') ok(o.itens.every(x => K.jogador(C, x.id).idade <= 21), 'jovem velho'); return o.total; }); ok(vistos.some(Boolean), 'auxiliar sem nomes'); ok(K.validar(JSON.parse(JSON.stringify(C))), 'save inválido');
    return `Sobe 3 pontos em ${n} jogos bons; auxiliar com ${vistos.join(', ')} nomes (já, jovens, cara do time, baratos)`;
  }],
  ['J2', 'Copas em ida e volta e sala de troféus', () => {
    const K = Carreira, C = K.nova({ seed: 13, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }); while (!C.fim) { K.avancar(C); C.humanos.forEach(h => { if (h.ofertas) K.assumir(C, h, h.ofertas[0]); }); }
    ok([3, 4, 5].every(f => C.copa[f].conf.every(x => x.jogos.length === 2 && x.jogos.every(j => j.res) && x.jogos[0].casa === x.jogos[1].fora)) && C.copa[6].conf[0].jogos.length === 1, 'copa sem ida e volta'); if (C.lib) ok([1, 2, 3].every(f => C.lib[f].conf.every(x => x.jogos.length === 2 && x.vencedor)), 'Libertadores sem ida e volta');
    const c = C.campeoes.find(x => x.comp === 'copa'), t = K.time(C, c.id), v = K.trofeus(C, t), real = D.TITULOS && D.TITULOS[t.id] && D.TITULOS[t.id].copa, antes = real ? real.split(' ').length : 0, x = v.find(x => x.comp === 'copa'); ok(x && x.total === antes + 1 && x.novos[0] === K.ano(C), 'troféu novo não entrou na sala'); if (D.TITULOS) ok(Object.keys(D.TITULOS).every(id => D.TIMES.some(t => t.id === id)), 'título de clube que não existe');
    return `${t.nome}: ${v.map(x => x.nome + ' ' + x.total).join(', ')}`;
  }],
  ['K1', 'Moral do técnico, patrocínio, jornal, greve e clima', () => {
    const K = Carreira, pior = D.criarTimes(2026).filter(t => t.div === 3).sort((a, b) => K.nivel(a) - K.nivel(b))[0].id, C = K.nova({ seed: 21, curta: true, humanos: [{ nome: 'Teste', clube: pior }] }), h = C.humanos[0], t = K.time(C, pior), rng = M.criarRng(5); ok(K.moral(C, h) === K.MORAL_INICIAL, 'moral inicial errada');
    const abertos = C.times.filter(x => !K.semLiga(x) && K.aceita(C, h, x.id)), A = C.times.filter(x => x.div === 0); ok(abertos.length >= 15 && A.every(x => !K.aceita(C, h, x.id)), 'times grandes abertos no começo'); ok(/fim da temporada/.test(K.pedirEmprego(C, h, A[0].id)), 'trocou no meio do ano');
    if (C.selecoes) { ok(!K.assumirSelecao(C, h, 'sel_bra') && K.selecoesAbertas(C, h).length > 0 && K.selecoesAbertas(C, h).length < C.selecoes.length * .7, 'seleções sem trava'); } const craque = C.times.flatMap(x => x.jogadores).sort((a, b) => M.geral(b) - M.geral(a))[0]; ok(K.exigeJ(craque) > K.MORAL_INICIAL && /técnico/.test(K.oferecer(C, h, craque.id, 9e6).msg), 'craque sem trava');
    const cx = t.caixa; for (const k of ['camisa', 'estadio']) { ok(K.ofertasPatro(C, h, k).length === 3 && new Set(K.ofertasPatro(C, h, k).map(o => o.marca)).size === 3, 'ofertas repetidas'); ok(K.assinarPatro(C, h, k, 1) && !K.assinarPatro(C, h, k, 0) && K.contrato(C, t, k), 'contrato errado'); } ok(t.caixa === cx, 'pagou antes da hora'); while (h.jogos < 2) { K.avancar(C); } ok(t.fin['Patrocínio da camisa'] > 0 && t.fin['Nome do estádio'] > 0, 'patrocínio não pagou');
    let nj = 0; for (let i = 0; i < 25; i++) { t.jogadores.forEach(j => j.moral = i % 2 ? 40 : 85); K.publicarJornal(C, h, rng); if (h.jornal) { nj++; const n = K.reacoesJornal(h.jornal).length; ok(K.responderJornal(C, h, i % n) && !h.jornal, 'reação quebrada'); } } ok(nj > 15, 'ninguém falou com o jornal');
    const jg = C.ligas[t.div].flat().find(j => j.casa === t.id && !j.res); t.ingresso = 0; const p0 = K.publico(C, jg).pessoas; for (const op of ['falar', 'ingresso', 'treino', 'reforco', 'nada']) { h.promessaRef = null; K.comecarGreve(C, h, 'resultados'); ok(K.responderGreve(C, h, op), 'greve sem resposta'); } h.torcida = 60; t.ingresso = 0; K.comecarGreve(C, h, 'resultados'); ok(K.publico(C, jg).pessoas < p0 * .35, 'greve com estádio cheio'); h.greve = null;
    const cl = {}; C.ligas.flat(2).forEach(j => { const x = K.clima(C, j); ok(D.CLIMAS[x.clima] && x.temp > -20 && x.temp < 48 && (x.clima !== 'neve' || x.temp <= 2), 'clima estranho'); cl[x.clima] = (cl[x.clima] || 0) + 1; }); ok(K.validar(JSON.parse(JSON.stringify(C))), 'save inválido');
    return `${abertos.length} clubes abertos no começo; ${nj} entrevistas; ${JSON.stringify(cl)}`;
  }],
  ['K2', 'Aposentadorias, títulos e Copa do Mundo em jogo único', () => {
    const K = Carreira, C = K.nova({ seed: 8, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }); while (!C.fim) { K.avancar(C); const h = C.humanos[0]; if (h.ofertas) K.assumir(C, h, h.ofertas[0]); } ok(C.despedidas.length >= 8 && C.aposentam.length >= C.despedidas.length, 'ninguém parou'); const ids = C.aposentam.slice(), de = C.despedidas[0]; K.campeao(C, 'copa', C.humanos[0].clube); ok(C.humanos[0].festas.some(f => f.comp === 'copa'), 'título sem festa');
    K.novaTemporada(C); ok(ids.every(id => !K.clubeDe(C, id)), 'aposentado ainda joga'); ok(!C.despedidas.length && K.validar(JSON.parse(JSON.stringify(C))), 'save inválido');
    if (D.SELECOES) { const w = K.novaCopa({ seed: 2, humanos: [{ nome: 'T', selecao: 'sel_fra' }], idaVolta: true }); while (!w.fim) K.avancar(w); ok(w.calendario.length === 8 && w.cm.slice(1).every(f => f.conf.every(x => x.jogos.length === 1)), 'Copa do Mundo com ida e volta'); }
    return `${ids.length} jogadores pararam, entre eles ${de.nome}`;
  }],
  ['L1', 'Goleiro: a luva encontra a bola na defesa e fica longe no gol', () => {
    const G = raiz.WFM.Goleiro; let a = 0, b = 9; for (let y = 30.4; y <= 37.6; y += .1) for (const z of [.15, .8, 1.5, 2.3]) for (const gy of [33.2, 34, 34.9]) { const d = G.plano(gy, y, z, true); ok(Math.abs(d.y - y) < .001 && Math.abs(d.z - z) < .001, 'luva longe da defesa'); for (const l of [undefined, -1, 0, 1]) { const p = G.plano(gy, y, z, false, l), c = G.corpo(p); ok(isFinite(c.y + c.ang + c.sobe), 'salto inválido'); const i = Math.min(c.y, p.y), f = Math.max(c.y, p.y), livre = y < i ? i - y : y > f ? y - f : 0; b = Math.min(b, livre); a++; } } ok(b >= .4, 'a bola atravessa o goleiro: ' + b.toFixed(2)); return `${a} gols conferidos; folga mínima ${b.toFixed(2)} m`;
  }],
  ['L2', 'Áreas do clube, organizada, visitante, várzea, peneira e filhos', () => {
    const K = Carreira, I = raiz.WFM.Identidade, C = K.nova({ seed: 31, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0], t = K.time(C, 'porto'); t.caixa = 9e5; for (const k in K.AREAS) ok(!K.investir(C, t, k) && K.nomeObra({ tipo: k }), 'obra não começou: ' + k); for (let i = 0; i < 5; i++) { K.avancar(C); } ok(Object.keys(K.AREAS).every(k => t.infra[k] === 2) && t.fin['Loja do clube'] > 0 && t.fin['Sócio-torcedor'] > 0, 'área sem efeito');
    const j = C.ligas[0].flat().find(x => x.casa === 'porto' && !x.res); K.definirVisita(C, h, 20); const barato = K.visitantes(C, j); K.definirVisita(C, h, 190); const caro = K.visitantes(C, j); ok(barato.pessoas > caro.pessoas && caro.preco === 190 && K.publico(C, j).pessoas <= t.capacidade, 'preço do visitante sem efeito');
    for (const k in K.ACOES_ORG) { h.org.ult = -99; const x = h.org.humor; ok(!K.apoiarOrg(C, h, k) && h.org.humor > x, 'organizada não gostou'); } ok(K.config(C, j).mosaico, 'sem mosaico'); for (const k of ['onibus', 'mosaico', 'preco']) for (const s of [true, false]) { h.pedidoOrg = { k, vence: 99 }; ok(!/undefined/.test(K.textoOrg(C, h).txt) && K.responderOrg(C, h, s), 'pedido quebrado'); }
    const n0 = t.base.length + t.jogadores.length; ok(!K.irVarzea(C, h) && h.varzea.lista.length === 5 && K.observarVarzea(h, 0), 'várzea quebrada'); const v = h.varzea.lista[0].j, l = K.leitura(C, h, v); ok(l[0] < l[1], 'leitura errada'); if (t.jogadores.length < 32) ok(!K.assinarAmador(C, h, 0) && K.jogador(C, v.id) === v && t.base.length + t.jogadores.length === n0 + 1, 'amador não assinou'); t.base.length = 5; ok(!K.abrirPeneira(C, h) && h.peneira.lista.length === 12, 'peneira quebrada'); ok(K.fecharPeneira(C, h, h.peneira.lista.slice(0, 5).map(x => x.j.id)).n === 3 && t.base.length === 8 && !h.peneira.lista, 'aprovou errado');
    const r = M.criarRng(3); h.idolos = [{ nome: 'Ídolo Antigo', pos: 'ATA', g: 84 }]; for (let i = 0; i < 30 && !t.base.some(x => x.pai); i++) { t.base.length = 5; C.data = i; K.safra(C, t, r); } const f = t.base.find(x => x.pai); ok(f && f.idade >= 16, 'ninguém teve filho na base'); ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(C))))), 'save inválido');
    const cantos = new Set(C.times.map(x => I.canto(x).join() + I.mascote(x).nome)); ok(C.times.every(x => I.mascote(x).ico && !/[{}<>"]|undefined/.test(I.canto(x).concat(I.organizadas(x), I.bandeirao(x)).join())), 'identidade incompleta'); return `Visitantes: ${barato.pessoas} a R$ 20 e ${caro.pessoas} a R$ 190. ${f.nome}, filho de ${f.pai}. ${cantos.size} cantos`;
  }],
  ['L3', 'Colega que convence, marcas e convocação', () => {
    const K = Carreira, C = K.nova({ seed: 33, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0], t = K.time(C, 'porto'); t.caixa = 9e5; h.rep = 50; let n = 0, s = 0, alvo = null; for (const x of C.times.slice(0, 40).flatMap(x => x.jogadores)) { if (t.jogadores.includes(x)) continue; const e = K.embaixador(C, h, x.id); ok(e && e.chance > 0 && e.chance < 1, 'chance errada'); n++; if (K.convencer(C, h, x.id).ok) { s++; if (!alvo && K.exigeJ(x) > 50 && K.exigeJ(x) <= 66) alvo = x; } } ok(s > n * .1 && s < n * .9, 'ligações desequilibradas'); if (alvo) { ok(K.querVir(C, alvo, K.clubeDe(C, alvo.id), t) || M.geral(alvo) > K.nivel(t) + 15, 'a ligação não ajudou'); const rep = h.rep; K.oferecer(C, h, alvo.id, 10); ok(h.rep === rep, 'a moral mudou com a ligação'); }
    ok(C.times.every(x => { const p = K.patrosDe(C, x); return K.humano(C, x.id) || p.camisa && p.estadio; }), 'clube sem marca'); { const x = C.times.find(q => !q.selecao), p0 = x.patro; x.patro = { camisa: { marca: 'Marca de save antigo', ano: C.temporada, fixo: 7 } }; const p = K.contrato(C, x, 'camisa'); ok(p.marca !== 'Marca de save antigo' && p.fixo === 7 && K.contrato(C, x, 'camisa').marca === p.marca, 'marca antiga não trocou'); x.patro = p0; } let txt = ''; if (C.selecoes) { h.rep = 100; ok(K.assumirSelecao(C, h, 'sel_bra'), 'não assumiu'); for (let i = 0; i < 12 && !K.podeConvocar(C, h); i++) K.avancar(C); ok(K.podeConvocar(C, h), 'sem convocação'); const S0 = K.time(C, 'sel_bra'), c = K.candidatos(C, h), sai = S0.jogadores.filter(j => j.pos === 'ATA')[0], entra = c.find(x => x.j.pos === 'ATA') || c[0], fica = S0.jogadores.filter(j => j !== sai).map(j => j.id); ok(/precisa ter/.test(K.convocar(C, h, fica, [])), 'aceitou lista curta'); ok(!K.convocar(C, h, fica, [entra.j.id]) && S0.jogadores.length === 26 && S0.jogadores.some(j => j.nome === entra.j.nome) && !K.podeConvocar(C, h), 'convocação errada'); ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(C))))), 'save inválido'); txt = `; ${entra.j.nome} chamado`; }
    return `${s} de ${n} ligações deram certo${txt}`;
  }],
  ['L4', 'Comandos simples, pênalti com mira e VAR no controle', () => {
    const A = raiz.WFM.Arcade, v = { REVISAO: 0, ANULADO: 0, CONFIRMADO: 0 }; let g = 0, pen = 0; for (let s = 0; s < 4; s++) { const J = new A({ ...cfg(60 + s), var: true }, { minutos: 2, simples: true, dificuldade: 'facil', humanos: { CASA: true } }); let k = 0, f = 0; if (s < 2) J.parar('PENALTI', s ? 'FORA' : 'CASA', s ? 11 : 94, 34, true); while (J.fase !== 'fim' && k++ < 40000) { const a = J.ctl.CASA, tem = J.com === a; J.atualizar(1 / 60, { CASA: { x: J.fase === 'parada' ? .5 : 1, y: 0, passe: k % 70 === 0, chute: J.fase === 'parada' ? k % 40 === 0 : tem && a && a.x > 84 && k % 12 === 0 } }); if (J.fase === 'intervalo') J.segundoTempo(); if (J.fase === 'var') f++; ok(isFinite(J.bola.x + J.bola.y + J.bola.z), 'bola inválida'); } ok(J.fase === 'fim', 'não terminou'); const p = J.partida(), r = M.resumo(p); igual({ CASA: r.CASA.gols, FORA: r.FORA.gols }, p.placar, 'placar não bate'); g += p.placar.CASA; pen += p.eventos.filter(e => e.tipo === 'PENALTI').length; p.eventos.forEach(e => { if (e.tipo === 'VAR') v[e.resultado]++; }); } ok(g > 0 && pen >= 2, `faltou gol ou pênalti: ${g}, ${pen}`); ok(v.REVISAO === v.ANULADO + v.CONFIRMADO, 'revisão sem decisão'); return `${g} gols, ${pen} pênaltis, ${v.REVISAO} revisões do VAR (${v.ANULADO} anuladas)`;
  }],
  ['P8', 'Três botões (J, K e L) e confusão no controle', () => {
    const A = raiz.WFM.Arcade; let gols = 0, passes = 0, conf = 0; for (let s = 0; s < 3; s++) { const J = new A({ ...cfg(90 + s), quente: 1 }, { minutos: 2, modo: 'dls', dificuldade: 'facil', humanos: { CASA: true } }); let n = 0; while (J.fase !== 'fim' && n++ < 60 * 900) { const a = J.ctl.CASA, g = J.gol('CASA'), c = { x: 0, y: 0 }; if (a) { const d = Math.hypot(g.x - a.x, g.y - a.y) || 1, tem = J.com === a; if (J.fase === 'parada') c.passe = c.chute = n % 40 < 5; else if (tem) { c.x = (g.x - a.x) / d; c.y = (g.y - a.y) / d; if (d < 22) c.chute = n % 40 < 22; else c.passe = n % 70 < 5; } else c.passe = true; } J.atualizar(1 / 60, { CASA: c }); if (J.fase === 'intervalo') J.segundoTempo(); }
      ok(J.fase === 'fim', 'a partida não terminou'); const p = J.partida(); gols += p.placar.CASA; passes += p.eventos.filter(e => e.tipo === 'PASSE' && e.time === 'CASA').length; conf += p.eventos.filter(e => e.tipo === 'CONFUSAO').length; ok(p.eventos.filter(e => e.tipo === 'CONFUSAO').length <= 1, 'mais de uma confusão'); }
    const J = new A({ ...cfg(5), quente: 1 }, { modo: 'dls', humanos: { CASA: true } }); J.brigar(J.T.FORA.campo[3], J.T.CASA.campo[8], 50, 30); for (let i = 0; i < 400; i++) J.atualizar(1 / 60, {}); ok(J.fase !== 'briga', 'a confusão não acabou'); ok(gols > 0 && passes > 10, 'os botões não fizeram efeito'); return `${gols} gols e ${passes} passes com os três botões; ${conf} confusões`;
  }],
  ['P9', 'Funções, contratos, rival, ingresso e nervosismo', () => {
    const K = Carreira, C = K.nova({ seed: 41, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0], t = K.time(C, 'porto'); ok(C.times.every(x => x.jogadores.every(j => K.funcaoCurta(j))), 'jogador sem função'); for (const f in M.FORMACOES) M.FORMACOES[f].forEach(s => ok(K.FUNCAO_CURTA[K.funcaoLugar(s)], 'vaga sem função'));
    ok(t.jogadores.every(j => j.fim >= C.temporada), 'contrato vencido no começo'); const a = t.jogadores[3], b = t.jogadores[4], c = t.jogadores[6]; for (const j of [a, b, c]) { j.fim = C.temporada; j.moral = 80; j.idade = 25; } t.caixa = 9e5; K.contratoDe(C, a); if (K.pedeRenovar(C, t, a).quer) ok(K.renovar(C, h, a.id, 'pede').ok && a.fim > C.temporada, 'não renovou'); K.renovar(C, h, b.id, 'nao'); ok(!K.vencendo(C, h).includes(b) && b.semAcordo, 'recusa sem efeito');
    const rv = K.time(C, t.rival), x = t.jogadores[8], f0 = K.fe(h); K.transferir(C, x.id, rv.id, 100); ok(K.fe(h) < f0 && h.capas.length === 1 && h.capas[0].mau && C.negocios[0].rival && /rival/.test(C.noticias.map(n => n.txt).slice(0, 4).join()), 'ida ao rival não saiu no jornal');
    t.ingresso = 1; K.queixar(C, h, t, M.criarRng(1)); ok(h.queixa && K.responderQueixa(C, h, 0) && t.ingresso === 0 && !h.queixa, 'queixa do ingresso quebrada');
    const jogo = C.ligas[t.div].flat().find(j => j.casa === 'porto' && j.fora === t.rival) || C.ligas[t.div].flat().find(j => [j.casa, j.fora].includes('porto')), cf = K.config(C, jogo), D1 = K.dicasRival(C, h, jogo); ok(D1.dicas.length >= 3 && D1.dicas.every(d => d.tit && d.txt && !/undefined|NaN|null/.test(d.tit + d.txt)), 'dica quebrada'); ok(cf.tv.canais.length && cf.importancia > 0 && cf.quente > 0, 'jogo sem TV ou sem peso');
    let calmo = 0, bravo = 0, per = 0, n = 0; for (let s = 0; s < 400; s++) for (const j of t.jogadores.slice(0, 11)) { n++; if (M.nervosismo(j, .1, s)) calmo++; if (M.nervosismo(j, 1, s)) bravo++; } ok(calmo === 0 && bravo > n * .05 && bravo < n * .6, 'nervosismo fora do ritmo: ' + bravo / n); const q = { j: t.jogadores[9], cond: 90, moral: 70 }, g = { j: t.jogadores.find(j => j.pos === 'GOL') }, e = { zona: 3, forca: 60 }, p0 = M.chancesPenalti(q, g, e, {}, .5), p1 = M.chancesPenalti({ ...q, nervo: 1 }, g, e, {}, .5); ok(p1.fora > p0.fora + .04, 'nervoso não erra mais pênalti');
    for (let s = 0; s < 60; s++) { const p = M.simular({ ...cfg(s), quente: 1 }, []), v = p.eventos.filter(e => e.tipo === 'CONFUSAO'); ok(v.length <= 1, 'duas confusões'); if (v.length) per++; } ok(per >= 5 && per <= 40, 'confusão fora do ritmo: ' + per); while (!C.fim) K.avancar(C); K.novaTemporada(C); if (h.clube === 'porto') ok(!t.jogadores.includes(b) && t.jogadores.length >= 18, 'quem não renovou continuou'); ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(C))))), 'save inválido');
    return `Nervosos em decisão: ${Math.round(bravo / n * 100)}%; confusão em ${per} de 60 clássicos; pênalti para fora: ${Math.round(p0.fora * 100)}% calmo, ${Math.round(p1.fora * 100)}% nervoso`;
  }],
  ['Q1', 'Data FIFA: seleção só joga contra seleção, eliminatórias e copas de cada continente', () => {
    const K = Carreira; if (!K.TODAS_SELECOES) return 'Pacote de seleções não instalado'; const KC = raiz.WFM.COMPETICOES, C = K.nova({ seed: 12, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0], vistos = new Set(); h.rep = 100; let jogos = 0; ok(K.assumirSelecao(C, h, 'sel_bra'), 'não assumiu'); const copa1 = C.cm[0].grupos.map(g => g.ids.join()).join();
    for (let y = 1; y <= 4; y++) {
      C.calendario.forEach((c, d) => { C.data = d; const js = K.jogosDaData(C, d), us = js.flatMap(j => [j.casa, j.fora]); if (c.fifa) ok(js.every(j => K.ehSelecao(j.comp)), 'clube em data FIFA'); ok(new Set(us).size === us.length, 'time duas vezes na data'); js.forEach(j => ok(!!K.time(C, j.casa).selecao === !!K.time(C, j.fora).selecao, 'clube contra seleção')); const v = js.filter(j => K.ehSelecao(j.comp)); v.forEach(j => { vistos.add(j.comp); jogos++; K.simularJogo(C, j); }); if (v.length) K.partes(c).forEach(p => K.fecharParte(C, p)); });
      if (y === 3) ok(C.campeoes.some(c => c.comp === 'eur') && C.campeoes.some(c => c.comp === 'cam'), 'sem Eurocopa ou Copa América'); if (y === 4) { const V = K.vagasDaCopa(C); ok(V.length === 48 && new Set(V).size === 48 && Object.keys(C.sel.vagas).length === 6, 'vagas da Copa erradas'); }
      C.temporada++; C.copa = [{ conf: [] }]; K.montarCopas(C, K.rng(C, 'x')); K.montarCalendario(C); C.artilharia = {}; K.divs(C).concat(K.listaComps(C)).forEach(k => C.artilharia[k] = {});
    }
    ok(C.cm && C.cm[0].grupos.map(g => g.ids.join()).join() !== copa1, 'a segunda Copa não usou as eliminatórias'); for (const k in KC) if (KC[k].selecao) ok(vistos.has(k), 'não houve ' + k); ok(K.rankingFifa(C)[0].p > 1600, 'ranking parado'); return `${jogos} jogos entre seleções em quatro anos; ${vistos.size} competições`;
  }],
  ['Q2', 'Jogador fiel ao clube, homenagem na despedida e opinião sobre a renovação', () => {
    const K = Carreira, C = K.nova({ seed: 9, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0], t = K.time(C, 'porto'), j = t.jogadores.find(x => x.pos === 'MEI'); K.marcarFieis(C); ok(C.times.flatMap(x => x.jogadores).some(x => x.fiel), 'ninguém criou raiz'); j.fiel = t.id; j.idade = 38; j.hist = [80, 12, 3];
    const outro = C.times.find(x => x.div === t.div && x !== t); ok(!K.querVir(C, j, t, outro) && K.recusaSair(t, j), 'fiel aceitou sair'); const p = K.pedeRenovar(C, t, j); ok(p.quer && p.fiel, 'fiel não quer renovar'); for (const x of t.jogadores) { const o = K.opiniaoRenovar(C, t, x); ok(['sim', 'menos', 'nao'].includes(o.v) && o.txt.length > 20 && !/undefined|NaN/.test(o.txt), 'opinião quebrada'); } const vs = new Set(C.times.slice(0, 20).flatMap(x => x.jogadores.map(y => K.opiniaoRenovar(C, x, y).v))); ok(vs.size === 3, 'o auxiliar só diz a mesma coisa');
    C.artilharia.A[j.id] = 4; K.aposentar(C); const x = h.homenagens.find(y => y.id === j.id); ok(x && x.idolo && x.jogos === 80, 'sem homenagem'); h.homenagens = [x]; const op = K.opcoesHomenagem(C, h, x), f = K.fe(h); ok(op.length >= 2, 'sem opções'); K.homenagear(C, h, op[op.length - 1][0]); ok(K.fe(h) > f && t.lendas[0].nome === j.nome && !h.homenagens.length, 'homenagem sem efeito'); if (t.camisas) { const n = { id: 'novo_1', num: t.camisas[0] }; t.jogadores = t.jogadores.filter(y => y !== j); K.numerar(t, n); ok(n.num !== t.camisas[0], 'usaram a camisa aposentada'); } return `${C.times.flatMap(y => y.jogadores).filter(y => y.fiel).length} jogadores querem parar onde estão`;
  }],
  ['R1', 'Mais de uma posição, fintas, perna ruim e qualidades', () => {
    const js = Carreira.nova({ seed: 5, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }).times.flatMap(t => t.jogadores), P = ['GOL', 'ZAG', 'LAT', 'MEI', 'ATA']; let dois = 0; const f = [0, 0, 0, 0, 0, 0];
    for (const j of js) { const o = M.outrasPos(j), q = M.qualidades(j), a = M.finta(j), b = M.pernaRuim(j); ok(o.every(p => P.includes(p) && p !== j.pos) && (j.pos !== 'GOL' || !o.length), 'posição extra errada'); ok(a >= 1 && a <= 5 && b >= 1 && b <= 5, 'estrela fora da escala'); ok(q.bons.length >= 2 && q.bons.every(x => x.txt), 'sem qualidades'); dois += o.length > 0; f[a]++; }
    ok(dois / js.length > .12 && dois / js.length < .6, 'polivalentes demais ou de menos'); ok((D.LIGAS.length < 5 || f[5] > 5) && f[5] < js.length * .02, 'cinco estrelas fora do normal'); return `${Math.round(dois / js.length * 100)}% jogam em mais de uma posição; ${f[5]} jogadores têm 5 estrelas de finta`;
  }],
  ['R2', 'Técnicos em todos os clubes, trocas durante o ano, metas e prêmios', () => {
    const K = Carreira, C = K.nova({ seed: 12, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), h = C.humanos[0]; C.times.forEach(t => ok(K.tecnico(C, t.id), 'clube sem técnico: ' + t.nome)); const v = K.metasDe(C, h); ok(v.some(m => m.p) && v.some(m => !m.p), 'faltam metas'); ok(h.reuniao && !h.reuniao.visto, 'sem reunião'); const pr = K.prioridades(C, h); ok(pr.lista.length && pr.conselho, 'sem prioridades');
    const t = K.time(C, h.clube); for (const j of t.jogadores.slice(0, 8)) ok(K.opiniaoVenda(C, t, j, K.valor(j), null).txt.length > 15, 'sem opinião de venda'); const r = K.pedirDinheiro(C, h, 'reforco'); ok(typeof r.ok === 'boolean' && r.msg, 'pedido sem resposta');
    while (!C.fim) { K.avancar(C); if (h.ofertas) K.assumir(C, h, h.ofertas[0]); } ok(C.danca.length > 3, 'ninguém trocou de técnico'); const p = C.premios[0]; ok(['FIFA The Best', 'Bola de Ouro'].every(g => p.it.some(x => x.g === g)) && p.it.some(x => /Pusk/.test(x.nome)), 'faltam prêmios'); ok(!/undefined|NaN/.test(JSON.stringify(p)), 'prêmio quebrado'); ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(C))))), 'save ruim'); return `${C.danca.length} trocas de técnico e ${p.it.length} prêmios na temporada`;
  }],
  ['R3', 'Carreira de jogador: joga, evolui, salva e vira técnico', () => {
    const K = Carreira, clube = K.clubesParaComecar()[0].id, C = K.novaJogador({ nome: 'Zé Teste', pos: 'ATA', estilo: 'driblador', pe: 'E', num: 10, pele: 1, cabelo: 1, selecao: 'sel_bra', clube, idade: 18, seed: 4, curta: true }), g = M.geral(K.eu(C)); let jogos = 0; ok(K.treinarEu(C, 'drible').ok, 'não treinou'); ok(!K.treinarEu(C, 'drible').ok, 'treinou duas vezes');
    while (!C.fim) { const j = K.jogosDaData(C).find(x => K.euNoJogo(C, x)); if (j) { jogos++; ok(['titular', 'banco', 'fora'].includes(K.statusEu(C, j).s), 'situação errada'); } if (C.eu.evento) K.responderEvento(C, 0); K.avancar(C); ok(K.eu(C), 'o jogador sumiu'); }
    const S = C.eu.temporadas[0]; ok(S.jogos > 3 && S.nota > 4, 'não jogou'); ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(C))))), 'save ruim'); const h = K.virarTecnico(C); ok(h.ofertas.length && !C.eu, 'não virou técnico'); return `${S.jogos} jogos em ${jogos} possíveis, nota ${String(S.nota).replace('.', ',')}, geral de ${g} para ${S.g}`;
  }],
  ['R4', 'Partida no controle com um jogador só e fintas em campo', () => {
    if (!raiz.WFM.Arcade) return 'Sem o modo no controle'; const c = cfg(31), id = M.escalar(c.casa.time, '4-3-3')[10], J = new raiz.WFM.Arcade(c, { minutos: 2, humanos: { CASA: true }, trava: { L: 'CASA', id } }); let n = 0, fin = 0; const ctr = { x: 1, y: 0 };
    while (J.fase !== 'fim' && n++ < 40000) { ctr.passe = n % 50 < 3; ctr.chute = n % 170 < 4; J.atualizar(1 / 60, { CASA: ctr }); ok(!J.ctl.CASA || J.ctl.CASA.id === id, 'controlou outro jogador'); if (J.fase === 'intervalo') J.segundoTempo(); } fin = J.eventos.filter(e => e.tipo === 'DRIBLE' && e.finta).length; ok(n > 500, 'partida não andou'); return `Sempre o mesmo jogador; ${fin} fintas na partida`;
  }],
  ['S1', 'Vaia da torcida e nota ao vivo do jogador', () => {
    if (!raiz.WFM.Arcade || !raiz.WFM.Vaia) return 'Sem o modo no controle'; const v = new raiz.WFM.Vaia(), co = { posse: 'FORA', bola: { x: 20, y: 34 }, evento: { tipo: 'PASSE' } }; let m = { CASA: 0, FORA: 0 }; for (let i = 0; i < 900; i++) { const r = v.passo(co, 1 / 60); m.CASA = Math.max(m.CASA, r.CASA); m.FORA = Math.max(m.FORA, r.FORA); } ok(m.CASA > .3 && m.FORA < .05, 'a torcida vaiou o time errado');
    let J, id, mud = 0; for (const sd of [31, 32, 33]) { const c = cfg(sd); id = M.escalar(c.casa.time, '4-3-3')[10]; J = new raiz.WFM.Arcade(c, { minutos: 2, humanos: { CASA: true }, trava: { L: 'CASA', id } }); let n = 0; mud = 0; J.aoNota = () => mud++; const ctr = { x: 1, y: 0 }; while (J.fase !== 'fim' && n++ < 40000) { ctr.passe = n % 50 < 3; ctr.chute = n % 130 < 4; J.atualizar(1 / 60, { CASA: ctr }); if (J.fase === 'intervalo') J.segundoTempo(); } if (mud > 1) break; } /* a nota muda com gols; um jogo sem gol não diz nada */
    const p = J.partida(); ok(mud > 1, 'a nota não mudou'); igual(M.resumo(p).jogadores[id].nota, J.nota, 'nota final diferente da mostrada em campo'); return `Nota ${String(J.nota).replace('.', ',')} depois de ${mud} lances que contaram`;
  }],
  ['S2', 'Moral do jogador e empresário', () => {
    const K = Carreira, C = K.novaJogador({ nome: 'Zé Teste', pos: 'ATA', estilo: 'finalizador', pe: 'D', num: 9, pele: 1, cabelo: 1, selecao: 'sel_bra', clube: K.clubesParaComecar()[0].id, idade: 18, seed: 4, curta: true }), meu = K.meuClube(C).id, forte = C.times.filter(t => t.id !== meu).sort((a, b) => K.exige(b) - K.exige(a))[0];
    C.eu.rep = 12; ok(!K.clubeAceitaEu(C, forte) || K.exige(forte) <= 12, 'clube grande aceitou desconhecido'); for (let i = 0; i < 5; i++) { C.eu.propostas = []; K.gerarPropostas(C, 1); ok(C.eu.propostas.every(p => K.clubeAceitaEu(C, K.time(C, p.clube))), 'proposta acima da moral'); } C.eu.rep = 100; ok(K.clubeAceitaEu(C, forte), 'craque recusado');
    C.eu.rep = 12; ok(K.trocarAgente(C, 'helena'), 'empresário de ponta aceitou iniciante'); C.eu.rep = 80; ok(!K.trocarAgente(C, 'helena') && K.agente(C).nego > 0, 'não trocou de empresário'); C.eu.evento = 'aumento'; const a = K.conselhoEvento(C); ok(a.txt && Number.isInteger(a.i), 'sem conselho'); ok(K.conselhos(C).length, 'empresário calado'); return 'Clube e empresário grandes só com moral';
  }],
  ['S3', 'Várias pessoas no mesmo time, entrando e saindo', () => {
    const A = raiz.WFM.Arcade; if (!A || !raiz.WFM.ArcadeRede) return 'Sem o modo no controle'; const J = new A(cfg(12), { minutos: 2, modo: 'dls', humanos: { CASA: true, CASA2: true, FORA: true } }); let n = 0;
    while (J.fase !== 'fim' && n++ < 40000) { const c = {}; J.todos.forEach((k, i) => { c[k] = { x: Math.sin(n / 70 + i), y: Math.cos(n / 90 + i), passe: (n + i * 20) % 60 < 3, chute: (n + i * 31) % 190 < 4 }; }); if (n === 900) J.entrarPiloto('FORA2'); if (n === 2000) J.largarPiloto('CASA'); if (n === 3000) J.largarPiloto('CASA2'); if (n === 3600) J.entrarPiloto('CASA'); J.atualizar(1 / 60, c); if (J.fase === 'intervalo') J.segundoTempo(); const v = J.todos.map(k => J.ctl[k]).filter(Boolean); ok(new Set(v).size === v.length, 'duas pessoas no mesmo jogador'); }
    ok(J.fase === 'fim' && J.hum.CASA && J.todos.includes('FORA2'), 'não terminou bem'); M.resumo(J.partida()); return 'De uma a duas pessoas por lado, sem dois comandos no mesmo jogador';
  }],
  ['S4', 'A mesma carreira em dois aparelhos', () => {
    const R = raiz.WFM.RedeDados; if (!R) return 'Sem a parte de rede'; const C = Carreira.nova({ seed: 7, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }), B = R.copia(C), v = R.copia(C); for (let i = 0; i < 5; i++) { Carreira.avancar(C); const o = JSON.parse(JSON.stringify(R.diferenca(v, C))); R.aplicar(v, o); R.aplicar(B, o); } igual(R.diferenca(B, C).length, 0, 'cópias diferentes'); igual(R.soma(B), R.soma(C), 'conferência diferente');
    const h = new R.Historico(), x = [['s', ['times', 3, 'caixa'], 5]]; h.entrou('a', x); ok(h.conflito('b', 0, x), 'não viu o conflito'); ok(!h.conflito('b', 1, x) && !h.conflito('b', 0, [['s', ['times', 4, 'caixa'], 5]]), 'conflito onde não havia'); const m = {}; R.aplicar(m, [['s', ['__proto__', 'mau'], 1]]); ok({}.mau === undefined, 'aceitou caminho proibido'); igual(R.limpo('<b>"oi"</b>'), 'boi/b', 'texto de fora sem limpeza'); return 'Cinco datas copiadas sem diferença e conflito recusado';
  }],
  ['S5', 'Partida desenhada em outro aparelho', () => {
    const A = raiz.WFM.Arcade, N = raiz.WFM.ArcadeRede; if (!A || !N) return 'Sem o modo no controle'; const c = cfg(9), op = { minutos: 2, modo: 'dls', humanos: { CASA: true, FORA: true } }, J = new A(c, op), L = N.remoto(c, { ...op, eu: 'FORA', pedir() {} }); let t = 0, pior = 0; const pos = []; for (let i = 0; i < 1500; i++) { t += 1000 / 60; J.atualizar(1 / 60, { CASA: { x: 1, y: 0 }, FORA: { x: -1, y: .2 } }); pos.push([t, J.bola.x]); if (i % 2 === 0) L.receber(JSON.parse(JSON.stringify(N.foto(J, t)))); L.atualizar(1 / 60); if (i > 60) { const q = pos[Math.max(0, i - 5)][1]; pior = Math.max(pior, Math.min(Math.abs(L.bola.x - q), Math.abs(L.bola.x - pos[i - 8][1]), Math.abs(L.bola.x - J.bola.x))); } }
    igual(L.P.size, J.P.size, 'faltam jogadores'); ok(Math.abs(L.min - J.min) < .2, 'relógio atrasado'); ok(pior < 4, 'bola longe do lugar: ' + pior.toFixed(1)); const e = new N.Entradas(); e.chegou('FORA', N.comando({ x: 3, y: 0, chute: true })); e.chegou('FORA', N.comando({ x: 1, y: 0 })); const r = e.ler('FORA'); ok(r.chute && r.x === 1 && !e.ler('FORA').chute, 'toque rápido perdido'); return 'Mesma partida com menos de um décimo de segundo de atraso';
  }],
  ['T1', 'Cada um na sua posição', () => {
    const K = Carreira, C = K.nova({ seed: 5, curta: true, humanos: [{ nome: 'Teste', clube: D.TIMES[0].id }] }); let fora = 0, n = 0; for (const t of C.times) { const ids = M.escalar(t, t.formacao); igual(new Set(ids.filter(Boolean)).size, 11, 'escalação incompleta: ' + t.nome); for (const { j, vaga } of K.improvisados(t, t.formacao, ids)) { n++; if (t.jogadores.some(x => x.pos === vaga[0] && x.id !== j.id && M.disponivel(x) && !ids.includes(x.id))) fora++; } } igual(fora, 0, 'improvisou com jogador da posição no banco');
    const t = C.times[0], g = t.jogadores.filter(j => j.pos === 'LAT'); g.forEach(j => j.lesao = 3); const ids = M.escalar(t, '4-3-3'); igual(new Set(ids.filter(Boolean)).size, 11, 'ficou buraco no time'); ok(!ids.some(id => g.some(j => j.id === id)), 'escalou machucado'); ok(M.FORMACOES['4-3-3'].every((s, i) => (s[0] === 'GOL') === (t.jogadores.find(j => j.id === ids[i]).pos === 'GOL')), 'goleiro fora do gol'); return `${C.times.length} times, ${n} improvisados por falta de opção`;
  }],
  ['T2', 'Comissão técnica por estrelas', () => {
    const K = Carreira, C = K.nova({ seed: 5, curta: true, humanos: [{ nome: 'Teste', clube: D.TIMES[0].id }] }), h = C.humanos[0], t = K.time(C, h.clube); h.rep = 100; t.caixa = 1e6; let n = 0;
    for (const k in K.CARGOS) { const v = K.candidatosEquipe(C, h, k); igual(v.length, 5, 'faltam candidatos'); ok(v.every(x => x.q >= 1 && x.q <= 5), 'estrelas fora da escala'); const a = v.slice().sort((x, y) => y.q - x.q); ok(a[0].sal > a[4].sal || a[0].q === a[4].q, 'estrela não pesa no salário'); const r = K.contratarEquipe(C, h, k, a[0].n); ok(!r || typeof r === 'string', 'resposta errada'); if (!r) { n++; igual(K.estrelaDe(t, k), a[0].q, 'estrela não valeu'); } }
    ok(n > 5, 'ninguém aceitou'); const f = K.folhaEquipe(t); ok(f > 0, 'sem folha'); const L = K.expandir(JSON.parse(JSON.stringify(K.compactar(C)))); ok(K.validar(L), 'save ruim'); igual(K.folhaEquipe(K.time(L, h.clube)), f, 'comissão perdida no save'); return `${n} cargos preenchidos`;
  }],
  ['T3', 'Passe no estilo de celular: quem recebe vai até a bola', () => {
    if (!raiz.WFM.Arcade) return 'Sem o modo no controle'; let certos = 0, todos = 0; for (let s = 1; s < 4; s++) { const J = new raiz.WFM.Arcade(cfg(s), { minutos: 2, modo: 'dls', dificuldade: 'facil', humanos: { CASA: true } }); let t = 0; J.aoEvento = e => { if (e.tipo === 'PASSE' && e.time === 'CASA') certos++; }; while (J.fase !== 'fim' && t++ < 30000) { const q = J.ctl.CASA, eu = q && J.com === q, c = { x: eu ? 1 : 0, y: 0, passe: eu && t % 60 < 3 }; if (c.passe && t % 60 === 0) todos++; J.atualizar(1 / 60, { CASA: c }); if (J.fase === 'intervalo') J.segundoTempo(); } } ok(certos > 15, 'poucos passes certos: ' + certos); return `${certos} passes certos em três partidas, só com a direção e o J`;
  }],
  ['T4', 'Carreira de jogador com amigos', () => {
    const K = Carreira, X = raiz.WFM.RedeDados, v = K.clubesParaComecar(), a = v[0].id, b = v.find(t => t.div === v[0].div && t.id !== a).id, o = (nome, pos, estilo, clube) => ({ nome, pos, estilo, pe: 'D', num: 9, pele: 1, cabelo: 1, selecao: 'sel_bra', clube, idade: 18, seed: 4, curta: true }), C = K.novaJogador(o('Ana', 'ATA', 'matador', a)); K.abrirEus(C); igual(K.entrarJogador(C, o('Beto', 'ATA', 'velocista', a)), 1, 'amigo não entrou'); igual(K.entrarJogador(C, o('Caio', 'MEI', 'maestro', b)), 2, 'rival não entrou'); ok(typeof K.entrarJogador(C, o('Zé', 'MEI', 'maestro', C.times.slice().sort((x, y) => K.exige(y) - K.exige(x))[0].id)) === 'string', 'iniciante em clube grande');
    ok(!Object.keys(C).includes('eu'), 'o dono do aparelho foi para o save'); let juntos = 0, jogou = null; while (!C.fim) { const j = K.jogosDaData(C).find(x => K.euNoJogo(C, x)); if (j) { const c = K.config(C, j), ids = c.eus.map(x => x.id); if (ids.length > 1) { juntos++; const l = c[c.eus[0].L.toLowerCase()]; igual(new Set(l.titulares).size, 11, 'dois na mesma vaga'); if (!jogou) jogou = c; } } K.avancar(C); K.cadaEu(C, () => ok(K.eu(C), 'um jogador sumiu')); }
    ok(juntos > 3, 'amigos não jogaram juntos'); ok(C.eus.every(e => e.temporadas[0].jogos > 3), 'alguém não jogou'); const L = K.expandir(JSON.parse(JSON.stringify(K.compactar(C)))); ok(K.validar(L), 'save ruim'); igual(X.soma(L), X.soma(C), 'cópia diferente'); K.novaTemporada(C); igual(C.eus.length, 3, 'perdeu gente na virada do ano');
    if (raiz.WFM.Arcade) { const c = jogou, S = c.eus, J = new raiz.WFM.Arcade(c, { minutos: 2, modo: 'dls', humanos: { [S[0].L]: true, [S[1].L + 2]: true }, travas: { [S[0].L]: S[0].id, [S[1].L + 2]: S[1].id } }); let n = 0; while (J.fase !== 'fim' && n++ < 40000) { const z = { x: Math.sin(n / 90), y: Math.cos(n / 70), passe: n % 60 < 3, chute: n % 200 < 8 }; J.atualizar(1 / 60, { [S[0].L]: z, [S[1].L + 2]: z }); [S[0].L, S[1].L + 2].forEach((k, i) => ok(!J.ctl[k] || J.ctl[k].id === S[i].id, 'controlou o jogador do amigo')); if (J.fase === 'intervalo') J.segundoTempo(); } const p = J.partida(); ok(S.every(x => p.notas[x.id] >= 3), 'faltou a nota de alguém'); }
    return `${juntos} jogos juntos na temporada, cada um com a sua nota`;
  }],
  ['T5', 'Comandos do PES, nome de quem fez o gol e pedido para sair', () => {
    const A = raiz.WFM.Arcade; if (!A) return 'Sem o modo no controle'; let gols = 0, certos = 0, sai = 0;
    for (let s = 1; s < 9; s++) { const J = new A(cfg(s), { minutos: 2, modo: 'pes', dificuldade: 'facil', humanos: { CASA: true } }); const c0 = J.cfg, ids = { CASA: new Set(c0.casa.time.jogadores.map(j => j.id)), FORA: new Set(c0.fora.time.jogadores.map(j => j.id)) }; J.aoEvento = e => { if (e.tipo === 'GOL') { gols++; if (ids[e.time].has(e.autor)) certos++; } }; let t = 0;
      while (J.fase !== 'fim' && t++ < 30000) { const q = J.ctl.CASA, eu = q && J.com === q, c = { pes: true, x: eu ? 1 : (J.bola.x - (q ? q.x : 0)) / 30, y: eu ? 0 : (J.bola.y - (q ? q.y : 0)) / 30, passe: !eu && t % 40 < 20, chute: eu && J.u('CASA', q.x) > 80, enfia: eu && t % 90 === 0, troca: !eu && t % 120 === 0, correr: true }; J.atualizar(1 / 60, { CASA: c }); if (J.fase === 'intervalo') J.segundoTempo(); } }
    ok(gols > 3, 'poucos gols: ' + gols); igual(certos, gols, 'gol com o nome de quem não fez');
    const c = cfg(7), id = (c.casa.titulares || M.escalar(c.casa.time, c.casa.formacao))[9], J = new A(c, { minutos: 2, modo: 'pes', humanos: { CASA: true }, trava: { L: 'CASA', id } }); for (let i = 0; i < 600; i++) J.atualizar(1 / 60, {}); const ent = J.pedirTroca(id); ok(ent, 'ninguém entrou'); ok(!J.P.has(id), 'continuou em campo'); J.adiantar(999); igual(J.fase, 'fim', 'o jogo não terminou'); const p = J.partida(); ok(p.pediuSair && p.pediuSair[id] >= 0, 'o pedido não ficou na partida'); ok(p.notas && p.notas[id] > 0, 'perdeu a nota'); sai = 1;
    { const J = new A(cfg(1), { modo: 'pes', humanos: { CASA: true } }), L = J.pd && J.pd.time === 'CASA' ? 'FORA' : 'CASA', d = J.pesC(J.pesC({ x: 0, y: 0, troca: true }, L), L); ok(!d.chute && d.lanca, 'L1 no controle virou carrinho'); }
    return `${gols} gols com o nome certo; pedido de substituição ${sai ? 'ok' : 'falhou'}`;
  }],
  ['T6', 'Loja, patrocínio, propaganda, entrevista, capitão, estilo do técnico e várzea', () => {
    const K = Carreira; if (!K.LOJA) return 'Sem o módulo craque'; const v = K.clubesParaComecar(), C = K.novaJogador({ nome: 'Lia', pos: 'MEI', estilo: 'maestro', pe: 'D', num: 8, pele: 2, cabelo: 1, selecao: 'sel_bra', clube: v[0].id, idade: 22, seed: 9, curta: true });
    K.varzeaNova(C, 'eu'); for (let i = 0; i < 3; i++) K.varzeaFim(C, M.simular(K.varzeaCfg(C), [])); ok(C.varzea.fim && C.varzea.notas.length === 3, 'várzea incompleta'); ok(K.moralEu(C) >= 12, 'moral da várzea'); igual(K.varzeaCfg.length, 1, 'assinatura');
    C.eu.din = 1e6; ok(!K.comprarLoja(C, 'ch_rosa'), 'não comprou'); ok(!K.comprarLoja(C, 'co_danca'), 'não comprou a comemoração'); ok(!K.comprarLoja(C, 'te_gelo'), 'não comprou o gelo'); ok(typeof K.comprarLoja(C, 'ch_rosa') === 'string', 'comprou duas vezes');
    C.eu.patro = { marca: 'Teste', v: 10, fim: C.temporada + 1 }; C.eu.fama = 60; C.eu.conf = 90; C.eu.torcida = 80; C.eu.jogosClube = 20; let dicas = 0, ent = 0, pres = 0, chut = 0, prop = 0, tat = 0;
    while (!C.fim) { const j = K.jogosDaData(C).find(x => K.euNoJogo(C, x)); if (j) { if (K.ehCapitao(C)) { K.dicaCapitao(C, j, 'pressionar'); dicas++; } const c = K.config(C, j); for (const l of [c.casa, c.fora]) { const x = l.time.jogadores.find(p => p.id === K.eu(C).id); if (x && x.chut === K.LOJA.ch_rosa.cor) chut++; if (l.ia && l.tatica) tat++; } }
      if (C.eu.evento) K.responderEvento(C, 0); if (K.fazerPropaganda(C, 'redes').ok) prop++; K.avancar(C); if (K.entrevistaEu(C)) { K.responderEntrevistaEu(C, ent % 3); ent++; } if (C.eu.novoPresente) { pres++; delete C.eu.novoPresente; } }
    ok(dicas > 3, 'o capitão não deu dicas'); ok(ent > 3, 'sem entrevistas'); ok(chut > 3, 'a chuteira não apareceu'); ok(prop > 3, 'sem propagandas'); ok(tat > 3, 'técnicos sem estilo'); ok(K.seguidoresEu(C) > 1000, 'sem seguidores');
    const L = K.expandir(JSON.parse(JSON.stringify(K.compactar(C)))); ok(K.validar(L), 'save ruim'); ok(L.eu.loja.ch_rosa && L.eu.usa.chuteira === 'ch_rosa', 'a loja sumiu no save'); igual(L.eu.presentes.length, C.eu.presentes.length, 'presentes perdidos');
    const T = K.nova({ seed: 3, curta: true, humanos: [{ nome: 'Prof', clube: D.TIMES[0].id }] }); T.humanos[0].rep = K.MORAL_INICIAL; K.varzeaNova(T, 'tec'); for (let i = 0; i < 3; i++) K.varzeaFim(T, M.simular(K.varzeaCfg(T), [])); ok(T.varzea.fim && T.humanos[0].rep >= K.MORAL_INICIAL, 'várzea do técnico'); ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(T))))), 'save do técnico');
    return `${dicas} dicas do capitão, ${ent} entrevistas, ${pres} presentes, ${prop} propagandas`;
  }],
  ['T7', 'Falta no estilo FIFA: mira, força, curva e barreira', () => {
    const A = raiz.WFM.Arcade; if (!A || !A.prototype.cobrarFalta) return 'Sem o arcade'; const ts = D.criarTimes().filter(t => t.div === 0); let n = 0, gol = 0, muro = 0, curvou = 0;
    for (let s = 0; s < 24; s++) { const c = { seed: s, casa: { time: ts[s % 10], formacao: '4-3-3', titulares: null }, fora: { time: ts[(s + 3) % 10], formacao: '4-3-3', titulares: null }, regras: {}, arbitro: { rigor: .5 } }, J = new A(c, { minutos: 2, modo: 'pes', humanos: { CASA: true } });
      J.aoEvento = e => { if (e.tipo === 'FINALIZACAO' && e.time === 'CASA') { n++; if (e.resultado === 'BLOQUEADO') muro++; } if (e.tipo === 'GOL' && e.time === 'CASA') gol++; }; J.parar('FALTA', 'CASA', 80, 34 + (s % 3 - 1) * 8);
      let t = 0; const alvoY = (s % 2 ? 1 : -1) * .85, carga = [.55, .7, .85, 1.05][s % 4], curva = (s % 5 - 2) * .4; while (t < 10) { t += 1 / 60; const P = J.pd || {}, k = { pes: true, x: 0, y: 0 }; if (J.fase === 'parada') { if (!P.carga) { k.x = P.mira.y < alvoY - .05 ? 1 : P.mira.y > alvoY + .05 ? -1 : 0; k.y = P.mira.z > 2 ? 1 : P.mira.z < 1.8 ? -1 : 0; if (P.t > 2.2 && k.x === 0) k.chute = true; } else if (P.carga < carga) { k.chute = true; k.x = curva; } } J.atualizar(1 / 60, { CASA: k }); if (J.chute && J.chute.cy) curvou = Math.max(curvou, Math.abs(J.chute.cy)); if (J.fase === 'jogo' && !J.chute && t > 3) break; } }
    ok(n >= 18, 'poucas cobranças: ' + n); ok(gol >= 1, 'nenhum gol de falta'); ok(muro < n * .5, 'a barreira pega quase tudo'); ok(curvou > 0, 'a bola não fez curva');
    return `${n} cobranças: ${gol} gols, ${muro} na barreira`;
  }],
  ['T8', 'Leilão de jogadores: lances, vitória, venda do meu jogador e save', () => {
    const K = Carreira; if (!K.leiloes) return 'Sem o módulo do leilão'; const C = K.nova({ nome: 'x', seed: 4, humanos: [{ nome: 'T', clube: D.TIMES.find(t => t.nome === 'Fortaleza').id }] }), h = C.humanos[0]; h.rep = 100; const t = K.time(C, h.clube); t.caixa = 2e5;
    for (let i = 0; i < 3; i++) K.avancar(C); const L = K.leiloes(C); ok(L.length > 0, 'nenhum leilão na janela'); let st = K.abrirLeilao(C, h, L[0].id); ok(!st.erro, st.erro || ''); const caixa0 = t.caixa;
    for (let i = 0; i < 14 && !st.fim; i++) K.lanceLeilao(C, h, st, 0); ok(st.fim, 'o leilão não terminou'); if (st.ganhei) { ok(t.jogadores.some(j => j.id === L[0].jogador), 'o jogador não chegou'); ok(t.caixa < caixa0, 'não pagou'); }
    const j = t.jogadores.slice().sort((a, b) => K.valor(b) - K.valor(a))[3], r = K.leiloarMeu(C, h, j.id); ok(r && !t.jogadores.some(x => x.id === j.id), 'meu jogador não foi vendido no leilão');
    ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(C))))), 'save ruim depois do leilão'); return `${L.length} leilões, ${st.ganhei ? 'ganhei' : 'perdi'} o primeiro`;
  }],
  ['T9', 'Futsal: regras, faltas acumuladas, expulsão e campeonato', () => {
    const F = raiz.WFM.Futsal, FL = raiz.WFM.FutsalLiga; if (!F || !FL) return 'Sem o futsal'; const S = FL.nova('lnf', 0, 5), cfg = FL.cfg(S, FL.proximo(S)), J = new F(cfg, { minutos: 2 }), Q = F.QUADRA;
    const ataca = J.T.CASA.campo.find(a => a.s === 'PIV'), marca = J.T.FORA.campo.find(a => a.s === 'FIX'); J.fase = 'jogo'; J.T.FORA.faltas = 5; ataca.x = 5; ataca.y = 2; J.falta(marca, ataca); igual(J.pd.tipo, 'TIRO10', 'a 6ª falta não deu tiro livre'); igual(J.bola.x, Q.CX - 10, 'tiro livre fora da marca de 10 m');
    J.fase = 'jogo'; ataca.x = 17; ataca.y = 0; J.falta(marca, ataca); igual(J.pd.tipo, 'PENALTI', 'falta na área não deu pênalti'); igual(J.bola.x, Q.CX - 6, 'pênalti fora da marca de 6 m');
    const ala = J.T.FORA.campo.find(a => a.s === 'ALA1'); J.expulsar(ala); igual(J.emCampo('FORA').length, 4, 'expulso continuou em quadra'); J.marcar('CASA'); igual(J.emCampo('FORA').length, 5, 'o time não voltou a ter cinco depois de sofrer gol');
    let g = 0; for (let s = 1; s <= 6; s++) { const c = FL.cfg(S, { casa: s % 8, fora: (s + 2) % 8, mata: true }, null, s), r = F.simular(c, { minutos: 2 }); ok(r.eventos.some(e => e.tipo === 'FIM'), 'jogo sem fim'); ok(r.vencedor, 'mata-mata sem vencedor'); g += r.placar.CASA + r.placar.FORA; }
    ok(g / 6 > 2 && g / 6 < 12, 'média de gols estranha: ' + g / 6); while (!S.fim) { const jg = FL.proximo(S); if (!jg || S.fora) { FL.simularResto(S); break; } FL.registrar(S, F.simular(FL.cfg(S, jg), { minutos: 2 })); } ok(S.fim && S.campeao !== undefined, 'a liga não terminou');
    const Cp = FL.novaCopa('mundial', null, 9); ok(Cp.times.length === 8, 'copa sem 8 seleções'); return `${(g / 6).toFixed(1)} gols por jogo; campeão: ${S.times[S.campeao][0]}`;
  }],
  ['T10', 'Mundo aberto: cidades dos 12 países sem lugares presos em prédios', () => {
    const MA = raiz.WFM.MundoAberto; if (!MA || !MA.gerar) return 'Sem o mundo aberto'; let n = 0;
    for (const p in MA.PAISES) { const C = MA.gerar(p, 7), C2 = MA.gerar(p, 7); igual(C.predios.length, C2.predios.length, 'a cidade muda com a mesma semente'); ok(C.predios.length > 40, 'cidade vazia: ' + p); ok(!MA.bate(C, C.spawn.x, C.spawn.z, .8), 'começa dentro de um prédio: ' + p);
      for (const l of C.lugares) ok(!MA.bate(C, l.bx, l.bz, .8), `${l.nome} inacessível em ${p}`); for (const v of C.vagas) ok(!MA.bate(C, v[0], v[1], 2.2), 'vaga da garagem bloqueada: ' + p); igual(C.lugares.length, 23, 'faltam lugares em ' + p);
      igual(C.lugares.filter(l => l.tipo === 'shop').length, 10, 'faltam lojas em ' + p); ok(C.lugares.every(l => l.tipo && l.nome), 'lugar sem tipo em ' + p); ok(C.barracos.length > 150 && C.campinho, 'comunidade vazia em ' + p);
      const R = C.rodovia; ok(C.FIM * 2 > 780 && R.len > 2000, 'cidade ou via expressa pequena demais'); let salto = 0; for (let s = 0; s <= R.len; s += 5) { const q = MA.noRodo(R, s), q2 = MA.noRodo(R, Math.min(R.len, s + 5)); salto = Math.max(salto, Math.hypot(q2[0] - q[0], q2[1] - q[1])); for (const l of [-3.4, 0, 3.4]) ok(!MA.bate(C, q[0] - Math.sin(q[2]) * l, q[1] + Math.cos(q[2]) * l, 1.6), `via expressa bloqueada em ${p}, metro ${s}`); ok(MA.alturaMorro(C, q[0], q[1]) < .05, 'via expressa entrando no morro em ' + p); } ok(salto < 9, 'via expressa com buraco'); n++; }
    for (const t in MA.LOJAS) ok(MA.itensLoja(t).length >= 3, 'loja sem produtos: ' + t); ok(MA.itensLoja('loja').length >= 6 && MA.itensLoja('motos').length >= 4, 'poucos carros e motos');
    let roubos = 0, roubos3 = 0; const rr = raiz.WFM.Motor.criarRng(5); for (let d = 0; d < 2000; d++) { if (MA.rouboCT(rr, 0)) roubos++; if (MA.rouboCT(rr, 3)) roubos3++; } ok(roubos > roubos3 * 4 && roubos > 100, `a segurança não diminui os roubos (${roubos} x ${roubos3})`);
    const C = MA.gerar('br', 7), b = C.predios[0], e = MA.bate(C, b.x, b.z, 1); ok(e && Math.abs(e.x) + Math.abs(e.z) > 0, 'atravessou o prédio'); ok(MA.alturaMorro(C, C.morro.x, C.morro.z) > 30, 'sem morro no Rio');
    return `${n} países`;
  }],
  ['T11', 'Goleiro com a bola nas mãos, auxiliar no jogo, futsal e várzea que escolhe o clube', () => {
    const A = raiz.WFM.Arcade, AX = raiz.WFM.AuxJogo; if (!A || !AX) return 'Sem o jogo no controle';
    const J = new A(cfg(11), { minutos: 2 }); let roubo = 0, perto = 0; J.aoEvento = e => { if (e.tipo === 'DESARME') { const a = J.P.get(e.alvo); if (a && a === J.maos) roubo++; } };
    for (let i = 0; i < 9000 && J.fase !== 'fim'; i++) { if (J.fase === 'intervalo') J.segundoTempo(); J.atualizar(.05, {}); if (J.maos) for (const b of J.T[J.maos.lado === 'CASA' ? 'FORA' : 'CASA'].campo) if (b.slot[0] !== 'GOL' && Math.hypot(b.x - J.maos.x, b.y - J.maos.y) < 4) perto++; }
    igual(roubo, 0, 'tiraram a bola da mão do goleiro'); ok(perto < 30, 'rivais colados no goleiro com a bola: ' + perto);
    const p = AX.plano({ campo: [{ id: 'a', nome: 'Ze A', pos: 'MEI', cond: 40, am: false, geral: 70 }, { id: 'b', nome: 'Ze B', pos: 'ZAG', cond: 90, am: false, geral: 70 }], banco: [{ id: 'c', nome: 'Ze C', pos: 'MEI', geral: 68 }], gols: 0, sofri: 1, min: 70, subsLivres: 3, mentalidade: 0 });
    ok(p.subs.length === 1 && p.subs[0].sai === 'a' && p.subs[0].entra === 'c', 'o auxiliar não trocou o cansado'); igual(p.mentalidade, 1, 'perdendo e o auxiliar não foi para cima');
    const J2 = new A(cfg(12), { minutos: 2 }), a1 = J2.T.CASA.campo[2], a2 = J2.T.CASA.campo[9], s1 = a1.slot; ok(J2.trocarPos('CASA', a1.id, a2.id) && a2.slot === s1, 'não trocou as posições');
    const F = raiz.WFM.Futsal, FL = raiz.WFM.FutsalLiga; let atras = 0, rf = 0; if (F && FL) { const S = FL.nova('lnf', 0, 3); for (let k = 0; k < 2; k++) { const Jf = new F(FL.cfg(S, { casa: k, fora: k + 3 }, null, k + 1), { minutos: 2 }); Jf.aoEvento = e => { if (e.tipo === 'DESARME') { const a = Jf.P.find(x => x.id === e.alvo); if (a && a.s === 'GOL') rf++; } }; for (let i = 0; i < 6000 && Jf.fase !== 'fim'; i++) { if (Jf.fase === 'intervalo') Jf.segundoTempo(); Jf.atualizar(.05, {}); for (const a of Jf.P) if (a.s === 'GOL' && !a.fora && Math.abs(a.x) > F.QUADRA.CX - .3) atras++; } } }
    igual(atras, 0, 'goleiro do futsal entrou no gol'); igual(rf, 0, 'roubaram a bola do goleiro do futsal');
    const K = Carreira, ab = K.clubesParaComecar(), prov = ab.filter(t => (raiz.WFM.Dados.LIGAS[t.div] || {}).pais === 'Brasil').sort((a, b) => b.div - a.div || a.nv - b.nv)[0], C = K.novaJogador({ nome: 'Zé Várzea', pos: 'ATA', estilo: 'driblador', pe: 'D', num: 9, pele: 1, cabelo: 1, selecao: 'sel_bra', clube: prov.id, idade: 18, seed: 21, curta: true });
    K.varzeaNova(C, 'eu'); C.varzea.livre = 1; for (let i = 0; i < 3; i++) K.varzeaFim(C, M.simular(K.varzeaCfg(C), [])); const of = K.ofertasVarzea(C); ok(of.length >= 2, 'nenhum clube quis o jogador'); const t = K.escolherVarzea(C, of.length - 1); ok(t && K.meuClube(C).id === of[of.length - 1].clube && K.meuClube(C).jogadores.some(j => j.eu), 'não assinou com o clube escolhido');
    ok(K.validar(K.expandir(JSON.parse(JSON.stringify(K.compactar(C))))), 'save ruim depois da várzea'); return `goleiro intocável; ${of.length} clubes ligaram depois da várzea`;
  }],
  ['CT1', 'Pressão no controle segue o passe do rival; colegas pedem a bola (no máximo dois) e o passe sai do jeito pedido', () => {
    const A = raiz.WFM.Arcade; if (!A) return 'Sem o modo no controle'; let J = new A(cfg(21), { minutos: 2, modo: 'dls', humanos: { CASA: true } }); for (let i = 0; i < 30; i++) J.atualizar(1 / 60, { CASA: { x: 0, y: 0 } });
    const [r1, r2] = J.T.FORA.campo.filter(x => x.slot[0] !== 'GOL'), eu = J.T.CASA.campo.find(x => x.slot[0] === 'MEI') || J.T.CASA.campo[6]; J.fase = 'jogo'; J.com = null; J.chute = null; Object.assign(r1, { x: 59, y: 29.5, sem: .8 }); Object.assign(r2, { x: 75, y: 40 }); Object.assign(eu, { x: 66, y: 20, vx: 0, vy: 0, queda: 0, cd: 0 }); J.ctl.CASA = eu; J.seg.CASA.tt = J.relogio;
    Object.assign(J.bola, { x: 60, y: 30, z: 0, vx: 15 * .83, vy: 10 * .83, vz: 0 }); J.passe = { de: r1, para: r2, alto: false, x: 60, y: 30 }; let v = 0; for (let i = 0; i < 18 && J.passe; i++) { J.atualizar(1 / 60, { CASA: { x: 0, y: 0, passe: true, pes: true } }); v = Math.max(v, J.ctl.CASA.vel); } ok(v > 7, 'parou com o rival tocando: ' + v.toFixed(1));
    J = new A(cfg(22), { minutos: 2, modo: 'dls', humanos: { CASA: true } }); let n = 0, viu = 0; const tipos = new Set(); while (J.fase !== 'fim' && n++ < 9000) { J.atualizar(1 / 60, { CASA: { x: Math.sin(n / 80), y: Math.cos(n / 110) * .5, passe: n % 170 < 2 } }); if (J.fase === 'intervalo') J.segundoTempo(); const p = [...J.P.values()].filter(a => a.pede); ok(p.length <= 2, 'mais de dois pedindo'); ok(p.every(a => a.lado === 'CASA' && a !== J.com), 'pedido de quem não podia'); if (p.length) { viu++; p.forEach(a => tipos.add(a.pede)); } }
    ok(viu > 30, 'ninguém pediu a bola'); const com = J.T.CASA.campo.find(x => x.slot[0] === 'MEI'), b = J.T.CASA.campo.find(x => x.slot[0] === 'ATA'); J.fase = 'jogo'; J.com = com; J.ctl.CASA = com; Object.assign(com, { x: 50, y: 34 }); for (const x of J.T.FORA.campo) if (x.slot[0] !== 'GOL') Object.assign(x, { x: 80 + (x.y % 5), y: x.y }); for (const x of J.T.CASA.campo) if (x !== com && x !== b) Object.assign(x, { x: 25, pede: null, corrida: 0 }); /* só ele no caminho */ Object.assign(b, { x: 72, y: 34, pede: 'frente', corrida: 0 }); J.passeFacil(com, 0); ok(J.passe && J.passe.para === b && b.corrida >= 2.2, 'pediu na frente e não veio enfiada');
    J.com = com; J.passe = null; b.pede = 'lanca'; J.passeFacil(com, 0); ok(J.passe && J.passe.alto, 'pediu lançamento e veio rasteiro'); return `${viu} quadros com pedidos (${[...tipos].join(', ')})`;
  }],
  ['CT2', 'Impulsos na partida: valem pelo tempo, só para quem usou e chegam pela sala de amigos', () => {
    const A = raiz.WFM.Arcade, N = raiz.WFM.ArcadeRede; if (!A || !N) return 'Sem o modo no controle'; const c = cfg(23), op = { minutos: 2, modo: 'dls', humanos: { CASA: true, FORA: true } }, J = new A(c, op), a = J.T.CASA.campo[5], r = J.T.FORA.campo[5], it = { n: 77, nome: 'Bota', icone: '⚡', dur: 8, mods: { vel: 1.15, chute: 9 } };
    J.atualizar(1 / 60, { CASA: { x: 0, y: 0, imp: it } }); J.atualizar(1 / 60, { CASA: { x: 0, y: 0, imp: it } }); igual(J.ativos('CASA').length, 1, 'impulso dobrado'); ok(Math.abs(J.imp(a, 'vel') - 1.15) < 1e-9 && J.imp(a, 'chute') === 1.3 && J.imp(r, 'vel') === 1, 'efeito errado');
    const e = new N.Entradas(); e.chegou('FORA', JSON.parse(JSON.stringify(N.comando({ x: 0, y: 0, imp: { n: 5, nome: 'Muralha', icone: '🧱', dur: 30, mods: { defesa: 1.2 } } })))); J.atualizar(1 / 60, { FORA: e.ler('FORA') }); ok(Math.abs(J.imp(r, 'defesa') - 1.2) < .01 && J.imp(a, 'defesa') === 1, 'impulso do amigo não chegou');
    const L = N.remoto(c, { ...op, eu: 'FORA', pedir() {} }); L.receber(JSON.parse(JSON.stringify(N.foto(J, 0)))); L.atualizar(1 / 60); ok(L.ativos('CASA').length === 1 && L.ativos('FORA')[0].icone === '🧱', 'o outro aparelho não viu o impulso');
    for (let i = 0; i < 9 * 60; i++) { J.atualizar(1 / 60, {}); if (J.fase === 'intervalo') J.segundoTempo(); } ok(J.imp(a, 'vel') === 1 && J.ativos('FORA').length === 1, 'não acabou no tempo'); return 'Efeito no time certo, some no fim e aparece no aparelho do amigo';
  }],
  ['E2','Funciona com o módulo 3D desligado', () => {
    const g = raiz.WFM.Leitor3D, t = raiz.THREE; raiz.WFM.Leitor3D = undefined; try { raiz.THREE = undefined; const r = new Reprodutor(cfg(2026)); assistir(r, .2); r.resumo(); Disputa.daPartida(procurar(x => x.precisaPenaltis, { desempate: true, penaltis: true })).simularAteFim(); } finally { raiz.WFM.Leitor3D = g; raiz.THREE = t; }
    return 'Motor, reprodução, melhores momentos e pênaltis não dependem do 3D';
  }],
  ['E3', 'Cinco partidas seguidas com narração', () => {
    let f = 0; for (let s = 0; s < 5; s++) { const r = new Reprodutor(cfg(s)), n = new Narrador(r.cfg); r.aoEvento = e => { const x = n.frase(e); if (x) { f++; ok(!/undefined|null|\{/.test(x), 'frase quebrada: ' + x); } }; assistir(r, .1); n.alertas(r.partida, 'CASA', 4000); ok(f, 'sem narração'); }
    return `${f} frases geradas sem erro`;
  }],
  ['E4', 'Narração com voz: cada lance vira falas gravadas e nomes', () => {
    let V = raiz.WFM.VOZES; if (!V && typeof require === 'function') try { require('../lib/vozes-narrador.js'); V = raiz.WFM.VOZES; } catch (e) { /* sem o arquivo: confere só os planos */ }
    let n = 0, nomes = 0, gols = 0; for (let s = 0; s < 3; s++) { const r = new Reprodutor(cfg(s + 10)), nar = new Narrador(r.cfg); r.aoEvento = e => { const x = nar.frase(e); if (!x) return; const f = nar.fala(e, x); if (!f) return; n++; ok(f.p >= 1 && f.p <= 5 && f.partes.length, 'plano vazio');
      for (const p of f.partes) { if (typeof p === 'string') ok(!V || V.f[p], 'fala sem gravação: ' + p); else if (p.nome) { nomes++; ok(typeof p.nome === 'string' && !/undefined/.test(p.nome), 'nome quebrado'); } else ok(p.time, 'parte estranha'); }
      if (e.tipo === 'GOL') { gols++; ok(f.p === 5 && /^gol/.test(f.partes[0]) && f.partes.some(p => p.nome), 'gol sem grito ou sem nome'); } }; assistir(r, .1); }
    ok(n && nomes, 'sem falas'); return `${n} falas (${gols} gols, ${nomes} nomes)${V ? ', todas com gravação' : ''}`;
  }]
];
function rodar(aoFim) { return LISTA.map(([id, nome, fn]) => { const t = Date.now(); let r; try { r = { id, nome, ok: true, msg: fn() }; } catch (e) { r = { id, nome, ok: false, msg: e.message }; } r.ms = Date.now() - t; if (aoFim) aoFim(r); return r; }); }
raiz.WFM.Testes = { LISTA, rodar };
if (typeof module !== 'undefined' && module.exports) module.exports = { LISTA, rodar };
})(typeof window !== 'undefined' ? window : globalThis);
