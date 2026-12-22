/* MORAL DO JOGADOR E EMPRESÁRIO: só clube que a sua moral alcança faz proposta; o empresário aconselha, negocia e bate na porta dos clubes.
   A moral usa a mesma régua dos técnicos (exige). Sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, NV = D.NIVEL_DIV, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10;
const antes = {}; for (const k of ['nascerEu', 'registrar', 'encerrar', 'aceitarEu', 'validarEu']) antes[k] = K[k];
const AGENTES = { // nego = quanto melhora os valores; cont = quantos clubes conhece; com = a parte dele
  familia: { nome: 'Tio Nando', ico: '👨‍👦', txt: 'É da família e não cobra nada. Conhece pouca gente.', nego: 0, cont: .8, com: 0, moral: 0, idade: 52, pele: 2 },
  marta: { nome: 'Marcos Siqueira', ico: '📋', txt: 'Pensa primeiro em você jogar e crescer.', nego: .06, cont: 1.2, com: .05, moral: 20, idade: 44, pele: 1 },
  rick: { nome: 'Rick Vasconcelos', ico: '🤑', txt: 'Arranca dinheiro de todo mundo e adora uma transferência.', nego: .2, cont: 1.7, com: .12, moral: 32, idade: 39, pele: 0, grana: 1 },
  helena: { nome: 'Hélio Prado', ico: '🌍', txt: 'Tem o telefone dos gigantes do mundo.', nego: .15, cont: 2.1, com: .1, moral: 50, idade: 48, pele: 3 }
};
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
    e.propostas.push({ clube: b.id, sal, anos: 2 + r.int(3), papel: dif >= 0 ? 'Titular' : dif >= -3 ? 'Disputa por vaga' : 'Aposta para o futuro', luvas: Math.round(sal * r.entre(.15, .4) * (1 + this.agente(C).nego)), vence: C.data + 6, pediu: 0 }); this.noticia(C, '✈️', `${b.nome} faz proposta por ${j.nome}.`, 'mercado'); return true;
  },
  oferecerEu(C, id) { // o empresário bate na porta de um clube que você escolheu
    const e = C.eu, b = this.time(C, id), A = this.agente(C); if (!b || b.id === e.clube) return 'Escolha outro clube.'; if (!this.podeSairEu(C)) return `${A.nome}: “A janela está fechada. Espere ela abrir.”`; if (!this.clubeAceitaEu(C, b)) return `${A.nome}: “O ${b.nome} quer moral ${this.exige(b)}. A sua é ${Math.round(this.moralEu(C))}. Jogue bem e eu ligo de novo.”`;
    const d = C.temporada * 1000 + C.data; if (e.bateu !== undefined && d - e.bateu < 3 && d >= e.bateu) return `${A.nome}: “Acabei de ligar para um clube. Espere algumas datas.”`; if (e.propostas.length >= 3) return 'Você já tem três propostas na mesa. Decida primeiro.'; e.bateu = d; const r = this.rng(C, 'porta', id, C.data, ...(C.eu.id && C.eu.id !== 'eu_1' ? [C.eu.id] : [])), g = M.geral(this.eu(C));
    if (r.chance(lim(.42 + (g - this.nivel(b) + 2) * .09 + (A.cont - 1) * .14, .05, .95)) && this.proporEu(C, b, r)) return null; return `${A.nome}: “O ${b.nome} agradeceu, mas não quer você agora.”`;
  },
  aceitarEu(C, i) { const p = C.eu.propostas[i], t = antes.aceitarEu.call(this, C, i); if (t && p) { const c = this.agente(C).com; C.eu.din -= Math.round(p.luvas * c); } return t; },
  // ---------- empresário ----------
  agente(C) { const e = C.eu; if (!AGENTES[e.ag]) e.ag = e.compras.empresario ? 'rick' : 'familia'; return AGENTES[e.ag]; },
  trocarAgente(C, k) { const A = AGENTES[k], e = C.eu; if (!A) return 'Empresário desconhecido.'; if (e.ag === k) return 'Ele já trabalha com você.'; if (this.moralEu(C) < A.moral) return `${A.nome} só trabalha com quem tem moral ${A.moral}. A sua é ${Math.round(e.rep)}.`; e.ag = k; this.noticia(C, '💼', `${this.eu(C).nome} tem novo empresário: ${A.nome}.`, 'clube'); return null; },
  conselhoProposta(C, p) { // o que fazer com a proposta
    const e = C.eu, A = this.agente(C), b = this.time(C, p.clube), t = this.meuClube(C), dn = this.nivel(b) - this.nivel(t), ds = p.sal / Math.max(1, e.contrato.sal), pr = []; let n = { Titular: 2, 'Disputa por vaga': .6, 'Aposta para o futuro': -1.6 }[p.papel] + lim(dn, -6, 8) * .34 + Math.log2(ds) * (A.grana ? 2.6 : 1.1) + (e.semClube ? 1.5 : 0); if (t.rival === b.id) n -= 1.2; if (this.eu(C).idade <= 21 && p.papel === 'Aposta para o futuro') n -= .7;
    if (dn >= 2) pr.push('é um clube maior que o seu'); else if (dn <= -2) pr.push('é um clube menor que o seu'); if (p.papel === 'Titular') pr.push('você chega para jogar'); else if (p.papel !== 'Disputa por vaga') pr.push('você vai ver muito jogo do banco'); if (ds >= 1.25) pr.push('o salário sobe bem'); else if (ds < .95) pr.push('o salário cai'); if (t.rival === b.id) pr.push('é o maior rival daqui'); const motivo = pr.length ? pr.slice(0, 3).join(', ').replace(/, ([^,]*)$/, ' e $1') : 'não muda muita coisa';
    return n >= 1.4 ? { v: 'aceitar', tom: 'bom', txt: `Aceite: ${motivo}.` } : n >= .2 && !p.pediu ? { v: 'mais', tom: '', txt: `Dá para conversar: ${motivo}. Peça mais antes de assinar.` } : n >= .2 ? { v: 'pensar', tom: '', txt: `Você decide: ${motivo}.` } : { v: 'recusar', tom: 'ruim', txt: `Eu recusaria: ${motivo}.` };
  },
  conselhoRenovar(C) { const e = C.eu, t = this.meuClube(C), g = M.geral(this.eu(C)), p = this.propostaRenovar(C); if (!p.quer) return { v: 'sair', tom: 'ruim', txt: 'O clube não quer renovar. Vamos achar outro lugar.' }; return this.moralEu(C) >= this.exige(t) + 14 && g >= this.nivel(t) + 2 ? { v: 'esperar', tom: '', txt: 'Você já ficou maior que este clube. Eu esperaria uma proposta melhor.' } : { v: 'renovar', tom: 'bom', txt: e.conf >= 55 ? 'Renove. O técnico conta com você e aqui você joga.' : 'Renove por segurança. Ficar sem contrato é pior.' }; },
  conselhoEvento(C) { // qual resposta ele escolheria
    const e = C.eu, x = e.evento && K.EVENTOS_EU[e.evento], j = this.eu(C), A = this.agente(C); if (!x) return null; const sab = { conf: e.conf < 45 ? 1.5 : 1, torcida: .5, fama: A.grana ? 1 : .6, moral: j.moral < 55 ? 1 : .35, cond: j.cond < 65 ? .7 : .25, forma: .45, xp: .09, din: A.grana ? 60 : 22, lesao: -14 }, v = x.ops.map(o => { const p = o[3] === undefined ? 1 : o[3]; return quanto(sab, o[2]) * p + quanto(sab, o[5]) * (1 - p); }), i = v.indexOf(Math.max(...v)); return { i, txt: `Eu escolheria “${x.ops[i][0].replace(/[“”]/g, '')}”.` };
  },
  conselhoTreino(C) { const j = this.eu(C), T = K.TREINOS_EU, P = D.PRINCIPAIS[j.pos]; if (j.cond < 62 || j.lesao) return 'descanso'; return Object.keys(T).filter(k => T[k].a.length).map(k => [k, T[k].a.reduce((s, a) => s + (P.includes(a) ? 92 - j.attr[a] : 0), 0) / T[k].a.length - (j.cond < 75 ? T[k].cansa : 0)]).sort((a, b) => b[1] - a[1])[0][0]; },
  proximoDegrau(C) { const r = this.moralEu(C), g = M.geral(this.eu(C)), v = C.times.filter(t => !D.LIGAS[t.div].convidados && !this.reserva(t) && t.id !== C.eu.clube && this.exige(t) > r + 1 && this.nivel(t) <= g + 9).sort((a, b) => this.exige(a) - this.exige(b)); return v[0] || null; }, // o próximo clube maior e quanto falta
  conselhos(C) { // até três recados, do mais urgente ao menos
    const e = C.eu, j = this.eu(C), t = this.meuClube(C), v = [], resta = e.contrato.fim - C.temporada, ul = e.hist.slice(0, 5), jogou = ul.filter(u => u.jogou).length, S = e.sonda && this.time(C, e.sonda.clube);
    if (e.propostas.length) v.push(['contrato', `Tem ${e.propostas.length > 1 ? e.propostas.length + ' propostas' : 'proposta'} na mesa. ${this.conselhoProposta(C, e.propostas[0]).txt}`]); if (resta <= 0 || e.semClube) v.push(['contrato', `Seu contrato está acabando. ${this.conselhoRenovar(C).txt}`]);
    if (ul.length >= 4 && jogou < 2) v.push(['clubes', 'Você quase não joga. Vamos procurar um clube onde você seja titular.']); if (e.pts >= 5) v.push(['atleta', `Use os seus ${e.pts} pontos de evolução antes do próximo jogo.`]); if (this.ofertasPatroEu(C).length) v.push(['vida', 'Tem marca querendo patrocinar você. É dinheiro fácil.']);
    if (S && !this.clubeAceitaEu(C, S) && v.length < 3) v.push(['clubes', `O ${S.nome} perguntou por você, mas quer moral ${this.exige(S)}. A sua é ${Math.round(this.moralEu(C))}. Notas altas resolvem.`]); else if (v.length < 2) { const p = this.proximoDegrau(C); if (p) v.push(['clubes', `Faltam ${Math.ceil(this.exige(p) - this.moralEu(C))} de moral para o ${p.nome} aceitar conversar.`]); }
    if (j.cond < 60 && v.length < 3) v.push([null, 'Você está cansado. Hoje o melhor treino é descansar.']); if (!v.length) v.push([null, `Está tudo no caminho certo no ${t.nome}. Continue jogando bem.`]); return v.slice(0, 3);
  },
  validarEu(o, e) { if (!antes.validarEu.call(this, o, e)) return false; return (e.rep === undefined || typeof e.rep === 'number' && isFinite(e.rep)) && (e.ag === undefined || !!AGENTES[e.ag]); }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
