/* VESTIÁRIO: função de cada jogador, contratos, base que só sobe aos 20 anos com o aval do auxiliar, jogador que vai para o rival,
   mercado dos outros clubes, reclamação do preço do ingresso, nervosismo em jogo grande, TVs no estádio e as dicas do auxiliar.
   Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, KC = raiz.WFM.COMPETICOES, NV = D.NIVEL_DIV, TVS = raiz.WFM.EMISSORAS || null;
const antes = {}; for (const k of ['salario', 'transferir', 'promover', 'virada', 'novaTemporada', 'antesDoJogo', 'vidaDaData', 'limparVida', 'mercadoDaData', 'config', 'conversaDe', 'puxarConversa', 'safra', 'assumir', 'demitir']) antes[k] = K[k];
const mexe = (j, v) => { j.moral = M.clamp(Math.round(j.moral + v), 20, 100); }, rivais = (a, b) => !!(a && b && a !== b && (a.rival === b.id || b.rival === a.id)), media = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
const IDADE_BASE = 20, BT = raiz.WFM.Textos || { lista: (k, r) => r, um: (C, k, r) => r }; // variações das frases: lib/textos-dados.js

/* Conversas novas, no mesmo formato das outras: ops = respostas, faz = o que acontece */
Object.assign(K.FALAS, {
  base: { ico: '🌱', ops: ['Pedir a opinião do auxiliar', 'Pedir paciência', 'Dizer que não vai subir'], cria: (C, t, j) => BT.um(C, j.idade >= IDADE_BASE ? 'conversa.base.pronto' : 'conversa.base.cedo', j.idade >= IDADE_BASE ? 'Professor, já tenho 20 anos. Quero uma chance no time principal!' : `Estou com ${j.idade} anos e me sinto pronto. Quando eu posso subir para o time principal?`, { i: j.idade }),
    faz: [(C, h, t, j) => { const a = K.autoriza(C, t, j); if (!a.ok) { mexe(j, 2); return `Auxiliar: “${a.txt}”`; } const e = K.promover(C, t, j); if (e) return e; mexe(j, 12); return `Auxiliar: “${a.txt}” ${j.nome} já está no time principal!`; }, (C, h, t, j, rng) => { if (rng.chance(.7)) { mexe(j, 5); for (const a of D.PRINCIPAIS[j.pos]) j.attr[a] = Math.min(92, j.attr[a] + (j.idade < 20 && M.geral(j) < j.pot ? 1 : 0)); return `${j.nome} entendeu e vai treinar mais forte até a hora dele.`; } mexe(j, -4); return `${j.nome} ficou chateado, mas segue no sub-20.`; }, (C, h, t, j) => { mexe(j, -14); return `${j.nome} saiu de cabeça baixa.`; }] },
  renovar: { ico: '📝', ops: ['Aceitar o que ele pede', 'Oferecer um pouco menos', 'Deixar para depois'], cria: (C, t, j) => { const p = K.pedeRenovar(C, t, j); return BT.um(C, 'conversa.renovar', `Meu contrato acaba no fim da temporada. Quero ficar: peço ${p.anos} ${p.anos > 1 ? 'anos' : 'ano'} e salário de ${K.dinheiro(p.salario)} por temporada.`, { a: `${p.anos} ${p.anos > 1 ? 'anos' : 'ano'}`, s: K.dinheiro(p.salario) }); },
    faz: [(C, h, t, j) => K.renovar(C, h, j.id, 'pede').msg, (C, h, t, j) => K.renovar(C, h, j.id, 'menos').msg, (C, h, t, j) => { mexe(j, -3); return `${j.nome} vai esperar. Cuidado: sem acordo, ele sai de graça no fim da temporada.`; }] }
});

/* as conversas de elenco.js com mais jeitos de falar (as respostas e os efeitos são os mesmos) */
for (const [tipo, marca] of [['sair', (j) => [j.semJogar >= 5 ? '.banco' : j.moral < 46 ? '.infeliz' : '.sonho']], ['jogar', () => ['']], ['lado', j => ['', { l: K.LADOS[j.pos][K.prefere(j)] }]], ['posicao', (j, x) => ['', { p: D.POS_NOME[x].toLowerCase() }]]]) { const f = K.FALAS[tipo], cria = f.cria; f.cria = (C, t, j, x) => { const [k, m] = marca(j, x); return BT.um(C, `conversa.${tipo}${k}`, cria(C, t, j, x), m); }; }

Object.assign(K, {
  IDADE_BASE, rivais,
  // ---------- função de cada um em campo ----------
  funcao(j) {
    if (j.pos === 'GOL') return 'Goleiro'; if (j.pos === 'ZAG') return 'Zagueiro'; const l = this.prefere(j);
    if (j.pos === 'LAT') return l === 'esq' ? 'Lateral esquerdo' : 'Lateral direito'; if (j.pos === 'ATA') return l === 'esq' ? 'Ponta esquerda' : l === 'dir' ? 'Ponta direita' : 'Centroavante';
    return l !== 'centro' ? (l === 'esq' ? 'Meia esquerda' : 'Meia direita') : j.attr.des >= (j.attr.vis + j.attr.dri) / 2 - 2 ? 'Volante' : 'Meia armador';
  },
  FUNCAO_CURTA: { Goleiro: 'GOL', Zagueiro: 'ZAG', 'Lateral esquerdo': 'LE', 'Lateral direito': 'LD', Volante: 'VOL', 'Meia armador': 'MEI', 'Meia esquerda': 'ME', 'Meia direita': 'MD', 'Ponta esquerda': 'PE', 'Ponta direita': 'PD', Centroavante: 'CA' },
  funcaoCurta(j) { return this.FUNCAO_CURTA[this.funcao(j)]; },
  funcaoLugar(s) { // o nome da vaga na formação
    const l = this.ladoDoLugar(s); if (s[0] === 'GOL') return 'Goleiro'; if (s[0] === 'ZAG') return 'Zagueiro'; if (s[0] === 'LAT') return l === 'esq' ? 'Lateral esquerdo' : 'Lateral direito';
    if (s[0] === 'ATA') return l === 'esq' ? 'Ponta esquerda' : l === 'dir' ? 'Ponta direita' : 'Centroavante'; return l === 'esq' ? 'Meia esquerda' : l === 'dir' ? 'Meia direita' : s[1] <= 44 ? 'Volante' : 'Meia armador';
  },
  // ---------- contratos ----------
  salario(j) { const v = antes.salario.call(this, j); return j.sal ? v * j.sal : v; },
  contratoDe(C, j) { if (j.fim === undefined) j.fim = C.temporada + [0, 1, 1, 2, 2, 3][M.hash(C.seed, j.id, 'contrato') % 6] + (C.data > (C.calendario || []).length * .5 ? 1 : 0); return j.fim; }, // última temporada do contrato
  anoContrato(C, j) { return raiz.WFM.ANOS.primeiro + this.contratoDe(C, j) - 1; },
  acabando(C, j) { return this.contratoDe(C, j) <= C.temporada; },
  contratos(C) { C.humanos.forEach(h => { if (h.clube) this.time(C, h.clube).jogadores.forEach(j => this.contratoDe(C, j)); }); },
  vencendo(C, h) { if (!h.clube) return []; return this.time(C, h.clube).jogadores.filter(j => this.acabando(C, j) && !j.semAcordo).sort((a, b) => M.geral(b) - M.geral(a)); },
  pedeRenovar(C, t, j) {
    const g = M.geral(j), nv = this.nivel(t), q = 1.06 + (g >= nv + 3 ? .14 : 0) + (j.idade <= 23 && j.pot - g >= 4 ? .1 : 0) + (j.moral < 60 ? .12 : 0) - (j.idade >= 32 ? .12 : 0), base = antes.salario.call(this, j), anos = j.idade <= 28 ? 4 : j.idade <= 31 ? 3 : j.idade <= 33 ? 2 : 1;
    return { anos, sal: Math.round(Math.max(q, (j.sal || 1) * .98) * 100) / 100, salario: Math.round(base * Math.max(q, (j.sal || 1) * .98)), luvas: Math.max(1, Math.round(this.valor(j) * .05)), quer: j.moral >= 45 && !(g >= nv + 8 && j.moral < 72) };
  },
  renovar(C, h, id, modo) { // modo: pede (aceita tudo), menos (negocia) ou nao (não renova)
    const t = this.time(C, h.clube), j = t && t.jogadores.find(x => x.id === id); if (!j) return { ok: false, msg: 'Jogador indisponível.' }; const p = this.pedeRenovar(C, t, j), fecha = k => { j.sal = Math.round(p.sal * k * 100) / 100; j.fim = C.temporada + p.anos; delete j.semAcordo; delete j.negou; this.lancar(t, 'Luvas de renovação', -p.luvas); mexe(j, 8); this.noticia(C, '📝', BT.um(C, 'vestiario.renova', `${j.nome} renova com o ${t.nome} até ${this.anoContrato(C, j)}.`, { j: j.nome, t: t.nome, a: this.anoContrato(C, j) }, BT.dia ? BT.dia(C) + M.hash(j.id) % 97 : 0), 'clube'); return { ok: true, msg: `${j.nome} renovou até o fim de ${this.anoContrato(C, j)}.` }; };
    if (modo === 'nao') { j.semAcordo = true; mexe(j, -8); return { ok: true, msg: `${j.nome} sai no fim da temporada.` }; }
    if (!p.quer) return { ok: false, msg: j.moral < 45 ? `${j.nome} está infeliz e não quer renovar. Melhore o humor dele antes.` : `${j.nome}: “Quero jogar em um clube maior.” Ele não aceita renovar agora.` };
    if (j.negou > C.data) return { ok: false, msg: `${j.nome} pediu um tempo. Tente de novo em ${j.negou - C.data} data${j.negou - C.data > 1 ? 's' : ''}.` }; if (t.caixa < p.luvas) return { ok: false, msg: `O caixa não cobre as luvas de ${this.dinheiro(p.luvas)}.` };
    if (modo === 'menos') { if (this.rng(C, 'renova', id, C.data).chance(.2 + j.moral / 190)) return fecha(.9); j.negou = C.data + 4; mexe(j, -5); return { ok: false, msg: `${j.nome} recusou a oferta menor. Ele volta a conversar em 4 datas.` }; }
    return fecha(1);
  },
  fimDeContratos(C) { // na virada: quem tem acordo fica, quem não tem sai de graça
    const param = new Set(C.aposentam || []), rng = this.rng(C, 'fim de contrato');
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube), v = t.jogadores.filter(j => !param.has(j.id) && this.contratoDe(C, j) < C.temporada); let ficou = 0;
      for (const j of v) {
        if (!j.semAcordo && j.moral >= 55 && t.caixa > 0 && this.pedeRenovar(C, t, j).quer) { j.fim = C.temporada; ficou++; continue; } // a diretoria segura por mais um ano
        const g = M.geral(j), op = C.times.filter(x => x !== t && !this.humano(C, x.id) && Math.abs(this.nivel(x) - g) < 5 && Math.abs(NV[x.div] - NV[t.div]) < 12), b = op.length && rng.chance(.85) ? rng.item(op) : null; this.transferir(C, j.id, b ? b.id : null, 0); this.noticia(C, '📄', BT.um(C, b ? 'vestiario.deGracaPara' : 'vestiario.deGraca', `Contrato no fim: ${j.nome} deixa o ${t.nome} de graça${b ? ` e acerta com o ${b.nome}` : ''}.`, { j: j.nome, t: t.nome, b: b && b.nome }, M.hash(j.id, C.temporada) % 97), 'clube');
      }
      if (ficou) this.noticia(C, '📝', `A diretoria do ${t.nome} renovou por mais um ano com ${ficou} jogador${ficou > 1 ? 'es' : ''} que ${ficou > 1 ? 'tinham' : 'tinha'} contrato no fim.`, 'clube');
    });
  },
  virada(C, rng) { this.fimDeContratos(C); return antes.virada.call(this, C, rng); },
  novaTemporada(C) { const r = antes.novaTemporada.call(this, C); this.contratos(C); return r; },
  // ---------- base: sobe com o aval do auxiliar; antes dos 20 anos, só quem já é bom de verdade ----------
  autoriza(C, t, j) {
    const g = M.geral(j), nv = this.nivel(t), n = t.jogadores.filter(x => x.pos === j.pos).length, min = { GOL: 2, ZAG: 4, LAT: 3, MEI: 5, ATA: 4 }[j.pos];
    if (j.idade < IDADE_BASE) { // garoto muito bom não precisa esperar os 20 anos
      if (j.idade >= 16 && (g >= nv - 8 || j.pot >= nv + 4 && g >= nv - 12)) return { ok: true, joia: true, txt: `Pode subir agora: com ${j.idade} anos e geral ${g}, ele é bom demais para esperar.` };
      return { ok: false, cedo: true, txt: j.idade < 16 ? `${j.nome} tem só ${j.idade} anos. Vamos com calma.` : `${j.nome} tem ${j.idade} anos e geral ${g}. Para subir antes dos ${IDADE_BASE}, precisa chegar perto de ${Math.ceil(nv - 8)}.` };
    }
    if (g >= nv - 11) return { ok: true, txt: BT.um(C, 'aval.sim', `Pode subir: com geral ${g}, já ajuda o time.`, { g }) }; if (j.pot >= nv + 1 && g >= nv - 17) return { ok: true, txt: BT.um(C, 'aval.futuro', 'Autorizo: ainda está verde, mas tem muito para crescer.') }; if (n < min) return { ok: true, txt: `Autorizo: faltam jogadores na posição dele (${D.POS_NOME[j.pos].toLowerCase()}).` };
    return { ok: false, txt: `Ainda não. Tem geral ${g} e o time joga perto de ${Math.round(nv)}. Precisa chegar a ${Math.ceil(nv - 11)}.` };
  },
  promover(C, t, j) { const a = this.autoriza(C, t, j); if (!a.ok) return a.cedo ? a.txt : `O auxiliar não autorizou. ${a.txt}`; const e = antes.promover.call(this, C, t, j); if (!e) { j.fim = C.temporada + 3; mexe(j, 6); } return e; },
  safra(C, t, rng) { // a primeira turma já traz alguns garotos de 20 anos, prontos para subir
    const vazia = !t.base.length; antes.safra.call(this, C, t, rng); if (!vazia) return; let n = 0;
    for (const j of t.base.slice().sort((a, b) => b.idade - a.idade || M.geral(b) - M.geral(a))) if (n < 3 && j.idade >= 18) { n++; j.idade = IDADE_BASE; for (const a of D.PRINCIPAIS[j.pos]) j.attr[a] = Math.min(92, j.attr[a] + 2); j.pot = Math.max(j.pot, M.geral(j) + 2); }
  },
  conversaDe(C, h) {
    const c = h.conversa; if (!c || c.tipo !== 'base' || !h.clube) return antes.conversaDe.call(this, C, h);
    const j = this.time(C, h.clube).base.find(x => x.id === c.j); if (!j) { h.conversa = null; return null; } return { ...c, jogador: j, ...K.FALAS.base };
  },
  puxarConversa(C, h, rng) {
    const t = this.time(C, h.clube), agora = C.temporada * 1000 + C.data, livre = j => agora - (j.falou || -99) > 14, abre = (tipo, j) => { j.falou = agora; h.conversa = { tipo, j: j.id, x: null, txt: K.FALAS[tipo].cria(C, t, j), vence: C.data + 3 }; };
    const v = C.data > (C.nPre || 0) ? this.vencendo(C, h).filter(j => livre(j) && !(j.negou > C.data) && this.pedeRenovar(C, t, j).quer) : []; if (v.length && rng.chance(.35)) return abre('renovar', v[0]);
    const b = t.base.filter(j => livre(j) && (j.idade >= IDADE_BASE || j.idade >= 18 && M.geral(j) >= this.nivel(t) - 12)); if (b.length && rng.chance(.4)) return abre('base', rng.peso(b, j => j.idade >= IDADE_BASE ? 4 : 1));
    return antes.puxarConversa.call(this, C, h, rng);
  },
  // ---------- mercado ----------
  anotarNegocio(C, j, de, para, valor) { C.negocios = C.negocios || []; C.negocios.unshift({ nome: j.nome, pos: j.pos, f: this.funcaoCurta(j), g: M.geral(j), idade: j.idade, de: de ? de.id : null, para: para ? para.id : null, valor: valor || 0, rival: rivais(de, para) ? 1 : 0 }); if (C.negocios.length > 60) C.negocios.length = 60; },
  transferir(C, id, para, valor) {
    const x = this.indice(C).get(id), j = x && x.j, de = x && x.t, b = para ? this.time(C, para) : null, r = antes.transferir.call(this, C, id, para, valor); if (!j) return r;
    for (const k of ['sal', 'semAcordo', 'negou', 'fim']) delete j[k]; if (b && this.humano(C, b.id)) j.fim = C.temporada + (j.idade <= 27 ? 3 : j.idade <= 30 ? 2 : j.idade <= 33 ? 1 : 0); if (M.geral(j) >= 70 || (de && this.humano(C, de.id)) || (b && this.humano(C, b.id))) this.anotarNegocio(C, j, de, b, valor);
    if (rivais(de, b)) this.foiParaRival(C, j, de, b, valor); return r;
  },
  foiParaRival(C, j, de, para, valor) {
    const hd = this.humano(C, de.id), hp = this.humano(C, para.id), g = M.geral(j), forte = g >= this.nivel(de); this.noticia(C, '🔥', BT.um(C, 'vestiario.rival', `${j.nome} troca o ${de.nome} pelo rival ${para.nome}${valor ? ` por ${this.dinheiro(valor)}` : ''}. A torcida do ${de.nome} está revoltada!`, { j: j.nome, t: de.nome, b: para.nome, v: valor ? ` por ${this.dinheiro(valor)}` : '' }), hd || hp ? 'clube' : 'mercado', 'Capa do jornal');
    for (const [h, mau] of [[hd, true], [hp, false]]) if (h) { this.torcer(h, mau ? (forte ? -11 : -6) : forte ? 8 : 4); h.capas = (h.capas || []).concat({ nome: j.nome, pos: this.funcao(j), g, idade: j.idade, num: j.num || 10, pele: j.pele || 0, cabelo: j.cabelo || 0, de: de.id, para: para.id, valor: valor || 0, mau, veiculo: this.jornalDe(this.time(C, h.clube)) }).slice(-3); }
  },
  mercadoDaData(C) {
    antes.mercadoDaData.call(this, C); const rng = this.rng(C, 'vai e vem', C.data), aberta = this.janela(C), ia = C.times.filter(t => !this.humano(C, t.id));
    for (let i = 0; i < (aberta ? 3 : rng.chance(.35) ? 1 : 0); i++) { // quem está sem clube assina com alguém, mesmo com a janela fechada
      const v = C.livres.filter(j => M.geral(j) >= 58 && !j.joia); if (v.length < 12) break; const j = rng.peso(v, x => Math.pow(1.15, M.geral(x) - 58)), g = M.geral(j), op = ia.filter(t => g >= this.nivel(t) - 4 && g <= this.nivel(t) + 5); if (op.length) this.transferir(C, j.id, rng.item(op).id, 0);
    }
    if (!aberta) return; const grandes = ia.filter(t => this.nivel(t) >= 76);
    if (grandes.length > 3 && rng.chance(.5)) { const a = rng.item(grandes), b = rng.item(grandes), v = a.jogadores.filter(j => M.geral(j) >= 79 && j.idade <= 33); if (a !== b && v.length) { const j = rng.item(v); if (this.querVir(C, j, a, b)) this.transferir(C, j.id, b.id, this.pedido(C, j, a)); } } // contratação de peso
    if (rng.chance(.07)) { const a = rng.item(ia.filter(t => NV[t.div] >= 68 && t.rival && this.time(C, t.rival) && !this.humano(C, t.rival))), b = a && this.time(C, a.rival), j = b && rng.item(a.jogadores); if (j && !j.fiel && M.geral(j) >= this.nivel(b) - 3 && this.querVir(C, j, a, b)) this.transferir(C, j.id, b.id, this.pedido(C, j, a)); }
    C.humanos.forEach(h => { // o rival tenta tirar alguém do seu time
      const t = h.clube && this.time(C, h.clube), b = t && t.rival && this.time(C, t.rival); if (!b || this.humano(C, b.id) || !rng.chance(.07) || C.propostas.some(p => p.para === b.id && p.de === t.id)) return; const v = t.jogadores.filter(j => M.geral(j) >= this.nivel(b) - 1 && this.querVir(C, j, t, b) && !C.propostas.some(p => p.jogador === j.id)); if (!v.length) return;
      const j = rng.item(v), valor = Math.round(this.valor(j) * rng.entre(1.25, 1.8)); C.propostas.push({ id: C.prox++, jogador: j.id, de: t.id, para: b.id, valor, vence: C.data + 4 }); this.noticia(C, '🔥', BT.um(C, 'vestiario.rivalQuer', `O rival ${b.nome} quer ${j.nome} e oferece ${this.dinheiro(valor)}. A torcida do ${t.nome} não quer nem ouvir falar.`, { b: b.nome, j: j.nome, v: this.dinheiro(valor), t: t.nome }), 'clube');
    });
  },
  // ---------- ingresso caro ----------
  FRASES_INGRESSO: BT.lista('vestiario.queixa', ['Está caro demais! Com esse preço, não dá para levar a família.', 'Futebol é do povo. Baixa esse ingresso!', 'Paguei caro e ainda fiquei em pé. Assim não dá!', 'Deixei de comprar o gás para ver o jogo. Pensem na gente!', 'Meu filho quer ver o time, mas dois ingressos custam a feira do mês.']),
  queixar(C, h, t, rng) { h.queixa = { vence: C.data + 4, txt: rng.item(this.FRASES_INGRESSO) }; this.torcer(h, -1.5); this.noticia(C, '🎟️', `A torcida do ${t.nome} reclama do preço do ingresso: “${h.queixa.txt}”`, 'clube'); },
  responderQueixa(C, h, i) {
    const t = this.time(C, h.clube); h.queixa = null; if (i === 0) { t.ingresso = Math.max(-1, t.ingresso - 1); this.torcer(h, 6); return 'Ingresso mais barato: a torcida aplaudiu.'; }
    if (i === 1) { const ok = this.rng(C, 'queixa', C.data).chance(.25 + this.fe(h) / 170); this.torcer(h, ok ? 2 : -3); return ok ? 'A torcida entendeu que o dinheiro vira reforço. Por enquanto.' : 'Ninguém gostou da explicação.'; } this.torcer(h, -4); return 'A torcida se sentiu ignorada. Se continuar caro, pode haver greve.';
  },
  // ---------- ritmo da temporada ----------
  antesDoJogo(C) { this.contratos(C); return antes.antesDoJogo.call(this, C); },
  vidaDaData(C, c) {
    const js = this.jogosDaData(C, C.data); antes.vidaDaData.call(this, C, c); const rng = this.rng(C, 'bilheteria', C.data);
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube), emCasa = js.some(j => j.casa === t.id && j.res && j.comp !== 'pre'); if (h.queixa && (h.queixa.vence <= C.data || t.ingresso < 1)) h.queixa = null;
      if (emCasa && t.ingresso === 1 && !h.queixa && !h.greve && rng.chance(.3 + (this.fe(h) < 60 ? .25 : 0))) this.queixar(C, h, t, rng);
      if (h.auto && C.calendario.length && C.data === Math.floor(C.calendario.length * .6)) this.vencendo(C, h).forEach(j => { if (M.geral(j) >= this.nivel(t) - 5) this.renovar(C, h, j.id, 'pede'); }); // com o auxiliar no comando, ele cuida dos contratos
    });
  },
  limparVida(C) { antes.limparVida.call(this, C); C.humanos.forEach(h => { h.queixa = null; h.capas = []; h.calma = null; }); },
  assumir(C, h, id) { const ok = antes.assumir.call(this, C, h, id); if (ok) { h.queixa = null; h.capas = []; this.contratos(C); } return ok; },
  demitir(C, h, motivo) { antes.demitir.call(this, C, h, motivo); h.queixa = null; h.capas = []; },
  // ---------- peso do jogo e nervosismo ----------
  importancia(C, jogo) { // de 0 (amistoso) a 1 (final)
    const R = KC[jogo.comp]; if (R.amistoso) return 0; const a = this.time(C, jogo.casa), b = this.time(C, jogo.fora); let v = this.pesoRivalidade ? this.pesoRivalidade(C, a, b) : rivais(a, b) ? .6 : .1; // rivalidade.js
    if (jogo.comp === 'liga') {
      const n = C.ligas[jogo.div].length; if (jogo.rodada <= n - 5 || n < 9) return v; if (!this._tab || this._tab.c !== C || this._tab.d !== C.temporada * 1000 + C.data) this._tab = { c: C, d: C.temporada * 1000 + C.data, v: {} };
      const T = this._tab.v[jogo.div] || (this._tab.v[jogo.div] = this.tabela(C, jogo.div).map(l => l.id)); if ([a.id, b.id].some(id => { const x = T.indexOf(id) + 1; return x <= 4 || x >= T.length - 5; })) v = Math.max(v, jogo.rodada === n ? .75 : .55); return v;
    }
    const copa = jogo.comp === 'cm' ? .1 : 0; if (jogo.rodada) return Math.max(v, copa ? .5 : .25); const f = R.fases.length; return Math.min(1, Math.max(v, (jogo.fase === f - 1 ? 1 : jogo.fase === f - 2 ? .75 : .5) + copa));
  },
  nomePeso: v => v >= .95 ? 'Decisão' : v >= .7 ? 'Jogo enorme' : v >= .5 ? 'Jogo grande' : v >= .25 ? 'Jogo importante' : 'Jogo normal',
  config(C, jogo, op) {
    const c = antes.config.call(this, C, jogo, op), imp = this.importancia(C, jogo); c.importancia = imp; c.quente = c.regras.classico ? .95 : imp >= .95 ? .8 : imp >= .5 ? .5 : imp ? .13 : .04;
    if (imp > .25) for (const l of ['casa', 'fora']) { const h = this.humano(C, jogo[l]), q = h && h.calma === jogo.id ? imp * .4 : imp; c[l].time.jogadores.forEach(j => { const n = M.nervosismo(j, q, c.seed); if (n) j.nervo = n; }); }
    c.tv = this.tvs(C, jogo, imp); return c;
  },
  rivais,
  nervosos(C, h, jogo) { const L = jogo.casa === h.clube || jogo.casa === h.selecao ? 'casa' : 'fora', c = this.config(C, jogo), ids = new Set(c[L].titulares || M.escalar(c[L].time, c[L].formacao)); return c[L].time.jogadores.filter(j => j.nervo && ids.has(j.id)).sort((a, b) => b.nervo - a.nervo); },
  acalmar(C, h, jogo) { if (h.calma === jogo.id) return false; h.calma = jogo.id; return true; },
  // ---------- TVs e câmeras: quanto maior o clube e a moral com a torcida, mais gente transmite ----------
  tvs(C, jogo, imp) {
    const a = this.time(C, jogo.casa), b = this.time(C, jogo.fora), moral = t => { const h = this.humano(C, t.id); return h && !t.selecao ? (this.fe(h) >= 72 ? 1 : this.fe(h) < 35 ? -1 : 0) : 0; }, f = M.clamp(Math.max(this.faixaMarca(a) + moral(a), this.faixaMarca(b) + moral(b)) + (imp >= .7 ? 1 : 0) - (imp ? 0 : 1), 1, 5);
    const lista = TVS ? TVS[jogo.comp] || TVS[D.DIVISOES[a.div]] || TVS.outros : null, tvs = lista ? lista.slice() : ['TV Grande Área']; return { f, cameras: [0, 2, 4, 7, 11, 16][f], canais: tvs }; // o pacote de canais do campeonato (transmissao.js sorteia um)
  },
  // ---------- auxiliar: como jogar contra cada adversário ----------
  dicasRival(C, h, jogo) {
    const meuId = jogo.casa === h.clube || jogo.casa === h.selecao ? jogo.casa : jogo.fora, eu = this.time(C, meuId), ele = this.time(C, jogo.casa === meuId ? jogo.fora : jogo.casa), f = C.taticas[ele.id].formacao, ids = M.escalar(ele, f), onze = ids.map(id => ele.jogadores.find(j => j.id === id)), S = M.FORMACOES[f], A = M.forcaTime(ele, f), B = M.forcaTime(eu, C.taticas[eu.id].formacao, this.titularesDe(C, eu)), v = [], t = { mentalidade: 0, pressao: 0, ritmo: 0, linha: 0 };
    const add = (n, ico, tit, txt) => v.push({ n, ico, tit, txt }), de = p => onze.filter((j, i) => j && S[i][0] === p), nm = { ataque: 'o ataque', meio: 'o meio-campo', defesa: 'a defesa', goleiro: 'o goleiro' }, ord = Object.keys(A).sort((x, y) => A[y] - A[x]);
    const craque = onze.filter(Boolean).sort((x, y) => M.geral(y) - M.geral(x) || (x.id < y.id ? -1 : 1)).find(j => j.pos !== 'GOL'), at = craque && ['vel', 'dri', 'cab', 'vis', 'fin', 'des'].sort((x, y) => craque.attr[y] - craque.attr[x])[0];
    if (craque) add(9, '⭐', `Olho em ${craque.nome}`, `${this.funcao(craque)}, geral ${M.geral(craque)}. ` + BT.um(C, 'dica.' + at, { vel: 'É muito rápido: não deixe espaço nas costas, jogue com a linha mais atrás.', dri: 'Dribla bem: ponha sempre dois na marcação dele.', cab: 'É perigoso pelo alto: evite faltas perto da área e escanteios.', vis: 'É quem arma o jogo: pressione antes que ele levante a cabeça.', fin: 'Não perdoa na frente do gol: não deixe ele chutar de perto.', des: 'Marca muito: saia do lado dele com a bola.' }[at]));
    const lat = onze.map((j, i) => ({ j, l: this.ladoDoLugar(S[i]), p: S[i][0] })).filter(x => x.j && x.p === 'LAT').sort((x, y) => x.j.attr.des + x.j.attr.vel - y.j.attr.des - y.j.attr.vel)[0]; if (lat) add(7, '➡️', `Ataque pelo lado ${lat.l === 'esq' ? 'direito' : 'esquerdo'}`, `O ponto fraco da marcação é ${lat.j.nome}: ${lat.j.attr.des} de desarme e ${lat.j.attr.vel} de velocidade.`);
    const zg = de('ZAG'), vz = media(zg.map(j => j.attr.vel)), cz = media(zg.map(j => j.attr.cab)), mel = eu.jogadores.filter(j => j.pos === 'ATA'); if (zg.length && vz <= A.defesa - 4) { add(6, '🏃', 'Bola nas costas da zaga', `Os zagueiros são lentos (${Math.round(vz)} de velocidade). Use a bola enfiada e deixe os rápidos na frente.`); t.ritmo = 1; } if (zg.length && cz < A.defesa - 1 && mel.some(j => j.attr.cab >= 72)) add(5, '🎯', 'Cruze na área', `A zaga ganha pouco pelo alto (${Math.round(cz)} de cabeceio).`);
    const g = onze.find((j, i) => j && S[i][0] === 'GOL'); if (g) { if (g.attr.ref < A.defesa - 2) add(5, '🥅', 'Chute de fora da área', `${g.nome}, o goleiro, é o setor mais fraco deles (${M.geral(g)} de geral).`); else if (g.attr.aer < g.attr.ref - 4) add(4, '🥅', 'Escanteio fechado', `${g.nome} é bom embaixo das traves, mas sai mal do gol.`); if (g.attr.pen >= 76) add(3, '🧤', 'Cuidado no pênalti', `${g.nome} pega muito pênalti (${g.attr.pen}). Bata no alto.`); }
    const nivelBravo = j => j.attr.agr + (j.pers === 'Briguento' ? 25 : 0), bravo = onze.filter(j => j && j.pos !== 'GOL').sort((x, y) => nivelBravo(y) - nivelBravo(x))[0]; if (bravo && nivelBravo(bravo) >= 78) add(4, '🟨', `Vá para cima de ${bravo.nome}`, BT.um(C, 'dica.bravo', 'Ele faz muita falta e se irrita fácil. Pode levar cartão cedo.'));
    const fora = ele.jogadores.filter(j => !M.disponivel(j) && M.geral(j) >= this.nivel(ele) - 2).sort((x, y) => M.geral(y) - M.geral(x))[0]; if (fora) add(6, '🚑', 'Desfalque deles', `${fora.nome} (${this.funcao(fora).toLowerCase()}, ${M.geral(fora)}) não joga.`); const can = onze.filter(j => j && j.cond < 76).length; if (can >= 4) { add(5, '🔋', 'Eles estão cansados', `${can} titulares com pouco fôlego. Acelere no segundo tempo.`); t.ritmo = 1; }
    const d = this.nivel(eu) - this.nivel(ele); if (B.meio >= A.meio + 3) { add(4, '🎛️', 'O meio-campo é nosso', `Temos ${B.meio} contra ${A.meio}. Fique com a bola e pressione.`); t.pressao = 1; } else if (A.meio >= B.meio + 3) { add(5, '🎛️', 'Eles mandam no meio', `São ${A.meio} contra ${B.meio}. Ponha mais um meia ou jogue direto para o ataque.`); t.pressao = -1; }
    if (A.ataque >= B.defesa + 4) { add(6, '🛡️', 'Proteja a defesa', `O ataque deles (${A.ataque}) é melhor que a nossa defesa (${B.defesa}). Não suba os dois laterais ao mesmo tempo.`); t.linha = -1; }
    const nz = S.filter(s => s[0] === 'ZAG').length, na = S.filter(s => s[0] === 'ATA').length; add(2, '📋', `Eles jogam no ${f}`, BT.um(C, nz >= 3 && na <= 2 ? 'dica.tresZagueiros' : na >= 3 ? 'dica.tresAtacantes' : 'dica.equilibrado', nz >= 3 && na <= 2 ? 'Com três zagueiros sobra espaço nas pontas: abra o jogo.' : na >= 3 ? 'Atacam com três. Sobra campo nas costas dos laterais para o contra-ataque.' : 'Formação equilibrada. Troque passes até aparecer o espaço.'));
    t.mentalidade = d >= 4 ? 1 : d <= -4 ? -1 : 0; if (d <= -4) { t.pressao = Math.min(0, t.pressao); t.linha = -1; } const imp = this.importancia(C, jogo); if (imp >= .5) add(3, '💓', this.nomePeso(imp), BT.um(C, 'dica.nervos', 'Pode ter gente nervosa. Converse com o elenco antes do jogo.'));
    const nome = { mentalidade: ['jogar fechado', null, 'jogar no ataque'], pressao: ['esperar atrás', null, 'apertar a saída de bola'], ritmo: ['tocar com calma', null, 'acelerar o jogo'], linha: ['defender recuado', null, 'adiantar a defesa'] }, plano = Object.keys(t).map(k => nome[k][t[k] + 1]).filter(Boolean);
    return { rival: ele, forte: nm[ord[0]], fraco: nm[ord[3]], forca: A, minha: B, dicas: v.sort((x, y) => y.n - x.n).slice(0, 6), tatica: t, plano: plano.length ? plano.join(', ').replace(/, ([^,]*)$/, ' e $1') : 'manter o nosso jeito de jogar' };
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
