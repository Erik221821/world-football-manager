/* COMISSÃO TÉCNICA E ESCALAÇÃO NA POSIÇÃO CERTA: contrata profissionais de 1 a 5 estrelas, cada um com um efeito no clube,
   e ensina o auxiliar a pôr cada jogador no lugar dele, improvisando só quando não há outro. Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA;
const antes = {}; for (const k of ['prefere', 'funcao', 'titularesDe', 'poupar', 'rende', 'registrar', 'vidaDaData', 'financas', 'leitura', 'xpDoJogo', 'config', 'virada']) antes[k] = K[k];

/* ---------- escalação: cada um no seu lugar ---------- */
/* função real de quem é conhecido (nomes com a mesma remoção fácil dos outros: sem a lista, o lado sai do sorteio da carreira) */
const REAL = {}, poe = (f, s) => s.split(',').forEach(n => REAL[n] = f);
poe('esq', 'Ferland Mendy,Álvaro Carreras,Álvaro Fernández,Fran García,Andrew Robertson,Milos Kerkez,Nuno Tavares,Federico Dimarco,Marc Cucurella,Destiny Udogie,Rayan Aït-Nouri,Josko Gvardiol,Raphaël Guerreiro,Grimaldo,Alejandro Grimaldo,Ayrton Lucas,Reinaldo,Wendell,Renan Lodi,Matheus Bidu,Fábio Santos,Ángel Correa,Marcelo,Guilherme Lopes,Marçal,Alex Telles,Luciano Juba,Caio Henrique,Telles,Marcus Rashford,Kingsley Coman,Jack Grealish,Leandro Trossard,Jérémy Doku,Ferran Torres,Christian Pulisic,Bruno Henrique,Michael,Luciano Rodríguez,Kaio Jorge Ramos,Artur Guimarães,Soteldo,Yeferson Soteldo,Facundo Torres');
poe('dir', 'Dani Carvajal,Trent Alexander-Arnold,Jules Koundé,Achraf Hakimi,Reece James,Pedro Porro,Denzel Dumfries,Kyle Walker,Ben White,Jurriën Timber,Conor Bradley,Jeremie Frimpong,Malo Gusto,Nélson Semedo,João Cancelo,Diogo Dalot,Giovanni Di Lorenzo,Nahuel Molina,Marcos Llorente,Vanderson,Wesley,Emerson Royal,Mayke,Marcos Rocha,Fagner,Matheuzinho,Vitinho,William,Gilberto,Samuel Xavier,Rafinha,Cédric Soares,Igor Vinícius,Pacheco,Plata,Gonzalo Plata,Savinho,Antony,Franco Mastantuono,Ousmane Dembélé,Leroy Sané,Noni Madueke,Bryan Mbeumo,Federico Chiesa,Riyad Mahrez,Francisco Trincão,Pedro Neto,Giuliano Simeone,Domenico Berardi,Paulinho,Felipe Anderson,Lucas Moura,Kevin Serna,Agustín Canobbio,Wanderson,Rony,Artur');
poe('centro', 'Flaco López,José Manuel López,Darwin Núñez,Alexander Sørloth,Romelu Lukaku,Ollie Watkins,Dominic Solanke,Victor Osimhen,Serhou Guirassy,Gonzalo García,Ferran Jutglà,Randal Kolo Muani,Gonçalo Ramos,Dusan Vlahović,Artem Dovbyk,Memphis Depay,Juan Martín Lucero,Jonathan Calleri,Kaio Jorge,Gabigol,Gabriel Barbosa,Willian José,Everaldo,Rafael Borré,Enner Valencia,Carlos Vinícius,Martin Braithwaite,Pablo Vegetti,Vegetti,Igor Jesus,Arthur Cabral,Gabriel Jesus,Richarlison,Matheus Cunha,João Pedro,Niclas Füllkrug,Nicolás Schiappacasse');
poe('Volante', 'Jorginho,De la Cruz,Nicolás de la Cruz,Erick Pulgar,Pulgar,Allan,Evertton Araújo,Federico Valverde,Aurélien Tchouaméni,Eduardo Camavinga,Rodri,Declan Rice,Casemiro,Joshua Kimmich,Frenkie de Jong,Marc Casadó,Moisés Caicedo,Enzo Fernández,Alexis Mac Allister,Ryan Gravenberch,Wataru Endo,Manuel Ugarte,Sandro Tonali,Bruno Guimarães,Nicolò Barella,Hakan Çalhanoğlu,Manuel Locatelli,Koke,Conor Gallagher,Pablo Barrios,João Neves,Vitinha,Warren Zaïre-Emery,Granit Xhaka,Robert Andrich,João Palhinha,Mateo Kovačić,Aníbal Moreno,Emiliano Martínez,Richard Ríos,Zé Rafael,Lucas Evangelista,Marlon Freitas,Gregore,Danilo Barbosa,Martinelli,Hércules,Otávio,Lucas Romero,Lucas Silva,Walace,Alan Franco,Fausto Vera,Pablo Maia,Damián Bobadilla,Alisson,Luiz Gustavo,Raniele,José Martínez,Maycon,Charles,Caio Alexandre,Jean Lucas,Everton Ribeiro Filho,Fernando,Thiago Maia,Bruno Henrique Corsini,Mathías Villasanti,Dodi,João Schmidt,Zé Welison,André,Éderson,Gerson,João Gomes,Matheus Henrique,Christian');
poe('Meia armador', 'Arrascaeta,Giorgian De Arrascaeta,Lucas Paquetá,Jude Bellingham,Arda Güler,Pedri,Dani Olmo,Fermín López,Gavi,Kevin De Bruyne,Bruno Fernandes,Martin Ødegaard,Phil Foden,Bernardo Silva,Cole Palmer,Florian Wirtz,Jamal Musiala,Dominik Szoboszlai,Luka Modrić,Raphael Veiga,Maurício,Mauricio,Andreas Pereira,Matheus Pereira,Paulo Henrique Ganso,Ganso,Philippe Coutinho,Rodrigo Garro,Garro,Everton Ribeiro,Cauly,Alan Patrick,Gustavo Scarpa,Bernard,Oscar,Rodrigo Nestor,Savarino,Álvaro Montoro,Jhon Arias,Carrascal,Jorge Carrascal,Cristian Pavón,Franco Cristaldo,Nico Paz,Paulo Dybala,Christian Eriksen,Mason Mount,James Maddison,Désiré Doué,Xavi Simons,James Rodríguez,Juan Fernando Quintero,Isco');
const memo = new WeakMap(), meio = s => s[1] <= 41 ? 'volante' : s[1] >= 53 ? 'armador' : '';
Object.assign(K, {
  prefere(j) { const m = memo.get(j); if (m && m.n === j.nome && m.p === j.pos) return m.l; const r = REAL[j.nome], l = r && r.length > 6 ? (j.pos === 'MEI' ? 'centro' : antes.prefere.call(this, j)) : r && (j.pos === 'LAT' ? r !== 'centro' : j.pos === 'ATA' || j.pos === 'MEI' && r !== 'centro') ? r : antes.prefere.call(this, j); memo.set(j, { n: j.nome, p: j.pos, l }); return l; },
  funcao(j) { const r = j.pos === 'MEI' && REAL[j.nome]; return r && r.length > 6 ? r : antes.funcao.call(this, j); },
  lugar(j, s) { // de 0 a 1: quanto a vaga é a dele (lado do campo e, no meio, quem marca atrás e quem cria na frente)
    const l = this.ladoDoLugar(s); if (s[0] === 'GOL') return 1; const p = this.prefere(j); if (j.pos !== s[0]) return l === null || l === p ? .7 : l !== 'centro' && p !== 'centro' ? .2 : .45;
    if (l === null) return .9; if (s[0] === 'ZAG') return l === p ? 1 : .75; let v = l === p ? 1 : l === 'centro' || p === 'centro' ? .4 : .1; if (s[0] === 'MEI' && l === 'centro') { const r = REAL[j.nome], marca = r === 'Volante' ? 30 : r === 'Meia armador' ? -30 : j.attr.des - (j.attr.vis + j.attr.dri) / 2, f = meio(s); if (f) v += M.clamp((f === 'volante' ? 1 : -1) * marca * .012, -.22, .22); } return v;
  },
  improvisados(t, formacao, ids) { // quem está fora da posição: [{ j, vaga }]
    return M.FORMACOES[formacao].map((s, i) => ({ j: t.jogadores.find(x => x.id === ids[i]), vaga: s })).filter(x => x.j && M.compat(x.j, x.vaga[0]) < .97);
  },
  titularesDe(C, t) { // um desfalque não desfaz o time: só a vaga dele é preenchida
    const c = C.taticas[t.id]; if (!c.titulares) return M.escalar(t, c.formacao); return M.completar(t, c.titulares, c.formacao);
  },
  rende(t, f) { const n = M.improvisa(t, f); return antes.rende.call(this, t, f) - n * 1.6; }, // formação que obriga a improvisar vale menos
  poupar(C, t) { // só descansa um titular se houver reserva da mesma posição
    const c = C.taticas[t.id], v = this.titularesDe(C, t).slice(), S = M.FORMACOES[c.formacao]; let n = 0; const nota = (x, s) => M.geral(x) * M.compat(x, s[0]) * (.9 + .1 * this.lugar(x, s));
    for (const j of this.cansados(C, t)) { const i = v.indexOf(j.id), r = t.jogadores.filter(x => !v.includes(x.id) && M.disponivel(x) && x.cond >= 80 && M.compat(x, S[i][0]) >= .97).sort((a, b) => nota(b, S[i]) - nota(a, S[i]))[0]; if (r && M.geral(r) >= M.geral(j) - 12) { v[i] = r.id; n++; } } if (n) c.titulares = v; return n;
  }
});
M.lugar = (j, s) => K.lugar(j, s);

/* ---------- comissão técnica ---------- */
const CARGOS = {
  aux: ['🧢', 'Auxiliar técnico', 'Time mais entrosado', q => `Time ${num(q * .3)}% mais forte em campo`],
  fis: ['🏃', 'Preparador físico', 'Jogadores cansam menos', q => `+${q} de fôlego por data para todos`],
  gol: ['🧤', 'Treinador de goleiros', 'Goleiros evoluem mais', q => `Goleiros evoluem ${q * 20}% mais rápido`],
  med: ['🩺', 'Médico', 'Lesões mais curtas', q => `Lesões ${q * 8}% mais curtas`],
  des: ['🌱', 'Treinador de jovens', 'Jovens evoluem mais', q => `Até 23 anos evoluem ${q * 9}% mais rápido`],
  ana: ['📊', 'Analista de desempenho', 'Menos nervosismo em jogo grande', q => `Nervosismo ${q * 14}% menor`],
  psi: ['🧠', 'Psicólogo', 'Elenco mais feliz', q => `Humor baixo sobe ${num(q * .5)} por data`],
  olh: ['🔭', 'Olheiro-chefe', 'Vê melhor o potencial', q => `Erro na leitura do potencial cai ${q * 13}%`]
};
const num = v => String(Math.round(v * 10) / 10).replace('.', ','), CUSTA = [0, .0012, .0028, .006, .012, .024], PEDE = [0, 0, 8, 26, 48, 70];
const N1 = 'Abílio Adauto Afrânio Aldair Amaro Anselmo Antenor Ariovaldo Benício Caetano Cirilo Clóvis Dário Delfim Eliseu Elói Estevão Euclides Firmino Galdino Genaro Heitor Honório Ícaro Jandir Juvenal Laerte Lauro Lázaro Leandra Leonel Lúcio Márcia Marlene Nestor Norberto Olavo Osvaldo Patrícia Plínio Regina Romeu Rosana Sílvio Simone Tadeu Tânia Ubaldo Valdir Vânia Zélia Zeno'.split(' ');
const N2 = 'Abrantes Alencar Amorim Arruda Assunção Baltazar Barcelos Bastos Boaventura Brandão Cabral Camargo Canedo Castilho Chagas Coutinho Damasceno Espíndola Falcão Figueira Fontoura Frazão Galvão Goulart Guedes Holanda Lacerda Leitão Linhares Macedo Madureira Meireles Mesquita Navarro Noronha Paiva Pedrosa Peixoto Pimenta Quadros Quintela Rangel Sampaio Seabra Siqueira Tavares Teles Torquato Valadares Veloso Vilar Zanetti'.split(' ');
Object.assign(K, {
  CARGOS,
  estrelaDe(t, k) { const x = t && t.comissao && t.comissao[k]; return x ? x.q : 0; },
  salarioEquipe(t, q) { return Math.max(q * 2, Math.round(E.tv[t.div] * this.porte(t) * CUSTA[q])); },
  candidatosEquipe(C, h, k) { // cinco nomes por cargo; a lista muda a cada seis datas
    const t = this.time(C, h.clube), r = M.criarRng(M.hash(C.seed, C.temporada, Math.floor(C.data / 6), t.id, k, 'equipe')), v = []; for (const q of [5, 4, 3, 2, 1]) {
      const n = `${r.item(N1)} ${r.item(N2)}`, sal = Math.max(1, Math.round(this.salarioEquipe(t, q) * r.entre(.85, 1.2))); v.push({ k, n, q, i: 36 + r.int(27), sal, luva: Math.max(1, Math.round(sal * .3)), pede: PEDE[q] });
    } const tem = t.comissao && t.comissao[k]; return v.filter(x => !tem || tem.n !== x.n);
  },
  contratarEquipe(C, h, k, n) {
    const t = this.time(C, h.clube), x = CARGOS[k] && this.candidatosEquipe(C, h, k).find(y => y.n === n); if (!x) return 'Este profissional já acertou com outro clube.';
    if (this.moral(C, h) < x.pede) return `${x.n} só trabalha com técnico de moral ${x.pede}. A sua é ${Math.round(this.moral(C, h))}.`; const velho = t.comissao && t.comissao[k], multa = velho ? this.multaEquipe(velho) : 0;
    if (t.caixa < x.luva + multa) return `Falta dinheiro: são ${this.dinheiro(x.luva + multa)} agora.`; if (multa) this.lancar(t, 'Comissão técnica', -multa); this.lancar(t, 'Comissão técnica', -x.luva);
    (t.comissao = t.comissao || {})[k] = { n: x.n, q: x.q, i: x.i, sal: x.sal, d: C.temporada }; this.noticia(C, CARGOS[k][0], `${x.n} é ${CARGOS[k][1].toLowerCase()} do ${t.nome}: ${'★'.repeat(x.q)}.`, 'clube'); return null;
  },
  multaEquipe: x => Math.max(1, Math.round(x.sal * .2)),
  dispensarEquipe(C, h, k) { const t = this.time(C, h.clube), x = t.comissao && t.comissao[k]; if (!x) return 'Este cargo já está vago.'; const m = this.multaEquipe(x); if (t.caixa < m) return `A multa é de ${this.dinheiro(m)} e o caixa não cobre.`; this.lancar(t, 'Comissão técnica', -m); delete t.comissao[k]; return null; },
  folhaEquipe(t) { return Object.values(t.comissao || {}).reduce((s, x) => s + x.sal, 0); },
  faltaEquipe(C, h) { // o que o auxiliar acha mais urgente
    const t = this.time(C, h.clube), v = t.jogadores, q = k => this.estrelaDe(t, k), op = [['fis', v.filter(j => j.cond < 74).length * 1.1 + 1, 'Muita gente joga cansada.'], ['med', v.filter(j => j.lesao > 0).length * 2.2, 'Temos jogadores machucados demais.'], ['des', v.filter(j => j.idade <= 22 && j.pot > M.geral(j) + 2).length * .8, 'Nossos jovens podem crescer mais.'], ['psi', v.filter(j => j.moral < 58).length * 1.1, 'O elenco anda desanimado.'], ['aux', 2.4, 'Um bom auxiliar deixa o time mais entrosado.'], ['gol', 1.2, 'O goleiro precisa de treino próprio.'], ['ana', 1, 'Em jogo grande, o time fica nervoso.'], ['olh', 1.1, 'Contratar sem bom olheiro é arriscado.']];
    const m = op.map(o => ({ k: o[0], n: o[1] - q(o[0]) * .9, txt: o[2] })).sort((a, b) => b.n - a.n)[0]; return q(m.k) >= 4 ? null : m;
  },
  // ---------- o que cada um faz ----------
  financas(C) { antes.financas.call(this, C); const n = C.calendario.length; C.humanos.forEach(h => { if (!h.clube) return; const t = this.time(C, h.clube), f = this.folhaEquipe(t); if (f) this.lancar(t, 'Comissão técnica', -f / n); }); },
  registrar(C, jogo, partida, disputa) {
    const ts = jogo.res ? [] : [jogo.casa, jogo.fora].map(id => this.time(C, id)).filter(t => t && !t.selecao && this.estrelaDe(t, 'med')), tinha = new Map(ts.flatMap(t => t.jogadores.map(j => [j.id, j.lesao || 0]))), r = antes.registrar.call(this, C, jogo, partida, disputa);
    ts.forEach(t => t.jogadores.forEach(j => { if (j.lesao > 1 && j.lesao > (tinha.get(j.id) || 0)) j.lesao = Math.max(1, Math.round(j.lesao * (1 - .08 * this.estrelaDe(t, 'med')))); })); return r;
  },
  vidaDaData(C, c) {
    antes.vidaDaData.call(this, C, c); C.humanos.forEach(h => { if (!h.clube) return; const t = this.time(C, h.clube), f = this.estrelaDe(t, 'fis'), p = this.estrelaDe(t, 'psi'); if (f) t.jogadores.forEach(j => j.cond = Math.min(100, j.cond + f)); if (p) t.jogadores.forEach(j => { if (j.moral < 75) j.moral = Math.min(75, j.moral + (p % 2 && C.data % 2 ? (p + 1) / 2 : p >> 1)); }); });
  },
  xpDoJogo(C, j, nt, t) { const v = antes.xpDoJogo.call(this, C, j, nt, t); return v * (1 + (j.pos === 'GOL' ? .2 * this.estrelaDe(t, 'gol') : 0) + (j.idade <= 23 ? .09 * this.estrelaDe(t, 'des') : 0)); },
  leitura(C, h, j) { const r = antes.leitura.call(this, C, h, j), q = this.estrelaDe(this.time(C, h.clube), 'olh'); if (!q) return r; const k = 1 - .13 * q, g = M.geral(j); return [Math.max(g, Math.round(j.pot + (r[0] - j.pot) * k)), Math.max(g + 1, Math.round(j.pot + (r[1] - j.pot) * k))]; },
  config(C, jogo, op) {
    const c = antes.config.call(this, C, jogo, op); for (const l of ['casa', 'fora']) { const t = this.time(C, jogo[l]), a = this.estrelaDe(t, 'aux'), n = this.estrelaDe(t, 'ana'); if (!a && !n) continue; c[l].time.jogadores.forEach(j => { if (a) j.forma = (j.forma === undefined ? 50 : j.forma) + a * 5; if (n && j.nervo) j.nervo = Math.round(j.nervo * (1 - .14 * n) * 100) / 100; }); } return c;
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
