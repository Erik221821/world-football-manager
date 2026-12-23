/* MORAL DO JOGADOR E EMPRESÁRIO: só clube que a sua moral alcança faz proposta; o empresário aconselha, negocia e bate na porta dos clubes.
   A moral usa a mesma régua dos técnicos (exige). Sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, NV = D.NIVEL_DIV, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10;
const antes = {}; for (const k of ['nascerEu', 'registrar', 'encerrar', 'aceitarEu', 'validarEu']) antes[k] = K[k];
const AGENTES = { // nego = quanto melhora os valores; cont = quantos clubes conhece; com = a parte dele
  // rep = reputação (0 a 100); prop = quanto ele liga com proposta; foco = onde tem contatos; multa = quanto do seu salário custa sair do contrato dele;
  // anos = tempo de contrato; esc = chance de escândalo; patro = a mais nos patrocínios. Todos inventados.
  familia: { nome: 'Tio Nando', ico: '👨‍👦', txt: 'É da família e não cobra nada. Conhece pouca gente.', nego: 0, cont: .8, com: 0, moral: 0, idade: 52, pele: 2, rep: 10, prop: .6, multa: 0, anos: 1, esc: 0, patro: 0 },
  zeca: { nome: 'Zeca Bicudo', ico: '🧢', txt: 'Barato e esforçado, mas fraco: quase ninguém atende o telefone dele.', nego: .02, cont: .9, com: .02, moral: 0, idade: 58, pele: 1, rep: 18, prop: .8, multa: .02, anos: 1, esc: .4, patro: 0 },
  chicao: { nome: 'Chicão Terra', ico: '🏟️', txt: 'Conhece todo clube do Brasil, da série A ao interior.', nego: .08, cont: 1.3, com: .06, moral: 10, idade: 50, pele: 3, rep: 50, prop: 1.2, foco: 'brasil', multa: .08, anos: 2, esc: .3, patro: 0 },
  marta: { nome: 'Marcos Siqueira', ico: '📋', txt: 'Pensa primeiro em você jogar e crescer.', nego: .06, cont: 1.2, com: .05, moral: 20, idade: 44, pele: 1, rep: 45, prop: 1, multa: .1, anos: 2, esc: .1, patro: 0 },
  lucia: { nome: 'Lúcia Brandão', ico: '📣', txt: 'Especialista em patrocínio: as marcas pagam mais e ela vive fechando publicidade.', nego: .08, cont: 1.1, com: .09, moral: 22, idade: 41, pele: 0, rep: 55, prop: .9, multa: .12, anos: 2, esc: .2, patro: .35 },
  samir: { nome: 'Samir Duarte', ico: '🏜️', txt: 'Tem contatos na Arábia e na Ásia: muito dinheiro, menos holofote.', nego: .16, cont: 1.5, com: .11, moral: 28, idade: 46, pele: 2, rep: 60, prop: 1.3, foco: 'arabia', multa: .15, anos: 2, esc: .3, patro: .05, grana: 1 },
  rick: { nome: 'Rick Vasconcelos', ico: '🤑', txt: 'Arranca dinheiro de todo mundo e adora uma transferência.', nego: .2, cont: 1.7, com: .12, moral: 32, idade: 39, pele: 0, grana: 1, rep: 60, prop: 1.4, multa: .25, anos: 3, esc: .6, patro: .05 },
  ingrid: { nome: 'Ingrid Valberg', ico: '✈️', txt: 'Especialista em Europa: liga, viaja e abre portas nas grandes ligas.', nego: .12, cont: 1.9, com: .1, moral: 40, idade: 45, pele: 0, rep: 78, prop: 1.3, foco: 'europa', multa: .2, anos: 3, esc: .15, patro: .05 },
  helena: { nome: 'Hélio Prado', ico: '🌍', txt: 'Tem o telefone dos gigantes do mundo.', nego: .15, cont: 2.1, com: .1, moral: 50, idade: 48, pele: 3, rep: 85, prop: 1.3, multa: .3, anos: 3, esc: .15, patro: .1 },
  valdemar: { nome: 'Valdemar Cifrão', ico: '💎', txt: 'O mais famoso e o mais caro. Consegue tudo, mas vive nas manchetes.', nego: .25, cont: 2.4, com: .18, moral: 62, idade: 55, pele: 1, rep: 95, prop: 1.7, multa: .4, anos: 3, esc: .7, patro: .15, grana: 1 }
};
const FOCO = { brasil: ['⚽ Clubes do Brasil', ['Brasil']], europa: ['✈️ Europa', ['Inglaterra', 'Espanha', 'Itália', 'Alemanha', 'França', 'Portugal', 'Holanda', 'Turquia']], arabia: ['🏜️ Arábia e Ásia', ['Arábia Saudita', 'Outros países']] };
const BT = raiz.WFM.Textos || { lista: (k, r) => r, um: (C, k, r) => r }; // variações das frases: lib/textos-dados.js
const ESCANDALOS = BT.lista('empresario.escandalo', ['foi flagrado numa festa com dirigentes de um clube rival', 'está sendo investigado por cobrar comissão escondida', 'brigou ao vivo com um apresentador de TV', 'vazou áudios falando mal de jogadores', 'foi acusado de prometer o mesmo jogador para dois clubes']);
Object.assign(K.EVENTOS_EU, {
  vazar: { ico: '💼', ag: 1, txt: 'Seu empresário quer contar para a imprensa que um clube maior perguntou por você.', ops: [['Deixar vazar', 'Só se fala nisso. O técnico não gostou.', { fama: 4, conf: -4, torcida: -2 }], ['Ficar em silêncio', 'O clube agradeceu a discrição.', { conf: 4 }]] },
  aumento: { ico: '💼', ag: 1, txt: 'Seu empresário acha que você merece um bônus e quer falar com a diretoria.', ops: [['Pode pedir', 'A diretoria pagou um bônus.', { din: .12 }, .55, 'A diretoria disse não e ficou incomodada.', { conf: -4 }], ['Agora não', 'Você preferiu esperar a hora certa.', { conf: 2 }]] },
  folga: { ico: '💼', ag: 1, txt: 'Seu empresário marcou uma viagem de um dia para gravar com uma marca.', ops: [['Viajar e gravar', 'Deu certo, mas a viagem cansou.', { din: .15, fama: 4, cond: -12 }], ['Ficar e treinar', 'O técnico viu você no campo.', { conf: 3, xp: 25 }]] },
  entrevista: { ico: '💼', ag: 1, txt: 'Um grande programa quer você ao vivo. Seu empresário pergunta o que você vai dizer sobre o futuro.', ops: [['“Meu sonho é jogar em um gigante.”', 'Os gigantes ouviram. A torcida daqui também.', { fama: 5, torcida: -6 }], ['“Estou feliz aqui.”', 'A torcida cantou o seu nome.', { torcida: 6, conf: 2 }]] }
});
const quanto = (sab, e) => Object.entries(e || {}).reduce((s, [k, v]) => s + v * (sab[k] || 0), 0);
Object.assign(K, {
  AGENTES_EU: AGENTES,
  // ---------- moral ----------
  moralEu(C) { const e = C.eu; if (e.rep === undefined) e.rep = e.temporadas.length || e.carreira.jogos > 15 ? Math.round(Math.max(12, this.exige(this.meuClube(C)), e.fama * .7)) : 12; return e.rep; }, // quem já jogava começa com a moral do clube em que está
  mudaMoralEu(C, v) { const e = C.eu, r = this.moralEu(C), t = this.meuClube(C); v *= v < 0 ? lim(r / 25, .25, 1) : lim(1 - (r - this.exige(t) - 24) / 36, .18, 1); e.rep = r1(lim(r + v, 0, 100)); return e.rep; },
  clubeAceitaEu(C, t) { return this.exige(t) <= this.moralEu(C) + 1; },
  nascerEu(C, o, id) { const e = antes.nascerEu.call(this, C, o, id); e.rep = 12; e.ag = 'familia'; return e; },
  registrar(C, jogo, partida, disputa) {
    const novo = C.eu && !jogo.res, M0 = []; if (novo) this.cadaEu(C, () => M0.push(this.moralEu(C))); const r = antes.registrar.call(this, C, jogo, partida, disputa); if (novo) this.cadaEu(C, (e, i) => this.moralDoJogo(C, jogo, M0[i])); return r;
  },
  moralDoJogo(C, jogo, antesM) {
    const u = C.eu.ult; if (!u || u.jogo !== jogo.id) return;
    const am = raiz.WFM.COMPETICOES[jogo.comp], peso = (am && am.amistoso ? .4 : 1) * (u.sel ? 1.4 : 1) * this.ritmoEu(C); if (u.jogou) { const lado = jogo.casa === C.eu.clube || u.sel && jogo.casa === C.eu.sel.id ? 'CASA' : 'FORA'; this.mudaMoralEu(C, ((u.nota - 6.35) * .62 + u.gols * .24 + u.assist * .16 + u.mvp * .4 + (jogo.res.vencedor === lado ? .1 : 0)) * peso); }
    u.rep = r1(C.eu.rep - antesM); const a = this.tituloMoral(antesM), b = this.tituloMoral(C.eu.rep); if (a !== b && C.eu.rep > antesM && !C.eu.marco) C.eu.marco = { ico: '📈', tit: `Moral nova: ${b}`, txt: 'Clubes maiores já aceitam conversar com o seu empresário.' };
  },
  encerrar(C) { const r = antes.encerrar.call(this, C); this.cadaEu(C, () => { const x = C.eu.temporadas[0]; this.mudaMoralEu(C, x.tit.length * 4 + x.pr.length * 4 + (x.metas - 1) * 1.5 + (x.jogos >= 10 ? (x.nota - 6.5) * 4 : -2)); }); return r; },
  // ---------- propostas que cabem na sua moral ----------
  gerarPropostas(C, forca) {
    const e = C.eu, j = this.eu(C), t = this.meuClube(C), g = M.geral(j), r = this.rng(C, 'propEu', C.data, forca || 0, ...(C.eu.id && C.eu.id !== 'eu_1' ? [C.eu.id] : [])), alvo = g + lim(e.fama / 18, 0, 4) + (j.forma - 50) * .04, livres = C.times.filter(x => x !== t && !D.LIGAS[x.div].convidados && !this.reserva(x)), perto = livres.filter(x => Math.abs(this.nivel(x) - alvo - 1) <= (forca ? 6 : 4) && (forca || NV[x.div] >= NV[t.div] - 2)); let v = perto.filter(x => this.clubeAceitaEu(C, x));
    const sonho = perto.filter(x => !this.clubeAceitaEu(C, x)).sort((a, b) => this.exige(a) - this.exige(b))[0]; if (sonho && !forca) { e.sonda = { clube: sonho.id, d: C.data }; } if (!v.length && forca) v = livres.filter(x => this.clubeAceitaEu(C, x) && this.nivel(x) <= g + 3).sort((a, b) => this.nivel(b) - this.nivel(a)).slice(0, 8); if (!v.length) return;
    for (let i = Math.min(3 - e.propostas.length, forca ? 3 : 1); i > 0; i--) this.proporEu(C, r.item(v), r);
  },
  proporEu(C, b, r) {
    const e = C.eu, j = this.eu(C); if (e.propostas.some(p => p.clube === b.id)) return false; const dif = M.geral(j) - this.nivel(b), sal = Math.round(this.salarioEu(C, j, b) * r.entre(.95, 1.3));
    e.propostas.push({ clube: b.id, sal, anos: 2 + r.int(3), papel: dif >= 0 ? 'Titular' : dif >= -3 ? 'Disputa por vaga' : 'Aposta para o futuro', luvas: Math.round(sal * r.entre(.15, .4) * (1 + this.agente(C).nego)), vence: C.data + 6, pediu: 0 }); this.noticia(C, '✈️', BT.um(C, 'empresario.noticia', `${b.nome} faz proposta por ${j.nome}.`, { b: b.nome, j: j.nome }), 'mercado'); return true;
  },
  oferecerEu(C, id) { // o empresário bate na porta de um clube que você escolheu
    const e = C.eu, b = this.time(C, id), A = this.agente(C); if (!b || b.id === e.clube) return 'Escolha outro clube.'; if (!this.podeSairEu(C)) return `${A.nome}: “A janela está fechada. Espere ela abrir.”`; if (!this.clubeAceitaEu(C, b)) return `${A.nome}: “O ${b.nome} quer moral ${this.exige(b)}. A sua é ${Math.round(this.moralEu(C))}. Jogue bem e eu ligo de novo.”`;
    const d = C.temporada * 1000 + C.data; if (e.bateu !== undefined && d - e.bateu < 3 && d >= e.bateu) return `${A.nome}: “Acabei de ligar para um clube. Espere algumas datas.”`; if (e.propostas.length >= 3) return 'Você já tem três propostas na mesa. Decida primeiro.'; e.bateu = d; const r = this.rng(C, 'porta', id, C.data, ...(C.eu.id && C.eu.id !== 'eu_1' ? [C.eu.id] : [])), g = M.geral(this.eu(C));
    if (r.chance(lim(.42 + (g - this.nivel(b) + 2) * .09 + (A.cont - 1) * .14, .05, .95)) && this.proporEu(C, b, r)) return null; return `${A.nome}: “${BT.um(C, 'empresario.nega', `O ${b.nome} agradeceu, mas não quer você agora.`, { b: b.nome })}”`;
  },
  aceitarEu(C, i) { const p = C.eu.propostas[i], t = antes.aceitarEu.call(this, C, i); if (t && p) { const c = this.agente(C).com; C.eu.din -= Math.round(p.luvas * c); } return t; },
  // ---------- empresário ----------
  agente(C) { const e = C.eu; if (!AGENTES[e.ag]) e.ag = e.compras.empresario ? 'rick' : 'familia'; const A = AGENTES[e.ag]; return typeof e.agCom === 'number' ? { ...A, com: e.agCom } : A; },
  trocarAgente(C, k) { const A = AGENTES[k], e = C.eu; if (!A) return 'Empresário desconhecido.'; if (e.ag === k) return 'Ele já trabalha com você.'; if (this.moralEu(C) < A.moral) return `${A.nome} só trabalha com quem tem moral ${A.moral}. A sua é ${Math.round(e.rep)}.`; e.ag = k; this.noticia(C, '💼', `${this.eu(C).nome} tem novo empresário: ${A.nome}.`, 'clube'); return null; },
  conselhoProposta(C, p) { // o que fazer com a proposta
    const e = C.eu, A = this.agente(C), b = this.time(C, p.clube), t = this.meuClube(C), dn = this.nivel(b) - this.nivel(t), ds = p.sal / Math.max(1, e.contrato.sal), pr = []; let n = { Titular: 2, 'Disputa por vaga': .6, 'Aposta para o futuro': -1.6 }[p.papel] + lim(dn, -6, 8) * .34 + Math.log2(ds) * (A.grana ? 2.6 : 1.1) + (e.semClube ? 1.5 : 0); if (t.rival === b.id) n -= 1.2; if (this.eu(C).idade <= 21 && p.papel === 'Aposta para o futuro') n -= .7;
    if (dn >= 2) pr.push('é um clube maior que o seu'); else if (dn <= -2) pr.push('é um clube menor que o seu'); if (p.papel === 'Titular') pr.push('você chega para jogar'); else if (p.papel !== 'Disputa por vaga') pr.push('você vai ver muito jogo do banco'); if (ds >= 1.25) pr.push('o salário sobe bem'); else if (ds < .95) pr.push('o salário cai'); if (t.rival === b.id) pr.push('é o maior rival daqui'); const motivo = pr.length ? pr.slice(0, 3).join(', ').replace(/, ([^,]*)$/, ' e $1') : 'não muda muita coisa';
    return n >= 1.4 ? { v: 'aceitar', tom: 'bom', txt: `Aceite: ${motivo}.` } : n >= .2 && !p.pediu ? { v: 'mais', tom: '', txt: `Dá para conversar: ${motivo}. Peça mais antes de assinar.` } : n >= .2 ? { v: 'pensar', tom: '', txt: `Você decide: ${motivo}.` } : { v: 'recusar', tom: 'ruim', txt: `Eu recusaria: ${motivo}.` };
  },
  conselhoRenovar(C) { const e = C.eu, t = this.meuClube(C), g = M.geral(this.eu(C)), p = this.propostaRenovar(C); if (!p.quer) return { v: 'sair', tom: 'ruim', txt: 'O clube não quer renovar. Vamos achar outro lugar.' }; return this.moralEu(C) >= this.exige(t) + 14 && g >= this.nivel(t) + 2 ? { v: 'esperar', tom: '', txt: 'Você já ficou maior que este clube. Eu esperaria uma proposta melhor.' } : { v: 'renovar', tom: 'bom', txt: e.conf >= 55 ? 'Renove. O técnico conta com você e aqui você joga.' : 'Renove por segurança. Ficar sem contrato é pior.' }; },
  conselhoEvento(C) { // qual resposta ele escolheria
    const e = C.eu, x = e.evento && K.EVENTOS_EU[e.evento], j = this.eu(C), A = this.agente(C); if (!x) return null; const sab = { conf: e.conf < 45 ? 1.5 : 1, torcida: .5, fama: A.grana ? 1 : .6, moral: j.moral < 55 ? 1 : .35, cond: j.cond < 65 ? .7 : .25, forma: .45, xp: .09, din: A.grana ? 60 : 22, lesao: -14 }, v = x.ops.map(o => { const p = o[3] === undefined ? 1 : o[3]; return quanto(sab, o[2]) * p + quanto(sab, o[5]) * (1 - p); }), i = v.indexOf(Math.max(...v)); return { i, txt: BT.um(C, 'empresario.escolha', `Eu escolheria “${x.ops[i][0].replace(/[“”]/g, '')}”.`, { o: x.ops[i][0].replace(/[“”]/g, '') }) };
  },
  conselhoTreino(C) { const j = this.eu(C), T = K.TREINOS_EU, P = D.PRINCIPAIS[j.pos]; if (j.cond < 62 || j.lesao) return 'descanso'; return Object.keys(T).filter(k => T[k].a.length).map(k => [k, T[k].a.reduce((s, a) => s + (P.includes(a) ? 92 - j.attr[a] : 0), 0) / T[k].a.length - (j.cond < 75 ? T[k].cansa : 0)]).sort((a, b) => b[1] - a[1])[0][0]; },
  proximoDegrau(C) { const r = this.moralEu(C), g = M.geral(this.eu(C)), v = C.times.filter(t => !D.LIGAS[t.div].convidados && !this.reserva(t) && t.id !== C.eu.clube && this.exige(t) > r + 1 && this.nivel(t) <= g + 9).sort((a, b) => this.exige(a) - this.exige(b)); return v[0] || null; }, // o próximo clube maior e quanto falta
  conselhos(C) { // até três recados, do mais urgente ao menos
    const e = C.eu, j = this.eu(C), t = this.meuClube(C), v = [], resta = e.contrato.fim - C.temporada, ul = e.hist.slice(0, 5), jogou = ul.filter(u => u.jogou).length, S = e.sonda && this.time(C, e.sonda.clube);
    if (e.propostas.length) v.push(['contrato', `Tem ${e.propostas.length > 1 ? e.propostas.length + ' propostas' : 'proposta'} na mesa. ${this.conselhoProposta(C, e.propostas[0]).txt}`]); if (resta <= 0 || e.semClube) v.push(['contrato', `Seu contrato está acabando. ${this.conselhoRenovar(C).txt}`]);
    if (ul.length >= 4 && jogou < 2) v.push(['clubes', BT.um(C, 'empresario.banco', 'Você quase não joga. Vamos procurar um clube onde você seja titular.')]); if (e.pts >= 5) v.push(['atleta', BT.um(C, 'empresario.pontos', `Use os seus ${e.pts} pontos de evolução antes do próximo jogo.`, { p: e.pts })]); if (this.ofertasPatroEu(C).length) v.push(['vida', BT.um(C, 'empresario.patro', 'Tem marca querendo patrocinar você. É dinheiro fácil.')]);
    if (S && !this.clubeAceitaEu(C, S) && v.length < 3) v.push(['clubes', `O ${S.nome} perguntou por você, mas quer moral ${this.exige(S)}. A sua é ${Math.round(this.moralEu(C))}. Notas altas resolvem.`]); else if (v.length < 2) { const p = this.proximoDegrau(C); if (p) v.push(['clubes', `Faltam ${Math.ceil(this.exige(p) - this.moralEu(C))} de moral para o ${p.nome} aceitar conversar.`]); }
    if (j.cond < 60 && v.length < 3) v.push([null, BT.um(C, 'empresario.cansado', 'Você está cansado. Hoje o melhor treino é descansar.')]); if (!v.length) v.push([null, BT.um(C, 'empresario.tudoBem', `Está tudo no caminho certo no ${t.nome}. Continue jogando bem.`, { t: t.nome })]); return v.slice(0, 3);
  },
  validarEu(o, e) { if (!antes.validarEu.call(this, o, e)) return false; return (e.rep === undefined || typeof e.rep === 'number' && isFinite(e.rep)) && (e.ag === undefined || !!AGENTES[e.ag]); }
});

/* ---------- contrato com o empresário, ligações, renovação e escândalos ----------
   Campos novos em C.eu (nascem sozinhos): agC = { ini, fim } contrato dele; agCom = comissão renegociada; agEv = decisão esperando;
   agMsgs = últimas ligações. Saves antigos: o empresário de antes fica sem multa até a primeira renovação. */
const antes2 = {}; for (const k of ['antesDoJogo', 'trocarAgente', 'encerrar', 'ofertasPatroEu', 'nascerEu']) antes2[k] = K[k];
const ex = C => C.eu && C.eu.id && C.eu.id !== 'eu_1' ? [C.eu.id] : [];
const ligou = (C, ico, txt) => { const e = C.eu; e.agMsgs = [{ ico, txt, d: K.nomeData ? K.nomeData(C) : '' }].concat(e.agMsgs || []).slice(0, 6); };
const regiao = t => { const L = D.LIGAS[t.div]; return L ? L.pais : ''; };
Object.assign(K, {
  FOCO_AGENTE: FOCO,
  focoTxt(A) { return A.foco ? FOCO[A.foco][0] : A.patro >= .3 ? '📣 Patrocínios' : '🌐 Sem especialidade'; },
  multaAgente(C) { const e = C.eu, A = AGENTES[e.ag]; if (e.agEv && e.agEv.tipo === 'escandalo' && e.agEv.ag === e.ag) return 0; if (!A || !A.multa || !e.agC || e.agC.fim < C.temporada) return 0; return Math.max(1, Math.round(e.contrato.sal * A.multa * (e.agC.fim - C.temporada + 1))); },
  contratoAgente(C) { const e = C.eu; return e.agC && AGENTES[e.ag] && e.ag !== 'familia' ? { ...e.agC, ate: (raiz.WFM.ANOS ? raiz.WFM.ANOS.primeiro : 1) + e.agC.fim - 1 } : null; },
  nascerEu(C, o, id) { const e = antes2.nascerEu.call(this, C, o, id); e.agC = null; e.agEv = null; e.agMsgs = []; return e; },
  trocarAgente(C, k) {
    const e = C.eu, A = AGENTES[k]; if (!A || e.ag === k || this.moralEu(C) < A.moral) return antes2.trocarAgente.call(this, C, k);
    if (e.agEv && e.agEv.tipo === 'escandalo') e.agC = null; // escândalo: pode sair sem multa
    const multa = this.multaAgente(C); if (multa && e.din < multa) return `Para sair do contrato com ${AGENTES[e.ag].nome} você paga multa de ${this.dinheiro(multa)}. Faltam ${this.dinheiro(multa - e.din)}.`;
    const velho = AGENTES[e.ag], m = antes2.trocarAgente.call(this, C, k); if (m) return m; if (multa) { e.din -= multa; this.noticia(C, '💸', `${this.eu(C).nome} paga multa de ${this.dinheiro(multa)} para deixar ${velho.nome}.`, 'clube'); }
    e.agC = k === 'familia' ? null : { ini: C.temporada, fim: C.temporada + (A.anos || 1) - 1 }; delete e.agCom; e.agEv = null; ligou(C, A.ico, `${A.nome}: “${(fim => fim ? BT.um(C, 'empresario.contratado', `Pode deixar comigo. Contrato até o fim de ${fim.ate}.`, { a: fim.ate }) : 'Pode deixar comigo.')(this.contratoAgente(C))}”`); return null;
  },
  ofertasPatroEu(C) { const v = antes2.ofertasPatroEu.call(this, C), A = C.eu ? this.agente(C) : null; return A && A.patro ? v.map(o => ({ ...o, v: Math.round(o.v * (1 + A.patro)) })) : v; },
  antesDoJogo(C) {
    const r = antes2.antesDoJogo.call(this, C); if (!C.eu || C.fim) return r;
    this.cadaEu(C, e => { try { this.diaAgente(C); } catch (x) { if (typeof console !== 'undefined') console.error('empresário:', x); } void e; }); return r;
  },
  diaAgente(C) { // o empresário liga: proposta de clube da especialidade dele, publicidade ou um escândalo
    const e = C.eu, A = this.agente(C), j = this.eu(C), t = this.meuClube(C); if (!j || !t) return; const rg = this.rng(C, 'agDia', C.data, ...ex(C));
    if (this.janela(C) && !e.semClube && e.propostas.length < 3 && rg.chance(.035 * (A.prop || 1))) {
      const g = M.geral(j), quer = A.foco ? FOCO[A.foco][1] : null, v = C.times.filter(x => x !== t && !D.LIGAS[x.div].convidados && !this.reserva(x) && this.clubeAceitaEu(C, x) && Math.abs(this.nivel(x) - g - 1) <= 6 && (!quer || quer.includes(regiao(x))));
      if (v.length) { const b = rg.item(v); if (this.proporEu(C, b, rg)) { ligou(C, '📞', `${A.nome}: “${BT.um(C, 'empresario.proposta', `Consegui uma proposta do ${b.nome}! Está na mesa.`, { b: b.nome })}”`); if (!e.marco) e.marco = { ico: '📞', tit: `${A.nome} ligou`, txt: `O ${b.nome} fez uma proposta por você. Veja em Empresário e contrato.` }; } }
    }
    if (A.patro >= .3 && rg.chance(.03)) { const v = Math.max(1, Math.round(e.contrato.sal * .03 * (1 + e.fama / 40))); e.din += v; e.seg = Math.round((e.seg || 0) + 1500); ligou(C, '📣', `${A.nome}: “${BT.um(C, 'empresario.publicidade', `Fechei uma publicidade rápida para você: ${this.dinheiro(v)}.`, { v: this.dinheiro(v) })}”`); }
    if (!e.agEv && A.esc && rg.chance(A.esc * .006)) { const txt = rg.item(ESCANDALOS); e.agEv = { tipo: 'escandalo', ag: e.ag, txt }; ligou(C, '🚨', `Escândalo: ${A.nome} ${txt}.`); this.noticia(C, '🚨', `Escândalo: ${A.nome}, empresário de ${j.nome}, ${txt}.`, 'clube', 'Bastidores'); if (this.fofoca) this.fofoca(C, '🚨', 'Empresário em escândalo', `${A.nome} ${txt}.`, -2); }
  },
  encerrar(C) {
    const r = antes2.encerrar.call(this, C); this.cadaEu(C, e => { const A = AGENTES[e.ag]; if (!A || e.ag === 'familia') return; if (!e.agC) e.agC = { ini: C.temporada, fim: C.temporada }; // saves antigos: começa a contar agora
      if (e.agC.fim <= C.temporada && !e.agEv) { const com = Math.min(.25, Math.round(((typeof e.agCom === 'number' ? e.agCom : A.com) + (A.rep >= 70 ? .02 : .01)) * 100) / 100); e.agEv = { tipo: 'renova', ag: e.ag, com, anos: A.anos || 2 }; ligou(C, '🖊️', `${A.nome}: “Nosso contrato acabou. Quero renovar, ficando com ${Math.round(com * 100)}%.”`); } }); return r;
  },
  agenteEvento(C) { const e = C.eu, x = e.agEv; if (!x || x.ag !== e.ag) { e.agEv = null; return null; } const A = AGENTES[x.ag];
    return x.tipo === 'renova' ? { ...x, ico: '🖊️', tit: `${A.nome} quer renovar`, txt: `O contrato com ${A.nome} acabou. Ele quer mais ${x.anos} ano${x.anos > 1 ? 's' : ''} e ficar com ${Math.round(x.com * 100)}% do seu salário (hoje: ${Math.round(this.agente(C).com * 100)}%).`, ops: [['Renovar com ele', 'Ele continua cuidando da sua carreira.'], ['Não renovar', 'Volta o Tio Nando, que não cobra nada.']] }
      : { ...x, ico: '🚨', tit: `Escândalo com ${A.nome}`, txt: `${A.nome} ${x.txt}. A imprensa quer saber o que você vai fazer.`, ops: [['Defender e ficar com ele', 'A imagem cai um pouco, mas ele fica devendo uma.'], ['Demitir sem pagar multa', 'A torcida aprovou. Volta o Tio Nando.']] };
  },
  responderAgente(C, i) {
    const e = C.eu, x = this.agenteEvento(C); if (!x) return null; const A = AGENTES[x.ag]; e.agEv = null;
    if (x.tipo === 'renova') { if (i === 0) { e.agCom = x.com; e.agC = { ini: C.temporada, fim: C.temporada + x.anos - (C.fim ? 0 : 1) }; ligou(C, '🤝', `${A.nome}: “Fechado! Vamos longe.”`); return `${A.ico} ${A.nome} renovou por ${x.anos} ano${x.anos > 1 ? 's' : ''}.`; }
      e.ag = 'familia'; e.agC = null; delete e.agCom; return 'Você não renovou. O Tio Nando volta a cuidar da sua carreira.'; }
    if (i === 0) { e.conf = r1(lim(e.conf - 1, 0, 100)); if (this.fofoca) this.fofoca(C, '🛡️', 'Defendeu o empresário', `${this.eu(C).nome} saiu em defesa de ${A.nome}.`, -1); e.agCom = Math.max(0, Math.round((this.agente(C).com - .01) * 100) / 100); return `Você defendeu ${A.nome}. Agradecido, ele baixou a comissão em 1%.`; }
    e.ag = 'familia'; e.agC = null; delete e.agCom; e.torcida = r1(lim(e.torcida + 1, 0, 100)); this.noticia(C, '✂️', `${this.eu(C).nome} demite ${A.nome} depois do escândalo.`, 'clube'); return `Você demitiu ${A.nome} sem pagar multa.`;
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
