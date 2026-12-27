/* CENAS DE SUSPENSE (regras, sem tela): descobre quando a carreira chegou a um momento tenso e o que ele vai revelar.
   sorteio: o grupo ou o mata-mata que as copas já sortearam · fechamento: última cartada no último dia da janela
   lista: convocação da seleção (dentro ou fora) · envelope: prêmio do ano em que você ou o seu clube é finalista
   vespera: a noite antes de uma final · exame: lesão séria. O desenho fica em js/cenas-tela.js.
   K.cenaPendente(C, h) devolve { tipo, chave, ... } ou null; K.viuCena(C, h, cena) guarda que passou. h = null na carreira de jogador.
   Save: só h.cenas ou C.eu.cenas, opcional: { v: [chaves vistas], d: data da última, les: [machucados já examinados] }. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, { Motor: M, Carreira: K } = WF, KC = WF.COMPETICOES, lim = M.clamp;
const dono = (C, h) => C.eu || h, agora = C => C.temporada * 1000 + C.data, ler = d => d.cenas || {}, gravar = d => d.cenas = d.cenas || { v: [] };
const arred = v => { const p = v >= 10000 ? 500 : v >= 1000 ? 50 : v >= 100 ? 10 : 5; return Math.max(5, Math.round(v / p) * p); };
const PESO = { cm: 9, eur: 8, cam: 8, mdc: 7, can: 7, asi: 7, lib: 6, ouro: 6, sula: 5 };
const VESPERA = {
  calma: { ico: '😴', nome: 'Todo mundo na cama cedo', txt: 'Fôlego cheio para amanhã.', certo: 1 },
  video: { ico: '📼', nome: 'Rever os lances do rival', txt: 'O time entra mais afiado, mas dorme um pouco menos.', certo: 1 },
  fala: { ico: '🔥', nome: 'Falar com o coração', txt: 'Pode incendiar o grupo ou aumentar o peso da final.', certo: .72 }
};

Object.assign(K, {
  VESPERA_FINAL: VESPERA,
  // ---------- sorteio ----------
  sorteioPendente(C, h) {
    const d = dono(C, h); if (!d || C.fim || !C.comps) return null; const v = ler(d).v || [], meus = C.eu ? [d.clube, d.sel && d.sel.j && d.sel.id] : [d.clube, d.selecao], r = [];
    for (const comp of C.comps) {
      const R = KC[comp], T = C[comp]; if (!R || !T || !T.length || R.amistoso || R.eliminatoria || R.nacoes || comp === 'inter') continue; const i = T.length - 1, f = T[i], chave = `s${C.temporada}${comp}${i}`; if (v.includes(chave)) continue;
      const base = { tipo: 'sorteio', chave, comp, nome: this.nomeComp(comp), curto: this.curtoComp(comp), fase: f.nome };
      if (f.grupos) {
        if (f.grupos.length < 2 || comp === 'cm' && C.temporada === 1 || f.rodadas.some(x => x.some(j => j.res))) continue; const eu = meus.find(id => id && f.grupos.some(g => g.ids.includes(id))); if (!eu) continue; // na Copa de 2026 os grupos já são conhecidos
        const gi = f.grupos.findIndex(g => g.ids.includes(eu)), g = f.grupos[gi], nv = id => this.nivel(this.time(C, id)), dif = f.grupos.map((x, k) => ({ k, n: x.ids.filter(id => id !== eu).map(nv).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) })).sort((a, b) => b.n - a.n).findIndex(x => x.k === gi) / (f.grupos.length - 1);
        r.push({ ...base, modo: 'grupos', eu, grupo: g.nome, ordem: g.ids.slice(), clima: dif <= .2 ? 'morte' : dif >= .75 ? 'leve' : 'medio', p: (PESO[comp] || 4) + 1 });
      } else if (i > 0 && f.conf.length > 1 && f.conf.length <= 4 && comp !== 'cm' && !(R.tabelao && i <= 2) && !f.conf.some(c => c.jogos.some(j => j.res))) { // só fase que foi mesmo para o sorteio, das quartas em diante
        const eu = meus.find(id => id && f.conf.some(c => c.a === id || c.b === id)); if (!eu) continue; const meu = f.conf.find(c => c.a === eu || c.b === eu), outros = f.conf.filter(c => c !== meu), rival = meu.a === eu ? meu.b : meu.a;
        const fila = outros.slice(0, -1).map(c => [c.a, c.b]).concat([[eu, rival]], outros.slice(-1).map(c => [c.a, c.b])), n = this.nivel(this.time(C, rival)) - this.nivel(this.time(C, eu)); // o meu jogo sai com ainda três adversários possíveis
        r.push({ ...base, modo: 'mata', eu, rival, ordem: fila.flat(), clima: n >= 3 ? 'morte' : n <= -3 ? 'leve' : 'medio', classico: this.ehClassico ? this.ehClassico(C, this.time(C, eu), this.time(C, rival)) : this.time(C, eu).rival === rival || this.time(C, rival).rival === eu, p: PESO[comp] || 4 });
      }
    }
    return r.sort((a, b) => b.p - a.p)[0] || null;
  },

  // ---------- último dia da janela ----------
  cartadas(C, h) { // técnico: negociações ainda abertas hoje e quanto custa a última cartada
    const i = !C.eu && h && h.clube && this.infoJanela(C); if (!i || !i.ultimo) return []; const t = this.time(C, h.clube); if (t.jogadores.length >= WF.ECONOMIA.elencoMax) return [];
    return this.negsAtivas(C, h).filter(n => n.tipo === 'compra' && n.de).map(n => {
      const j = this.jogador(C, n.id), de = this.time(C, n.de); if (!j || this.clubeDe(C, n.id) !== de || !this.podeSair(de, j)) return null; const P = this.pedidoJogador(C, n), jog = n.etapa === 'jogador', pede = jog ? n.acordo.valor : this.pedido(C, j, de), prim = v => jog ? Math.ceil(v / n.acordo.parcelas) : v;
      const cheio = { valor: pede, sal: P.sal, luvas: P.luvas, chance: .95 }, blefe = { valor: jog ? pede : arred(pede * .82), sal: jog ? arred(P.sal * .85) : P.sal, luvas: P.luvas, chance: lim(.2 + (jog ? n.pacJ : n.pac) / 260 + (this.fimDe(C, j) <= C.temporada ? .12 : 0), .2, .7) };
      for (const x of [cheio, blefe]) x.hoje = prim(x.valor) + x.luvas, x.pode = t.caixa >= x.hoje; return { id: n.id, j, de, para: t, etapa: n.etapa, P, cheio, blefe };
    }).filter(x => x && (x.cheio.pode || x.blefe.pode)).sort((a, b) => M.geral(b.j) - M.geral(a.j));
  },
  ultimaCartada(C, h, id, modo) { // modo: cheio, blefe ou nada. Resposta sorteada pela semente da carreira: recarregar não muda
    const x = this.cartadas(C, h).find(y => y.id === id), n = x && C.negs[id], o = x && x[modo]; if (!x) return { ok: false, msg: 'Esta negociação já acabou.' }; if (!o) return { ok: false, parou: 1, msg: `Você deixou o prazo passar. ${x.j.nome} fica no ${x.de.nome}.` }; if (!o.pode) return { ok: false, msg: 'O caixa não cobre esta oferta.' };
    if (!this.rng(C, 'cartada', id, modo, C.data).chance(o.chance)) {
      n.etapa = 'encerrada'; n.volta = C.data + 6; const msg = modo === 'cheio' ? 'Os papéis chegaram depois da meia-noite. O negócio caiu.' : x.etapa === 'jogador' ? `${x.j.nome} achou pouco e desligou o telefone.` : `O ${x.de.nome} não aceitou o valor. Acabou o tempo.`; this.noticia(C, '⌛', `Não deu tempo: ${x.j.nome} fica no ${x.de.nome} no último minuto da janela.`, 'mercado'); return { ok: false, msg, x };
    }
    if (n.etapa === 'clube') n.acordo = { valor: o.valor, parcelas: 1, troca: null, revenda: 0 }; n.etapa = 'jogador'; n.termos = { sal: o.sal, luvas: o.luvas, bonus: x.P.bonus, anos: x.P.anos, multa: x.P.multa, papel: x.P.papel };
    const r = this.fecharCompra(C, n); this.noticia(C, '⏰', `No último minuto! O ${x.para.nome} registra ${x.j.nome} segundos antes de a janela fechar.`, 'clube'); return { ...r, ok: true, msg: `Registrado a tempo! ${x.j.nome} é do ${x.para.nome}.`, x };
  },
  telefonema(C) { // jogador insatisfeito, sem proposta e no último dia: o empresário tenta de novo
    const e = C.eu, i = e && !C.fim && this.infoJanela(C); if (!i || !i.ultimo || e.semClube || e.propostas.length || !(e.pediuSair === C.temporada || e.conf < 38)) return null; const A = this.agente(C), j = this.eu(C); return j.lesao > 1 ? null : { agente: A.nome, chance: lim(.28 + e.fama / 260 + (A.cont - 1) * .15 + (j.forma - 50) * .003, .12, .85), pediu: e.pediuSair === C.temporada };
  },
  ligarUltimoDia(C, liga) {
    const e = C.eu, x = this.telefonema(C); if (!x) return { ok: false, msg: 'A janela já fechou.' }; if (!liga) { e.conf = lim(e.conf + 4, 0, 100); return { ok: false, parou: 1, msg: 'Você decidiu ficar e brigar pela vaga. O técnico soube e gostou.' }; }
    if (this.rng(C, 'ultimoTel', C.data, e.id || '').chance(x.chance)) this.gerarPropostas(C, 1); const p = e.propostas[0], t = p && this.time(C, p.clube);
    if (!t) { e.conf = lim(e.conf - 2, 0, 100); return { ok: false, msg: 'Ninguém respondeu a tempo. Você fica no clube até a próxima janela.' }; } return { ok: true, clube: t, p, msg: `O ${t.nome} respondeu! A proposta está na mesa e só vale com a janela aberta: decida hoje.` };
  },

  // ---------- lista da seleção (carreira de jogador) ----------
  listaPendente(C) {
    const e = C.eu, S = e && e.sel, t = S && S.id && C.selecoes && C.selecoes.find(x => x.id === S.id), j = e && this.eu(C); if (!t || !j || C.fim) return null; const dentro = !!(e.convoc && e.convoc.sel === t.id && S.j), c = C.calendario[C.data], a = C.data ? C.calendario[C.data - 1] : null, chave = `f${C.temporada}`;
    if (!dentro) { if (S.j || !c || !c.fifa || a && a.fifa || j.lesao > 1 || (ler(e).v || []).includes(chave)) return null; const q = this.chanceSelecaoEu(C); if (!q || q.sem || q.pct < 20) return null; } // quem está longe da vaga não é enganado com suspense
    const v = t.jogadores.filter(x => x.pos === j.pos && !x.eu), r = this.rng(C, 'lista', t.id, C.data); for (let i = v.length - 1; i > 0; i--) { const k = r.int(i + 1); [v[i], v[k]] = [v[k], v[i]]; }
    return { tipo: 'lista', chave: dentro ? `l${agora(C)}` : chave, dentro, sel: t, tecnico: this.tecnico(C, t.id), nomes: v.slice(0, 4).map(x => x.nome), j };
  },

  // ---------- envelope ----------
  envelopeDoAno(C, h) { // o prêmio mais importante em que você (ou o seu clube) está entre os três finalistas
    const p = C.premios && C.premios[0], meu = C.eu ? this.idEu(C) : null, clube = C.eu ? C.eu.clube : h && h.clube; if (!p || !C.fim || p.ano !== this.ano(C)) return null; const d = clube && this.time(C, clube).div;
    for (const k of ['best', 'ouro', 'besttec', 'rei', 'bestgk', `l${d}j`, `l${d}k`, `l${d}r`]) {
      const x = p.it.find(y => y.k === k); if (!x || !x.v || x.v.length < 2) continue; const eh = y => C.eu ? y.id === meu : y.clube === clube; if (!x.v.some(eh)) continue;
      const f = x.v.map((y, i) => ({ ...y, i, meu: eh(y) })).sort((a, b) => M.hash(C.seed, C.temporada, k, a.nome) - M.hash(C.seed, C.temporada, k, b.nome)); return { tipo: 'envelope', chave: `e${C.temporada}`, k, ico: x.ico, g: x.g, nome: x.nome, ano: p.ano, finalistas: f, vence: f.findIndex(y => !y.i) };
    }
    return null;
  },

  // ---------- véspera de final ----------
  vesperaFinal(C, h) {
    if (C.fim || C.soCopa && !h) return null; const d = dono(C, h); if (!d) return null; const jogo = this.jogosDaData(C).find(j => { const T = C[j.comp], f = Array.isArray(T) && T[j.fase]; return !j.res && !j.perna && KC[j.comp] && KC[j.comp].tipo === 'mata-mata' && !KC[j.comp].amistoso && !j.rodada && f && f.conf && f.conf.length === 1 && j.fase === KC[j.comp].fases.length - 1 && (C.eu ? this.euNoJogo(C, j) : [j.casa, j.fora].some(x => x && (x === h.clube || x === h.selecao))); }); if (!jogo || (ler(d).v || []).includes('v' + jogo.id)) return null;
    const s = C.eu ? this.statusEu(C, jogo) : null; if (C.eu && (!s || s.s === 'fora')) return null; const t = s ? s.t : this.time(C, [h.clube, h.selecao].find(x => x === jogo.casa || x === jogo.fora)), r = this.time(C, jogo.casa === t.id ? jogo.fora : jogo.casa);
    return { tipo: 'vespera', chave: 'v' + jogo.id, jogo, comp: jogo.comp, nome: this.nomeComp(jogo.comp), t, rival: r, j: s && s.j, ops: Object.entries(VESPERA).map(([k, x]) => ({ k, ...x })) };
  },
  falarVespera(C, h, k) { // mexe no time que vai jogar; na carreira de jogador, em você e um pouco nos companheiros
    const v = this.vesperaFinal(C, h), x = v && VESPERA[k]; if (!x) return ''; const bom = this.rng(C, 'vespera', v.jogo.id, k).chance(x.certo), soma = (j, c, n, f) => { if (j && j[c] !== undefined) j[c] = lim(j[c] + n * f, 0, 100); };
    for (const j of v.t.jogadores) { const f = !C.eu || j === v.j ? 1 : .5; if (k === 'calma') soma(j, 'cond', 5, f); else if (k === 'video') { soma(j, 'forma', 5, f); soma(j, 'cond', -2, f); } else soma(j, 'moral', bom ? 10 : -6, f); }
    if (C.eu) { const eu = this.eu(C); if (v.j && eu && v.j !== eu) for (const c of ['cond', 'forma', 'moral']) eu[c] = v.j[c]; C.eu.conf = lim(C.eu.conf + (bom ? 1 : -1), 0, 100); } this.viuCena(C, h, v);
    return k === 'calma' ? 'Luzes apagadas às dez. O time acorda inteiro.' : k === 'video' ? `Todos já sabem por onde atacar o ${v.rival.nome}.` : bom ? 'Ninguém piscou enquanto você falava. O grupo está fechado.' : 'O silêncio ficou pesado. Tem gente nervosa demais.';
  },

  // ---------- exame médico ----------
  examePendente(C, h) {
    const d = dono(C, h); if (!d || C.fim || C.soCopa) return null; const t = this.time(C, d.clube); if (!t) return null; const ja = (ler(d).les || []).filter(id => { const j = t.jogadores.find(x => x.id === id); return j && j.lesao; }), novo = j => j && j.lesao >= (C.eu ? 2 : 3) && !ja.includes(j.id); // ja: quem sarou pode voltar a ser examinado
    if (C.eu) { const j = this.eu(C), q = novo(j) && this.tratamentoEu(C); return q ? { tipo: 'exame', chave: '', les: ja.concat(j.id), j, t, jogos: j.lesao, medico: 'Departamento médico', ops: q.ops.map(o => ({ k: o.k, ico: o.ico, nome: o.nome, v: o.v, volta: o.volta, pode: !o.v || d.din >= o.v })) } : null; }
    const j = t.jogadores.slice().sort((a, b) => M.geral(b) - M.geral(a)).slice(0, 6).find(novo); if (!j) return null; const v = arred(this.valor(j) * .03), volta = Math.max(1, Math.round(j.lesao * .65));
    return { tipo: 'exame', chave: '', les: ja.concat(j.id), j, t, jogos: j.lesao, medico: 'Departamento médico', ops: [{ k: 'clube', ico: '🩺', nome: 'Tratar no clube', v: 0, volta: j.lesao, pode: true }, { k: 'especialista', ico: '🏥', nome: 'Pagar um especialista', v, volta, pode: t.caixa >= v }] };
  },
  tratarExame(C, h, x, k) {
    const o = x.ops.find(y => y.k === k); if (!o || !o.pode) return 'Não dá para pagar este tratamento agora.'; if (C.eu) return this.tratarEu(C, k); const j = this.jogador(C, x.j.id); if (!j || !j.lesao) return 'Ele já está bem.';
    if (o.v) { this.lancar(x.t, 'Tratamento médico', -o.v); j.lesao = Math.min(j.lesao, o.volta); return `O especialista começa hoje. ${j.nome} volta em ${j.lesao} jogo${j.lesao > 1 ? 's' : ''}.`; } return `${j.nome} fica com os médicos do clube. Volta em ${j.lesao} jogos.`;
  },

  // ---------- a fila ----------
  cenaPendente(C, h) { // as que pedem decisão hoje passam na frente; das outras, uma por data, para não cansar
    const d = C && dono(C, h); if (!d || !Array.isArray(C.calendario)) return null; if (d.cenas && d.cenas.les && d.cenas.les.length) { const t = this.time(C, d.clube); d.cenas.les = d.cenas.les.filter(id => t && t.jogadores.some(j => j.id === id && j.lesao)); } /* quem sarou sai da lista */ const v = this.vesperaFinal(C, h); if (v) return v; const visto = k => (ler(d).v || []).includes(k), dia = 'j' + agora(C);
    if (!visto(dia)) { const c = this.cartadas(C, h)[0]; if (c) return { tipo: 'fechamento', chave: dia, ...c }; const tel = this.telefonema(C); if (tel) return { tipo: 'fechamento', chave: dia, tel }; }
    const l = this.listaPendente(C); if (l && l.dentro) return l; if (ler(d).d === agora(C)) return null; return l || this.examePendente(C, h) || this.sorteioPendente(C, h);
  },
  viuCena(C, h, x) { const d = dono(C, h); if (!d || !x) return; const s = gravar(d); s.v = s.v || []; if (x.chave && !s.v.includes(x.chave)) { s.v.unshift(x.chave); s.v.length = Math.min(s.v.length, 40); } if (x.les) s.les = x.les; if (x.tipo !== 'envelope') s.d = agora(C); if (x.tipo === 'lista' && x.dentro) C.eu.convoc = null; }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
