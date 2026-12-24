/* BASTIDORES: espiões que observam os adversários, especulações de mercado que esquentam ou esfriam, garotos raros na base
   e o começo de cada Data FIFA (quem do clube foi chamado e quais são os jogos). Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM; if (!K) return;
const antes = {}; for (const k of ['vidaDaData', 'config', 'safra', 'querVir', 'limparVida']) antes[k] = K[k];
const mexe = (j, v) => { j.moral = M.clamp(Math.round((j.moral === undefined ? 70 : j.moral) + v), 20, 100); }, agora = C => C.temporada * 1000 + C.data;

/* ---------- espiões ---------- */
const ESPIOES = { // tipo: [ícone, nome, o que faz, custo (nível de olheiro), risco de ser pego, quanto descobre]
  torcida: ['🎟️', 'Na arquibancada', 'Assiste ao jogo deles e anota a formação, o craque e o ponto fraco.', 1, .03, 1],
  treino: ['🌳', 'Atrás do muro do treino', 'Vê o treino fechado: escalação provável, desfalques e cansaço.', 2.4, .12, 2],
  infiltrado: ['🕶️', 'Infiltrado no clube', 'Descobre tudo, até as jogadas ensaiadas. Seu time entra mais preparado.', 4, .24, 3]
};
Object.assign(K, {
  ESPIOES,
  precoEspiao(C, h, tipo, ja) { return Math.max(1, Math.round(this.custoOlheiro(this.time(C, h.clube), ESPIOES[tipo][3]) * .22 * (ja ? 1.6 : 1))); },
  proximosRivais(C, h, n) { // os próximos adversários diferentes: [{ t, jogo, d }]
    const v = []; for (let d = C.data; d < C.calendario.length && v.length < (n || 5); d++) for (const j of this.jogosDaData(C, d)) if (!j.res && (j.casa === h.clube || j.fora === h.clube)) { const t = this.time(C, j.casa === h.clube ? j.fora : j.casa); if (t && !v.some(x => x.t === t)) v.push({ t, jogo: j, d }); } return v;
  },
  dossie(C, h, id) { return (h.dossies || []).find(x => x.alvo === id && agora(C) - x.quando <= 8 && x.de === h.clube) || null; }, // depois de oito datas o time deles já mudou
  mandarEspiao(C, h, alvo, tipo, ja) { // devolve { ok, msg }; ja: precisa do relatório hoje, custa mais
    const t = this.time(C, h.clube), r = this.time(C, alvo), e = ESPIOES[tipo]; if (!t || !r || !e || r === t) return { ok: false, msg: 'Escolha um adversário.' }; if (C.fim) return { ok: false, msg: 'A temporada acabou. Espere a próxima.' }; h.espias = h.espias || [];
    if (h.espias.length >= 2) return { ok: false, msg: 'Seus dois espiões já estão em missão.' }; if (h.espias.some(x => x.alvo === alvo)) return { ok: false, msg: `Já tem um espião de olho no ${r.nome}.` }; const c = this.precoEspiao(C, h, tipo, ja); if (t.caixa < c) return { ok: false, msg: 'O caixa não cobre esta missão.' };
    this.lancar(t, 'Espiões', -c); const x = { id: C.prox++, alvo, tipo, falta: 1, custo: c }; if (ja) { const d = this.fimDaMissao(C, h, x); return { ok: !!d, dossie: d, msg: d ? `Relatório sobre o ${r.nome} na mesa.` : `Pegaram o espião no ${r.nome}! Pagamos uma multa e não descobrimos nada.` }; } h.espias.push(x); return { ok: true, msg: `O espião foi para o ${r.nome}. O relatório chega na próxima data.` };
  },
  fimDaMissao(C, h, x) {
    const t = this.time(C, h.clube), r = this.time(C, x.alvo), e = ESPIOES[x.tipo], rng = this.rng(C, 'espiao', x.id); if (!t || !r) return null;
    if (rng.chance(e[4])) { const m = Math.max(1, Math.round(x.custo * 2)); this.lancar(t, 'Multa por espionagem', -m); if (this.confianca) this.confianca(h, -3); this.noticia(C, '🕵️', `Espião do ${t.nome} é pego no ${r.nome}. A liga aplica multa de ${this.dinheiro(m)} e o rival promete resposta em campo.`, 'clube', 'Escândalo'); return null; }
    const d = this.relatorioEspiao(C, h, r, e[5]); h.dossies = [d].concat((h.dossies || []).filter(y => y.alvo !== r.id)).slice(0, 6); this.noticia(C, '🕵️', `O espião voltou do ${r.nome} com o relatório para o ${t.nome}.`, 'clube', 'Só para você'); return d;
  },
  relatorioEspiao(C, h, r, nivel) { // só guarda números e ids: cabe no save
    const f = C.taticas[r.id].formacao, S = M.FORMACOES[f], ids = M.escalar(r, f), J = id => r.jogadores.find(j => j.id === id), onze = ids.map(J).filter(Boolean), F = M.forcaTime(r, f), ord = ['ataque', 'meio', 'defesa', 'goleiro'].sort((a, b) => F[b] - F[a]), campo = onze.filter(j => j.pos !== 'GOL');
    const craque = campo.slice().sort((a, b) => M.geral(b) - M.geral(a) || (a.id < b.id ? -1 : 1))[0], fraco = campo.slice().sort((a, b) => M.geral(a) - M.geral(b) || (a.id < b.id ? -1 : 1))[0], bate = k => campo.slice().sort((a, b) => k(b.attr) - k(a.attr))[0], d = { alvo: r.id, de: h.clube, quando: agora(C), nivel, f, forte: ord[0], fraco: ord[3], forca: F, craque: craque && craque.id, alvoFraco: fraco && fraco.id };
    if (nivel >= 2) { d.onze = ids.slice(); d.fora = r.jogadores.filter(j => !M.disponivel(j)).sort((a, b) => M.geral(b) - M.geral(a)).slice(0, 4).map(j => j.id); d.cansados = onze.filter(j => j.cond < 78).slice(0, 4).map(j => j.id); }
    if (nivel >= 3) { const lados = S.map((s, i) => ({ s, j: J(ids[i]) })).filter(x => x.j && x.s[0] !== 'GOL' && x.s[0] !== 'ZAG'), n = l => lados.filter(x => this.ladoDoLugar(x.s) === l).reduce((v, x) => v + x.j.attr.vel + x.j.attr.dri, 0), e = n('esq'), k = n('dir'); d.lado = Math.abs(e - k) < 14 ? 'centro' : e > k ? 'esq' : 'dir'; d.penalti = (bate(a => a.fin + a.fri) || {}).id; d.escanteio = (bate(a => a.cru) || {}).id; d.alto = (bate(a => a.cab) || {}).id; }
    return d;
  },
  /* ---------- especulações ---------- */
  especulacoes(C, h) { // tudo que corre nos bastidores, com a chance de acontecer: [{ id, tipo: sai | vem | outro, j, de, para, q }]
    const v = (C.espec || []).filter(x => x.h === h.nome).map(x => ({ ...x })); for (const b of C.boatos || []) v.push({ id: 'b' + b.j, tipo: 'outro', j: b.j, de: b.de, para: b.para, q: Math.round(M.clamp(28 + M.hash(C.seed, b.j, b.para) % 45 + (3 - (b.quando - C.data)) * 6, 10, 90)) });
    return v.map(x => ({ ...x, jog: this.jogador(C, x.j), a: x.de ? this.time(C, x.de) : null, b: this.time(C, x.para) })).filter(x => x.jog && x.b);
  },
  responderBoato(C, h, id, modo) { // meu jogador virou assunto: negar, calar ou valorizar
    const x = (C.espec || []).find(y => y.id === id && y.h === h.nome && y.tipo === 'sai'), j = x && this.jogador(C, x.j); if (!j) return 'Este assunto já esfriou.'; if (x.resp) return 'Você já falou sobre isso.'; x.resp = modo;
    if (modo === 'negar') { x.q = Math.max(3, x.q - 30); mexe(j, 5); return `Você disse que ${j.nome} fica. Ele gostou, e o boato perdeu força.`; }
    if (modo === 'valorizar') { x.q = Math.min(95, x.q + 18); x.k = 1.2; mexe(j, -6); return `Você disse que todo jogador tem preço. Se a oferta vier, vem maior. ${j.nome} ficou pensativo.`; }
    return `Você preferiu não comentar. O assunto segue nos jornais.`;
  },
  especularData(C) {
    const vai = []; for (const x of C.espec || []) { // os que já existem andam ou acabam
      const rng = this.rng(C, 'espec', x.id, C.data), j = this.jogador(C, x.j), h = C.humanos.find(y => y.nome === x.h), t = h && h.clube && this.time(C, h.clube), dono = j && this.clubeDe(C, x.j), b = this.time(C, x.para); if (!j || !t || !b || x.tipo === 'sai' && dono !== t || x.tipo === 'vem' && (dono === t || (dono ? dono.id : null) !== x.de)) continue;
      x.q = M.clamp(Math.round(x.q + rng.entre(-9, 10)), 3, 95); if (--x.falta > 0) { vai.push(x); continue; }
      if (x.tipo === 'sai') { if (this.janela(C) && !this.humano(C, b.id) && !C.propostas.some(p => p.jogador === j.id) && !j.fiel && rng.chance(x.q / 100)) { const v = Math.max(1, Math.round(this.valor(j) * rng.entre(1.08, 1.5) * (x.k || 1))); C.propostas.push({ id: C.prox++, jogador: j.id, de: t.id, para: b.id, valor: v, vence: C.data + 4 }); this.noticia(C, '📨', `O boato era verdade: o ${b.nome} oferece ${this.dinheiro(v)} por ${j.nome}.`, 'mercado', 'Proposta na mesa'); } else this.noticia(C, '🗞️', `${j.nome} fica no ${t.nome}: o interesse do ${b.nome} esfriou.`, 'mercado', 'Especulação'); }
      else this.noticia(C, '🗞️', `${j.nome} não esperou o ${t.nome} e deixou de falar em transferência.`, 'mercado', 'Especulação');
    }
    C.espec = vai;
    for (const h of C.humanos) { if (!h.clube) continue; const t = this.time(C, h.clube), rng = this.rng(C, 'espec-nova', h.nome, C.data), meus = vai.filter(x => x.h === h.nome); if (meus.length >= 4) continue; const nv = this.nivel(t), livre = j => !vai.some(x => x.j === j.id);
      if (rng.chance(this.janela(C) ? .5 : .24)) { const js = t.jogadores.filter(j => livre(j) && M.geral(j) >= nv - 1 && !C.propostas.some(p => p.jogador === j.id)), j = js.length && rng.item(js), bs = j ? C.times.filter(b => b !== t && !this.semLiga(b) && !this.humano(C, b.id) && this.nivel(b) >= nv - 3 && Math.abs(this.nivel(b) - M.geral(j)) < 10) : []; if (bs.length) { const b = rng.item(bs); vai.push({ id: C.prox++, h: h.nome, tipo: 'sai', j: j.id, de: t.id, para: b.id, q: 20 + rng.int(50), falta: 2 + rng.int(3) }); this.noticia(C, '👂', rng.item([`Especulação: o ${b.nome} estaria de olho em ${j.nome}, do ${t.nome}.`, `Rádio local: dirigentes do ${b.nome} viram ${j.nome} jogar e gostaram.`, `${j.nome} no ${b.nome}? O empresário dele não confirma nem nega.`]), 'mercado', 'Especulação'); } }
      if (rng.chance(.26)) { const v = []; for (let i = 0; i < 40 && v.length < 6; i++) { const b = rng.item(C.times); if (b === t || this.humano(C, b.id) || !b.jogadores.length) continue; const j = rng.item(b.jogadores), g = M.geral(j); if (livre(j) && !j.fiel && g >= nv - 1 && g <= nv + 7 && j.idade <= 33) v.push({ j, b }); } const x = v.sort((a, b) => M.geral(b.j) - M.geral(a.j))[0]; if (x) { vai.push({ id: C.prox++, h: h.nome, tipo: 'vem', j: x.j.id, de: x.b.id, para: t.id, q: 25 + rng.int(45), falta: 3 + rng.int(3) }); this.noticia(C, '👂', rng.item([`Especulação: ${x.j.nome}, do ${x.b.nome}, sonha em jogar no ${t.nome}.`, `${x.j.nome} (${x.b.nome}) curtiu fotos do ${t.nome} e a torcida já pede a contratação.`, `Amigos de ${x.j.nome} dizem que ele aceitaria uma conversa com o ${t.nome}.`]), 'mercado', 'Especulação'); } }
    }
  },
  querVir(C, j, de, para) { return antes.querVir.call(this, C, j, de, para) || (C.espec || []).some(x => x.tipo === 'vem' && x.j === j.id && x.para === para.id); }, // quem anda falando no seu clube aceita conversar
  limparVida(C) { antes.limparVida.call(this, C); C.espec = []; C.humanos.forEach(h => { h.espias = []; h.dossies = []; }); },
  vidaDaData(C, c) {
    antes.vidaDaData.call(this, C, c); if (C.soCopa) return; if (!C.eu) this.especularData(C);
    C.humanos.forEach(h => { if (!h.clube || !(h.espias || []).length) return; h.espias = h.espias.filter(x => { if (--x.falta > 0) return true; this.fimDaMissao(C, h, x); return false; }); });
  },
  config(C, jogo, op) { // quem leu o relatório completo entra em campo mais preparado
    const c = antes.config.call(this, C, jogo, op); for (const l of ['casa', 'fora']) { const h = this.humano(C, jogo[l]), d = h && h.clube === jogo[l] && this.dossie(C, h, jogo[l === 'casa' ? 'fora' : 'casa']); if (d && d.nivel >= 2) c[l].time.jogadores.forEach(j => { j.forma = (j.forma === undefined ? 50 : j.forma) + (d.nivel - 1) * 9; }); } return c;
  },
  /* ---------- garotos raros na base ---------- */
  safra(C, t, rng) {
    const tinha = new Set(t.base.map(j => j.id)); antes.safra.call(this, C, t, rng); const r = this.rng(C, 'raros', t.id, C.data), novos = t.base.filter(j => !tinha.has(j.id)), hum = this.humano(C, t.id); if (!novos.length) return;
    const nb = t.infra.base, bom = .3 + nb * .09, unico = .05 + nb * .035; // a base melhor revela mais
    const vira = (j, pot, sobe, selo) => { const g = M.geral(j); for (let k = 0; k < sobe; k++) for (const a of D.PRINCIPAIS[j.pos]) j.attr[a] = Math.min(88, j.attr[a] + 1); j.pot = Math.max(j.pot, Math.min(96, pot)); j.raro = selo; return M.geral(j) - g; };
    const fila = novos.filter(j => j.pos !== 'GOL' || r.chance(.3)).sort((a, b) => b.pot - a.pot); let x = fila[0]; if (!x) return;
    if (r.chance(unico)) { vira(x, 90 + r.int(6), 9 + r.int(6), 2); if (hum) this.noticia(C, '🌟', `Fenômeno na base do ${t.nome}: ${x.nome}, ${x.idade} anos, impressiona todo mundo. Os olheiros dizem que é talento que aparece uma vez a cada dez anos.`, 'clube', 'Joia rara'); x = fila[1]; }
    if (x && r.chance(bom)) { vira(x, 82 + r.int(7), 4 + r.int(5), 1); if (hum) this.noticia(C, '💎', `${x.nome}, ${x.idade} anos, é o destaque da nova turma da base do ${t.nome}.`, 'clube', 'Promessa'); }
  },
  /* ---------- começo da Data FIFA ---------- */
  comecoDataFifa(C, h) { // devolve o que a cena mostra, uma vez por parada, ou null
    if (C.soCopa || !C.selecoes || !h.clube && !h.selecao) return null; const c = C.calendario && C.calendario[C.data], a = C.data ? C.calendario[C.data - 1] : null; if (!c || !c.fifa || a && a.fifa || C.fim) return null; const chave = agora(C); if (h.vistaFifa === chave) return null;
    const t = h.clube && this.time(C, h.clube), meus = new Map((t ? t.jogadores : []).map(j => [j.id, j])), chamados = []; for (const s of C.selecoes) for (const j of s.jogadores) if (j.origem && meus.has(j.origem)) chamados.push({ j: meus.get(j.origem), sel: s }); chamados.sort((x, y) => M.geral(y.j) - M.geral(x.j));
    let fim = C.data; while (C.calendario[fim + 1] && C.calendario[fim + 1].fifa) fim++; const js = []; for (let d = C.data; d <= fim; d++) js.push(...this.jogosDaData(C, d).filter(j => this.ehSelecao(j.comp))); const f = id => this.nivel(this.time(C, id)), vale = j => f(j.casa) + f(j.fora) + (j.comp !== 'fifa' ? 12 : 0) + (h.selecao && (j.casa === h.selecao || j.fora === h.selecao) ? 90 : 0);
    return { chave, nome: this.nomeData(C), datas: fim - C.data + 1, chamados, jogos: js.sort((x, y) => vale(y) - vale(x)).slice(0, 5).map(j => ({ j, a: this.time(C, j.casa), b: this.time(C, j.fora), nome: this.nomeJogo(C, j) })), selecao: h.selecao ? this.time(C, h.selecao) : null };
  },
  viuDataFifa(C, h) { h.vistaFifa = agora(C); }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
