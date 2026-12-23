/* MERCADO DA BOLA: janela com datas (quando abre, quando fecha e o dia do fechamento), placar do mercado,
   clubes do computador se reforçando onde são mais fracos, negociação em etapas como nos modos carreira de hoje
   (primeiro com o clube: valor, parcelas, jogador na troca e cláusula de revenda; depois com o jogador: salário, luvas,
   bônus por gol, duração, multa rescisória e papel no elenco), empréstimo com opção de compra, contraproposta nas vendas,
   busca com filtros e mais jogadores livres. Completa a Carreira; sem tela. Os campos novos dos saves são opcionais. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, NV = D.NIVEL_DIV;
const antes = {}; for (const k of ['transferir', 'mercadoDaData', 'novaTemporada', 'registrar', 'vidaDaData', 'pedido']) antes[k] = K[k];
const arred = v => { const p = v >= 10000 ? 500 : v >= 1000 ? 50 : v >= 100 ? 10 : 5; return Math.max(5, Math.round(v / p) * p); };
const PAPEIS = { estrela: ['⭐', 'Estrela do time', 1.35], titular: ['🟢', 'Titular', 1.12], rodizio: ['🔄', 'Rodízio', 1], reserva: ['🪑', 'Reserva', .88] };
const ORDEM_P = ['estrela', 'titular', 'rodizio', 'reserva'];
const GOLS_ANO = { ATA: 12, MEI: 5, LAT: 1.5, ZAG: 1.5, GOL: 0 }; // gols esperados por temporada, para o bônus
const dias = n => `${n} dia${n === 1 ? '' : 's'}`;

Object.assign(K, {
  PAPEIS,
  // ---------- janela de transferências ----------
  janelaEm(C, d) { const s = C.data, f = C.fim; C.data = d; C.fim = false; try { return d < C.calendario.length && !!this.janela(C); } finally { C.data = s; C.fim = f; } },
  infoJanela(C) { // { aberta, falta (dias), ultimo, ate/abre (data), qual }
    if (!C || !C.calendario || C.soCopa) return null; const n = C.calendario.length, d = C.data;
    if (!C.fim && this.janela(C)) { let x = d; while (x + 1 < n && this.janelaEm(C, x + 1)) x++; const falta = x - d + 1; return { aberta: true, falta, ultimo: falta === 1, ate: x, qual: d < n / 2 ? 'começo' : 'meio' }; }
    let x = d; if (!C.fim) while (x < n && !this.janelaEm(C, x)) x++;
    if (C.fim || x >= n) return { aberta: false, falta: C.fim ? 1 : n - d + 1, proxima: true };
    return { aberta: false, falta: x - d, abre: x, qual: x < n / 2 ? 'começo' : 'meio' };
  },
  textoJanela(C) { // o selo do painel: { ico, titulo, sub, cls }
    const i = this.infoJanela(C); if (!i) return null; const nd = x => this.nomeData(C, x);
    if (i.aberta && i.ultimo) return { ico: '⏰', titulo: 'Dia do fechamento!', sub: `A janela fecha hoje, depois da ${nd(i.ate).replace(/^Pré-temporada, /, '')}. Corre-corre de negócios.`, cls: 'fecha', i };
    if (i.aberta) return { ico: '🟢', titulo: 'Janela ABERTA', sub: `fecha em ${dias(i.falta)} (última data: ${nd(i.ate)})`, cls: 'aberta', i };
    if (i.proxima) return { ico: '🔴', titulo: 'Janela FECHADA', sub: C.fim ? 'abre no começo da próxima temporada' : `abre em ${dias(i.falta)}, no começo da próxima temporada`, cls: 'fechada', i };
    return { ico: '🔴', titulo: 'Janela FECHADA', sub: `abre em ${dias(i.falta)} (${nd(i.abre)})`, cls: 'fechada', i };
  },
  // ---------- contrato de quem não é do técnico (sem gravar nada no jogador) ----------
  fimDe(C, j) { return j.fim !== undefined ? j.fim : C.temporada + [0, 1, 1, 2, 2, 3][M.hash(C.seed, j.id, 'contrato') % 6] + (C.data > (C.calendario || []).length * .5 ? 1 : 0); },
  pedido(C, j, t) { const v = antes.pedido.call(this, C, j, t); return t && !j.venda && !this.humano(C, t.id) && this.fimDe(C, j) <= C.temporada ? arred(v * .6) : v; }, // contrato no fim: o clube aceita menos
  salarioBase(j) { const s = j.sal; delete j.sal; try { return this.salario(j); } finally { if (s !== undefined) j.sal = s; } },
  papelEsperado(C, t, j) { const g = M.geral(j), v = t.jogadores.filter(x => x !== j).map(M.geral), acima = v.filter(x => x > g).length; return acima < 2 && g >= this.nivel(t) + 2 ? 'estrela' : acima < 9 ? 'titular' : acima < 15 ? 'rodizio' : 'reserva'; },

  // ---------- placar do mercado ----------
  transferir(C, id, para, valor) {
    const x = this.indice(C).get(id), j = x && x.j, de = x && x.t, rev = j && j.revenda; const r = antes.transferir.call(this, C, id, para, valor); if (!j) return r;
    if (rev && de && this.humano(C, de.id) && valor > 0 && rev.clube !== para) { const v = Math.round(valor * rev.pct / 100), o = this.time(C, rev.clube); this.lancar(de, 'Cláusula de revenda', -v); if (o) this.lancar(o, 'Cláusula de revenda', v); this.noticia(C, '📑', `Cláusula de revenda: ${o ? 'o ' + o.nome : 'o antigo clube'} fica com ${rev.pct}% da venda de ${j.nome} (${this.dinheiro(v)}).`, 'clube'); }
    for (const k of ['revenda', 'emprestimo', 'papel', 'bonusGol', 'multa']) delete j[k];
    if (para && !C.soCopa) { C.placar = C.placar || []; C.placar.unshift({ t: C.temporada, d: C.data, nome: j.nome, pos: j.pos, g: M.geral(j), idade: j.idade, de: de ? de.id : null, para, valor: Math.round(valor || 0) }); if (C.placar.length > 150) C.placar.length = 150; }
    return r;
  },
  placarMercado(C, d) { const v = (C.placar || []).filter(n => n.t === C.temporada && (d === undefined || n.d === d)); return v; },
  placarDoDia(C) { const v = this.placarMercado(C, C.data); return v.length ? v : this.placarMercado(C, C.data - 1); }, // hoje ou, se nada ainda, a data que passou
  maioresNegocios(C, n) { return this.placarMercado(C).filter(x => x.valor > 0).sort((a, b) => b.valor - a.valor).slice(0, n || 10); },
  gastosDaTemporada(C) { const m = {}; this.placarMercado(C).forEach(x => { if (x.valor) { (m[x.para] = m[x.para] || { gasto: 0, n: 0, vendeu: 0 }).gasto += x.valor; m[x.para].n++; if (x.de) (m[x.de] = m[x.de] || { gasto: 0, n: 0, vendeu: 0 }).vendeu += x.valor; } }); return Object.entries(m).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.gasto - a.gasto); },

  // ---------- os clubes do computador se reforçam ----------
  setorFraco(t) { const usa = { GOL: 1, ZAG: 2, LAT: 2, MEI: 3, ATA: 2 }; return Object.keys(usa).map(p => { const v = t.jogadores.filter(j => j.pos === p).map(M.geral).sort((a, b) => b - a).slice(0, usa[p]); while (v.length < usa[p]) v.push(30); return { p, n: v.reduce((a, b) => a + b, 0) / usa[p] }; }).sort((a, b) => a.n - b.n)[0].p; },
  reforcosIA(C, k) { // k: 1 em dia normal de janela, 3 no dia do fechamento
    const rng = this.rng(C, 'reforcos', C.data), alvo = (C.ligas.length > 4 ? 4 : 2) * k, feitos = []; if (!C.times.length) return feitos;
    for (let i = 0; i < alvo * 10 && feitos.length < alvo; i++) {
      const b = rng.item(C.times); if (this.humano(C, b.id) || b.selecao || (this.semLiga && this.semLiga(b))) continue;
      const a = rng.item(C.times); if (a === b || this.humano(C, a.id) || Math.abs(NV[a.div] - NV[b.div]) > 12) continue;
      const pos = this.setorFraco(b), nb = this.nivel(b), c = a.jogadores.filter(j => j.pos === pos && !j.fiel && !j.eu && !/^eu_/.test(j.id) && M.geral(j) >= nb - 1 && M.geral(j) <= nb + 6).sort((x, y) => M.geral(y) - M.geral(x))[0];
      if (!c || !this.podeSair(a, c)) continue; const valor = arred(this.pedido(C, c, a) * (k > 1 ? rng.entre(1, 1.25) : 1));
      this.transferir(C, c.id, b.id, valor); feitos.push({ nome: c.nome, para: b.nome, valor });
    }
    return feitos;
  },
  multasIA(C) { // clube grande paga a multa rescisória e leva o jogador do técnico
    const rng = this.rng(C, 'multas', C.data);
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube);
      for (const j of t.jogadores.slice()) {
        if (!j.multa || j.emprestimo || j.multa > this.valor(j) * 1.4 || !rng.chance(.06) || !this.podeSair(t, j)) continue;
        const b = C.times.filter(x => x !== t && !this.humano(C, x.id) && this.nivel(x) >= M.geral(j) - 3 && NV[x.div] >= NV[t.div] - 4)[0]; if (!b) continue;
        const v = j.multa, nome = j.nome; this.transferir(C, j.id, b.id, v); this.noticia(C, '💥', `O ${b.nome} paga a multa rescisória de ${this.dinheiro(v)} e leva ${nome} do ${t.nome}.`, 'clube'); return;
      }
    });
  },
  mercadoDaData(C) {
    const i = !C.soCopa && this.janela(C) ? this.infoJanela(C) : null; antes.mercadoDaData.call(this, C); if (!i) return;
    const f = this.reforcosIA(C, i.ultimo ? 3 : 1); this.multasIA(C); this.expirarNegs(C);
    if (i.ultimo) { const v = this.placarMercado(C, C.data), top = v.filter(x => x.valor).sort((a, b) => b.valor - a.valor)[0]; this.noticia(C, '⏰', `Dia do fechamento: ${v.length} negócio${v.length === 1 ? '' : 's'} até a meia-noite${top ? `. O maior: ${top.nome} para o ${this.time(C, top.para).nome} por ${this.dinheiro(top.valor)}` : ''}. A janela está fechada.`, 'mercado'); C.tvMercado = { t: C.temporada, d: C.data, fecha: 1 }; }
    else if (f.length && (C.data === 0 || !this.janelaEm(C, C.data - 1))) C.tvMercado = { t: C.temporada, d: C.data }; // primeiro dia da janela
  },

  // ---------- negociação em etapas ----------
  negsAtivas(C, h) { this.expirarNegs(C); return Object.values(C.negs || {}).filter(n => n.h === h.nome && n.etapa !== 'encerrada'); },
  expirarNegs(C) { const v = C.negs || {}; for (const id in v) { const n = v[id]; if (n.vence !== undefined && n.vence < C.data && n.etapa !== 'encerrada') { delete v[id]; this.noticia(C, '⌛', `Prazo esgotado: a negociação por ${this.nomeJ(C, id)} terminou sem acordo.`, 'mercado'); } else if (n.etapa === 'encerrada' && n.volta <= C.data) delete v[id]; } },
  abrirNegociacao(C, h, id, tipo) { // devolve a negociação ou { erro }
    tipo = tipo === 'emprestimo' ? 'emprestimo' : 'compra'; const para = h && h.clube && this.time(C, h.clube), x = this.indice(C).get(id); if (!para || !x || x.base || x.t === para) return { erro: 'Jogador indisponível.' };
    const { j, t } = x; C.negs = C.negs || {}; this.expirarNegs(C); const ja = C.negs[id];
    if (ja && ja.etapa === 'encerrada') return { erro: `${t ? 'O ' + t.nome : j.nome} encerrou a conversa. Tente de novo daqui a ${dias(Math.max(1, ja.volta - C.data))}.` };
    if (ja && ja.h === h.nome && ja.tipo === tipo) return ja;
    if (t && this.humano(C, t.id)) return { erro: 'humano' };
    if (!t && tipo === 'emprestimo') return { erro: 'Jogador livre não se empresta: é só contratar.' };
    if (t && tipo === 'compra' && !this.janela(C)) return { erro: 'A janela de transferências está fechada. Só dá para contratar jogadores livres ou pedir empréstimo.' };
    if (para.jogadores.length >= E.elencoMax) return { erro: `O elenco já tem ${E.elencoMax} jogadores. Venda ou dispense alguém antes.` };
    if (this.exigeJ && this.moral && this.exigeJ(j) > this.moral(C, h) && !(this.apoiado && this.apoiado(C, h, id))) return { erro: `${j.nome} quer trabalhar com um técnico de mais nome: pede moral ${this.exigeJ(j)} e a sua é ${Math.round(this.moral(C, h))}.` };
    if (!this.querVir(C, j, t, para) && !(this.apoiado && this.apoiado(C, h, id))) return { erro: `${j.nome} não quer jogar no ${para.nome} agora.` };
    if (tipo === 'emprestimo') { const tit = t.jogadores.filter(y => y !== j && M.geral(y) > M.geral(j)).length < 8; if (tit && j.idade >= 21 && j.idade <= 30) return { erro: `${j.nome} é titular no ${t.nome}. Eles não emprestam: só vendem.` }; }
    const n = C.negs[id] = { id, h: h.nome, para: para.id, de: t ? t.id : null, tipo, etapa: t ? 'clube' : 'jogador', pac: 100, pacJ: 100, vence: C.data + (t ? 4 : 3), msgs: [], acordo: t ? null : { valor: 0, parcelas: 1, troca: null, revenda: 0 }, contra: null, contraJ: null };
    n.msgs.push(t ? ['eles', `O ${t.nome} aceita ouvir propostas por ${j.nome}. Valor de mercado: ${this.dinheiro(this.valor(j))}.`] : ['eles', `${j.nome} está sem clube: a conversa é direto com ele.`]); return n;
  },
  cancelarNegociacao(C, id) { if (C.negs) delete C.negs[id]; },
  pacTxt: v => v >= 70 ? 'Tranquilo' : v >= 40 ? 'Perdendo a paciência' : 'Quase desistindo',
  // etapa 1: o clube. o = { valor, parcelas, troca, revenda } na compra; { taxa, salario, opcao } no empréstimo
  proporClube(C, h, id, o) {
    const n = C.negs && C.negs[id]; if (!n || n.etapa !== 'clube') return { res: 'erro', msg: 'Esta negociação já não está nesta etapa.' }; const para = this.time(C, n.para), t = this.time(C, n.de), j = this.jogador(C, id);
    if (!j || this.clubeDe(C, id) !== t) { delete C.negs[id]; return { res: 'erro', msg: 'O jogador já não está lá.' }; }
    const fala = (q, s) => n.msgs.push([q, s]), encerra = msg => { n.etapa = 'encerrada'; n.volta = C.data + 6; fala('eles', msg); return { res: 'encerrada', msg }; };
    if (n.tipo === 'emprestimo') {
      const taxa = Math.max(0, Math.round(+o.taxa || 0)), sal = [50, 75, 100].includes(+o.salario) ? +o.salario : 100, opcao = Math.max(0, Math.round(+o.opcao || 0)), base = this.valor(j);
      if (para.caixa < taxa) return { res: 'erro', msg: 'O caixa não cobre essa taxa de empréstimo.' };
      fala('voce', `Empréstimo até o fim da temporada: taxa de ${this.dinheiro(taxa)}, você paga ${sal}% do salário${opcao ? ` e tem opção de compra por ${this.dinheiro(opcao)}` : ''}.`);
      const nota = Math.min(1.2, taxa / Math.max(5, base * .08)) * .5 + sal / 100 * .4 + (opcao ? (opcao >= base * 1.1 ? .35 : opcao >= base * .9 ? .15 : -.1) : 0);
      if (nota >= .99) { n.acordo = { taxa, salario: sal, opcao }; fala('eles', `Fechado! O ${t.nome} empresta ${j.nome}.`); return { res: 'aceita', msg: `O ${t.nome} aceitou o empréstimo.`, ...this.fecharEmprestimo(C, n) }; }
      n.pac -= nota >= .8 ? 18 : 35; if (n.pac <= 0) return encerra(`O ${t.nome} cansou das ofertas baixas e encerrou a conversa.`);
      const ped = arred(Math.max(taxa * 1.1, base * .08 * (1 + Math.max(0, .99 - nota) * 2))); n.contra = { taxa: ped, salario: 100, opcao }; const msg = `Por menos de ${this.dinheiro(ped)} de taxa e o salário pago por vocês, não emprestamos.`; fala('eles', msg); return { res: 'contra', msg, contra: n.contra };
    }
    const valor = Math.max(0, Math.round(+o.valor || 0)), parc = M.clamp(Math.round(+o.parcelas || 1), 1, 4), rev = M.clamp(Math.round(+o.revenda || 0), 0, 30), tj = o.troca ? para.jogadores.find(y => y.id === o.troca) : null;
    if (!(valor > 0) && !tj) return { res: 'erro', msg: 'Informe um valor.' }; if (o.troca && (!tj || !this.podeSair(para, tj))) return { res: 'erro', msg: 'Esse jogador não pode entrar na troca.' };
    if (para.caixa < Math.ceil(valor / parc)) return { res: 'erro', msg: `O caixa não cobre a ${parc > 1 ? 'primeira parcela' : 'oferta'}.` };
    fala('voce', `${this.dinheiro(valor)}${parc > 1 ? ` em ${parc} parcelas anuais` : ' à vista'}${tj ? ` + ${tj.nome} na troca` : ''}${rev ? ` + ${rev}% de uma venda futura` : ''}.`);
    const pede = this.pedido(C, j, t), vt = tj ? this.valor(tj) * (M.geral(tj) >= this.nivel(t) - 6 ? .8 : .3) : 0, ef = valor * [1, .97, .95, .93][parc - 1] + vt + valor * rev / 100 * .5;
    if (ef >= pede * .97) { n.acordo = { valor, parcelas: parc, troca: tj ? tj.id : null, revenda: rev }; n.etapa = 'jogador'; n.contra = null; n.vence = C.data + 3; const msg = `O ${t.nome} aceitou! Agora acerte o contrato com ${j.nome}. Prazo: ${dias(3)}.`; fala('eles', msg); return { res: 'aceita', msg }; }
    n.pac -= ef >= pede * .85 ? 15 : ef >= pede * .7 ? 28 : 45; if (n.pac <= 0) return encerra(`O ${t.nome} se irritou com as ofertas e encerrou a conversa.`);
    if (ef < pede * .7) { const msg = 'Muito abaixo do que ele vale. Nem vamos responder com outro valor.'; fala('eles', msg); return { res: 'recusa', msg }; }
    n.contra = { valor: arred(Math.max(valor * 1.05, (pede - vt) / ([1, .97, .95, .93][parc - 1] + rev / 200))), parcelas: parc, troca: tj ? tj.id : null, revenda: rev }; const msg = `Contraproposta: ${this.dinheiro(n.contra.valor)}${parc > 1 ? ` em ${parc} parcelas` : ''}${tj ? ` mais ${tj.nome}` : ''}.`; fala('eles', msg); return { res: 'contra', msg, contra: n.contra };
  },
  // etapa 2: o jogador
  pedidoJogador(C, n) {
    const j = this.jogador(C, n.id), para = this.time(C, n.para), de = n.de && this.time(C, n.de), papel = this.papelEsperado(C, para, j), base = this.salarioBase(j);
    const q = 1.1 + (j.moral < 60 ? .05 : 0) + (de && NV[de.div] < NV[para.div] ? .15 : 0) + (j.idade >= 31 ? -.06 : 0), sal = arred(base * q * PAPEIS[papel][2]);
    return { sal, luvas: Math.max(arred(this.valor(j) * .06), de ? 0 : this.pedido(C, j, null)), bonus: GOLS_ANO[j.pos] >= 5 ? arred(sal * (j.pos === 'ATA' ? .012 : .008)) : 0, anos: j.idade <= 27 ? 4 : j.idade <= 30 ? 3 : j.idade <= 33 ? 2 : 1, multa: arred(this.valor(j) * 2.5), papel };
  },
  proporJogador(C, h, id, o) { // o = { sal, luvas, bonus, anos, multa, papel }
    const n = C.negs && C.negs[id]; if (!n || n.etapa !== 'jogador') return { res: 'erro', msg: 'Primeiro acerte com o clube.' }; const j = this.jogador(C, id), para = this.time(C, n.para), P = this.pedidoJogador(C, n), fala = (q, s) => n.msgs.push([q, s]);
    const x = { sal: Math.max(1, Math.round(+o.sal || 0)), luvas: Math.max(0, Math.round(+o.luvas || 0)), bonus: Math.max(0, Math.round(+o.bonus || 0)), anos: M.clamp(Math.round(+o.anos || P.anos), 1, 5), multa: Math.max(0, Math.round(+o.multa || 0)), papel: PAPEIS[o.papel] ? o.papel : P.papel };
    fala('voce', `${this.dinheiro(x.sal)} por temporada, ${x.anos} ano${x.anos > 1 ? 's' : ''}, luvas de ${this.dinheiro(x.luvas)}${x.bonus ? `, ${this.dinheiro(x.bonus)} por gol` : ''}, multa de ${x.multa ? this.dinheiro(x.multa) : 'nenhuma'}, papel: ${PAPEIS[x.papel][1].toLowerCase()}.`);
    const dif = ORDEM_P.indexOf(x.papel) - ORDEM_P.indexOf(P.papel), precisa = dif > 0 ? 1 + .12 * dif : 1 - .04 * -dif;
    let r = Math.min(2.5, x.sal / P.sal) * .75 + (P.luvas ? Math.min(1.5, x.luvas / P.luvas) : 1) * .15 + (P.bonus ? Math.min(1.5, x.bonus / P.bonus) : 1) * .1;
    if (x.anos < P.anos - 1) r -= .05; else if (j.idade >= 30 && x.anos > P.anos) r += .03; if (x.multa && x.multa < P.multa * .7) r += .04; else if (!x.multa || x.multa > P.multa * 1.5) r -= .06; r /= precisa;
    const caixa = (n.acordo && n.acordo.valor ? Math.ceil(n.acordo.valor / n.acordo.parcelas) : 0) + x.luvas; if (para.caixa < caixa) return { res: 'erro', msg: `O caixa não cobre ${n.acordo && n.acordo.valor ? 'a transferência mais as luvas' : 'as luvas'} (${this.dinheiro(caixa)}).` };
    if (r >= .99) { n.prometeu = dif < 0; n.termos = x; fala('ele', `Negócio fechado! ${dif < 0 ? 'Gostei de saber que vou ter mais espaço do que eu imaginava.' : 'Estou feliz de vir.'}`); return { res: 'aceita', msg: `${j.nome} aceitou!`, ...this.fecharCompra(C, n) }; }
    n.pacJ -= r >= .85 ? 20 : 35; if (n.pacJ <= 0) { n.etapa = 'encerrada'; n.volta = C.data + 6; const msg = `${j.nome} se sentiu desvalorizado e desistiu do negócio.`; fala('ele', msg); return { res: 'encerrada', msg }; }
    n.contraJ = { ...x, sal: arred(P.sal * Math.max(x.sal / P.sal * 1.03, (precisa * 1.03 - .25 - (x.anos < P.anos - 1 ? -.05 : j.idade >= 30 && x.anos > P.anos ? .03 : 0)) / .75)), luvas: Math.max(x.luvas, P.luvas), bonus: Math.max(x.bonus, P.bonus), multa: x.multa && x.multa < P.multa * .7 ? x.multa : P.multa };
    const msg = dif > 0 ? `Como ${PAPEIS[x.papel][1].toLowerCase()}, só venho por ${this.dinheiro(n.contraJ.sal)} por temporada. Eu esperava ser ${PAPEIS[P.papel][1].toLowerCase()}.` : `Quero ${this.dinheiro(n.contraJ.sal)} por temporada e ${this.dinheiro(n.contraJ.luvas)} de luvas.`; fala('ele', msg); return { res: r >= .85 ? 'contra' : 'recusa', msg, contra: n.contraJ };
  },
  aplicarContrato(C, j, x) { // salário fixo vira o multiplicador que o resto do jogo já usa
    delete j.sal; const b = this.salario(j); j.sal = Math.round(x.sal / Math.max(1, b) * 100) / 100; j.fim = C.temporada + x.anos - (C.data < (C.calendario || []).length / 2 ? 1 : 0); if (j.fim < C.temporada) j.fim = C.temporada;
    j.papel = x.papel; if (x.bonus) j.bonusGol = x.bonus; if (x.multa) j.multa = x.multa;
  },
  fecharCompra(C, n) {
    const j = this.jogador(C, n.id), para = this.time(C, n.para), de = n.de && this.time(C, n.de), a = n.acordo || { valor: 0, parcelas: 1 }, x = n.termos, prim = a.valor ? Math.ceil(a.valor / a.parcelas) : 0;
    this.transferir(C, j.id, para.id, prim);
    for (let i = 1; i < a.parcelas; i++) (C.parcelas = C.parcelas || []).push({ pag: para.id, rec: de ? de.id : null, valor: Math.round((a.valor - prim) / (a.parcelas - 1)), t: C.temporada + i, nome: j.nome });
    if (a.troca && de) { const tj = this.jogador(C, a.troca); if (tj && this.clubeDe(C, a.troca) === para) { this.transferir(C, a.troca, de.id, 0); this.noticia(C, '🔁', `${tj.nome} vai para o ${de.nome} como parte da troca.`, 'clube'); } }
    if (a.revenda && de) j.revenda = { clube: de.id, pct: a.revenda };
    this.aplicarContrato(C, j, x); if (x.luvas) this.lancar(para, 'Luvas', -x.luvas); j.moral = n.prometeu ? 88 : 80; delete C.negs[n.id];
    this.noticia(C, '✍️', `${para.nome} acerta com ${j.nome}: ${a.valor ? this.dinheiro(a.valor) + (a.parcelas > 1 ? ` em ${a.parcelas} parcelas` : '') : 'sem custo de transferência'}, contrato até ${raiz.WFM.ANOS ? raiz.WFM.ANOS.primeiro + j.fim - 1 : j.fim}, papel: ${PAPEIS[x.papel][1].toLowerCase()}.`, 'clube');
    return { fechou: true, j, t: para, de, valor: a.valor };
  },
  fecharEmprestimo(C, n) {
    const j = this.jogador(C, n.id), para = this.time(C, n.para), de = this.time(C, n.de), a = n.acordo;
    this.transferir(C, j.id, para.id, 0); if (a.taxa) { this.lancar(para, 'Empréstimos', -a.taxa); this.lancar(de, 'Empréstimos', a.taxa); }
    j.emprestimo = { de: de.id, ate: C.temporada, opcao: a.opcao || 0, pct: a.salario }; j.sal = Math.round(a.salario) / 100; j.fim = C.temporada; j.moral = 78; delete C.negs[n.id];
    this.noticia(C, '🔄', `${j.nome} chega emprestado do ${de.nome} até o fim da temporada${a.opcao ? `, com opção de compra por ${this.dinheiro(a.opcao)}` : ''}.`, 'clube');
    return { fechou: true, emprestimo: true, j, t: para, de, valor: a.taxa };
  },
  exercerOpcao(C, h, id) {
    const t = this.time(C, h.clube), j = t && t.jogadores.find(x => x.id === id); if (!j || !j.emprestimo) return 'Ele não está emprestado com você.'; const e = j.emprestimo; if (!e.opcao) return 'Este empréstimo não tem opção de compra.'; if (t.caixa < e.opcao) return `O caixa não cobre a opção de compra (${this.dinheiro(e.opcao)}).`;
    const de = this.time(C, e.de); this.lancar(t, 'Contratações', -e.opcao); if (de) this.lancar(de, 'Vendas', e.opcao); delete j.emprestimo; j.sal = 1; j.fim = C.temporada + 3; this.noticia(C, '✅', `${t.nome} usa a opção de compra e fica com ${j.nome} por ${this.dinheiro(e.opcao)}.`, 'clube'); return null;
  },
  emprestados(C, h) { const t = h && h.clube && this.time(C, h.clube); return t ? t.jogadores.filter(j => j.emprestimo) : []; },
  devolverEmprestimos(C) {
    C.humanos.forEach(h => { if (!h.clube) return; const t = this.time(C, h.clube); for (const j of t.jogadores.filter(x => x.emprestimo && x.emprestimo.ate <= C.temporada)) { const de = this.time(C, j.emprestimo.de); this.transferir(C, j.id, de ? de.id : null, 0); this.noticia(C, '↩️', `Fim do empréstimo: ${j.nome} volta para o ${de ? de.nome : 'antigo clube'}.`, 'clube'); } });
  },

  // ---------- vender: contraproposta ao clube que fez a oferta ----------
  contraVenda(C, h, pid, valor) {
    const p = C.propostas.find(x => x.id === pid); if (!p) return { res: 'erro', msg: 'Esta proposta já não vale.' }; if (this.humano(C, p.para)) return { res: 'erro', msg: 'Combine o valor direto com o outro técnico.' };
    const b = this.time(C, p.para); valor = Math.round(+valor || 0); if (!(valor > 0)) return { res: 'erro', msg: 'Informe um valor.' };
    if (p.max === undefined) p.max = arred(p.valor * this.rng(C, 'maxVenda', pid).entre(1.08, 1.4)); if (p.pac === undefined) p.pac = 100;
    if (valor <= p.max) { p.valor = Math.max(p.valor, valor); const m = this.responder(C, pid, 'aceitar'); return { res: C.propostas.includes(p) ? 'erro' : 'aceita', msg: C.propostas.includes(p) ? m : `O ${b.nome} topou! ${m}` }; }
    p.pac -= valor <= p.max * 1.2 ? 35 : 55; if (p.pac <= 0) { C.propostas = C.propostas.filter(x => x !== p); return { res: 'encerrada', msg: `O ${b.nome} achou caro demais e desistiu do negócio.` }; }
    if (valor <= p.max * 1.2) { p.valor = Math.max(p.valor, arred((p.valor + p.max) / 2)); return { res: 'contra', msg: `O ${b.nome} sobe para ${this.dinheiro(p.valor)}. Mais do que isso, difícil.` }; }
    return { res: 'recusa', msg: `O ${b.nome} achou um absurdo. A oferta continua em ${this.dinheiro(p.valor)}.` };
  },

  // ---------- busca com filtros ----------
  buscarJogadores(C, h, f) { // f = { pos, idadeMin, idadeMax, precoMax, geralMin, potMin, nac, livres, fimContrato, ordem, pag, por }
    f = f || {}; const t = h && h.clube ? this.time(C, h.clube) : null, aberta = this.janela(C), FUT = raiz.WFM.FUT, nac = (j, c) => FUT ? FUT.nac(j, c) : j.nac || (c && c.pais) || 'Brasil';
    let v = C.livres.map(j => ({ j, c: null })); if (!f.livres) C.times.forEach(c => { if (c !== t && !this.humano(C, c.id)) c.jogadores.forEach(j => { if (!j.eu) v.push({ j, c }); }); });
    v = v.filter(({ j, c }) => (!f.pos || j.pos === f.pos) && j.idade >= (+f.idadeMin || 0) && j.idade <= (+f.idadeMax || 99) && (!f.geralMin || M.geral(j) >= +f.geralMin) && (!f.potMin || Math.max(j.pot || 0, M.geral(j)) >= +f.potMin) && (!f.fimContrato || (c && this.fimDe(C, j) <= C.temporada)));
    if (f.nac) v = v.filter(({ j, c }) => nac(j, c) === f.nac);
    if (f.vem && t) v = v.filter(({ j, c }) => this.querVir(C, j, c, t));
    v = v.map(x => ({ ...x, g: M.geral(x.j), pot: Math.max(x.j.pot || 0, M.geral(x.j)), preco: x.c ? this.pedido(C, x.j, x.c) : this.pedido(C, x.j, null), fim: x.c ? this.fimDe(C, x.j) : null, fecha: !!x.c && !aberta }));
    if (f.precoMax !== undefined && f.precoMax !== '' && f.precoMax !== null) v = v.filter(x => x.preco <= +f.precoMax);
    const o = f.ordem || 'geral'; v.sort((a, b) => o === 'preco' ? a.preco - b.preco || b.g - a.g : o === 'idade' ? a.j.idade - b.j.idade || b.g - a.g : o === 'pot' ? b.pot - a.pot || b.g - a.g : b.g - a.g || a.preco - b.preco);
    const por = f.por || 24, pag = Math.max(0, Math.min(Math.floor((v.length - 1) / por), +f.pag || 0)); return { total: v.length, pag, paginas: Math.max(1, Math.ceil(v.length / por)), itens: v.slice(pag * por, pag * por + por) };
  },
  nacoesDoMercado(C) { const FUT = raiz.WFM.FUT, s = new Map(); C.times.forEach(c => { if (!c.selecao) s.set(c.pais || 'Brasil', 1); }); C.livres.forEach(j => j.nac && s.set(j.nac, 1)); return [...s.keys()].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR')); },

  // ---------- temporada: empréstimos voltam, parcelas vencem e chegam mais jogadores livres ----------
  novaTemporada(C) {
    if (C.times && C.calendario) this.devolverEmprestimos(C); const r = antes.novaTemporada.call(this, C); if (C.soCopa) return r;
    C.negs = {}; C.tvMercado = null; const rng = this.rng(C, 'livres+'), pais = Object.keys(D.POOLS || {}).length ? Object.keys(D.POOLS) : ['Brasil'];
    (C.parcelas || []).filter(p => p.t <= C.temporada).forEach(p => { const a = this.time(C, p.pag), b = p.rec && this.time(C, p.rec); if (a) this.lancar(a, 'Parcelas de compras', -p.valor); if (b) this.lancar(b, 'Parcelas de vendas', p.valor); if (a && this.humano(C, a.id)) this.noticia(C, '💳', `Parcela da compra de ${p.nome}: ${this.dinheiro(p.valor)}.`, 'clube'); }); C.parcelas = (C.parcelas || []).filter(p => p.t > C.temporada);
    const pos = ['GOL', 'ZAG', 'ZAG', 'LAT', 'LAT', 'MEI', 'MEI', 'MEI', 'ATA', 'ATA'];
    for (let i = 0; i < 72; i++) { const p = i % 5 ? rng.item(pais) : 'Brasil', j = D.criarJogador(this.novoId(C), pos[i % pos.length], 48 + rng.int(i % 3 ? 22 : 30), i % 4 ? 20 + rng.int(14) : 17 + rng.int(4), rng, p); j.nac = p; C.livres.push(j); }
    this.mudou(C); return r;
  },
  // bônus por gol: pago a cada gol de quem tem a cláusula
  registrar(C, jogo, partida, disputa) {
    const ja = !!jogo.res, r = antes.registrar.call(this, C, jogo, partida, disputa); if (ja || !partida || !partida.eventos) return r;
    for (const L of ['CASA', 'FORA']) { const t = this.time(C, jogo[L.toLowerCase()]); if (!t || t.selecao || !this.humano(C, t.id)) continue; partida.eventos.forEach(e => { if (e.tipo !== 'GOL' || e.time !== L || !e.autor) return; const j = t.jogadores.find(x => x.id === e.autor); if (j && j.bonusGol) this.lancar(t, 'Bônus por gol', -j.bonusGol); }); }
    return r;
  },
  // papel prometido: quem veio para ser titular e não joga reclama
  vidaDaData(C, c) {
    const r = antes.vidaDaData ? antes.vidaDaData.call(this, C, c) : undefined; if (C.data % 6 !== 5) return r;
    C.humanos.forEach(h => { if (!h.clube) return; const t = this.time(C, h.clube), mx = Math.max(1, ...t.jogadores.map(j => j.jogos || 0)); if (mx < 4) return; t.jogadores.forEach(j => { if ((j.papel === 'estrela' || j.papel === 'titular') && (j.jogos || 0) < mx * .5) { j.moral = M.clamp(j.moral - 6, 20, 100); this.noticia(C, '😤', `${j.nome} reclama: veio para ser ${PAPEIS[j.papel][1].toLowerCase()} e quase não joga.`, 'clube'); } }); });
    return r;
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
