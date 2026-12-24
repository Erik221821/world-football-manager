/* POSIÇÕES, FUNÇÕES E HABILIDADES (como nas cartas): cada jogador tem de uma a quatro posições exatas (PE, VOL, ALD...), funções em que
   rende mais (+ boa, ++ ideal) e habilidades (comuns e douradas), tudo com efeito em campo. Também cuida do desenho livre da
   escalação e do palpite do auxiliar sobre cada vaga. Sai dos atributos e do id: não pesa no save. Completa o Motor e a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, sorte = (j, x) => M.hash(j.id, j.nome, x) % 1000 / 1000;

/* ---------- posições exatas ---------- */
const POS = { // sigla: [nome, posição do motor, vaga de exemplo]
  GOL: ['Goleiro', 'GOL', [4, 34]], ZAG: ['Zagueiro', 'ZAG', [19, 25]], LE: ['Lateral esquerdo', 'LAT', [25, 8]], LD: ['Lateral direito', 'LAT', [25, 60]], ALE: ['Ala esquerdo', 'LAT', [33, 7]], ALD: ['Ala direito', 'LAT', [33, 61]],
  VOL: ['Volante', 'MEI', [36, 34]], MC: ['Meio-campista', 'MEI', [46, 30]], MEI: ['Meia armador', 'MEI', [56, 34]], ME: ['Meia esquerda', 'MEI', [47, 10]], MD: ['Meia direita', 'MEI', [47, 58]],
  PE: ['Ponta esquerda', 'ATA', [66, 12]], PD: ['Ponta direita', 'ATA', [66, 56]], SA: ['Segundo atacante', 'ATA', [63, 34]], CA: ['Centroavante', 'ATA', [71, 34]]
};
const PERTO = { // de cada posição para as vizinhas mais naturais, com a chance
  ZAG: [], LE: [['ALE', .7]], LD: [['ALD', .7]], VOL: [['MC', .75]], MEI: [['MC', .5], ['ME', .25], ['MD', .25]], ME: [['MD', .4], ['MEI', .35], ['MC', .2]], MD: [['ME', .4], ['MEI', .35], ['MC', .2]],
  PE: [['PD', .5], ['SA', .3], ['CA', .22]], PD: [['PE', .5], ['SA', .3], ['CA', .22]], CA: [['SA', .5], ['PE', .16], ['PD', .16]], GOL: []
};
function posDaVaga(s) { // a sigla do lugar em que a vaga está
  const [p, x, y] = s; if (p === 'GOL' || p === 'ZAG') return p; const l = K.ladoDoLugar(s); if (p === 'LAT') { const e = l === null ? 34 > y : l === 'esq'; return x >= 30 ? (e ? 'ALE' : 'ALD') : e ? 'LE' : 'LD'; }
  if (p === 'ATA') return l === 'esq' ? 'PE' : l === 'dir' ? 'PD' : x < 66 ? 'SA' : 'CA'; return l === 'esq' ? 'ME' : l === 'dir' ? 'MD' : x <= 40 ? 'VOL' : x <= 50 ? 'MC' : 'MEI';
}
const memo = new WeakMap();
function guarda(j) { const k = `${j.pos}|${j.nome}|${j.pos2 || ''}|${M.geral(j)}|${j.hab || ''}`; let m = memo.get(j); if (!m || m.k !== k) memo.set(j, m = { k }); return m; }
function posicoesDe(j) { // a primeira é a de origem; no máximo quatro
  const m = guarda(j); if (m.pos) return m.pos; const v = [K.funcaoCurta(j)], poe = c => { if (!v.includes(c) && v.length < 4) v.push(c); }, lado = K.prefere(j), esq = lado === 'centro' ? M.canhoto(j, '') : lado === 'esq', a = j.attr;
  for (const p of M.outrasPos(j)) poe(p === 'LAT' ? (esq ? 'LE' : 'LD') : p === 'ZAG' ? 'ZAG' : p === 'MEI' ? (j.pos === 'ZAG' || j.pos === 'LAT' && a.des > a.vis ? 'VOL' : j.pos === 'LAT' ? (esq ? 'ME' : 'MD') : a.des > a.dri ? 'MC' : 'MEI') : lado === 'esq' ? 'PE' : lado === 'dir' ? 'PD' : a.cab + a.for > a.vel + a.dri ? 'CA' : 'SA');
  for (const [c, q] of PERTO[v[0]] || []) if (sorte(j, 'pos' + c) < q) poe(c); return m.pos = v;
}
/* ---------- funções: o jeito de jogar dentro da posição ---------- */
const FUN = { // letra: [ícone, nome, o que faz, onde vale, atributos que pedem, mexe no lugar [frente, para dentro], pesos em campo]
  a: ['🧤', 'Goleiro clássico', 'Fica na linha e confia no reflexo.', 'GOL', ['ref', 'pos'], [0, 0], {}],
  b: ['🦶', 'Goleiro-líbero', 'Sai jogando e cobre as costas da defesa.', 'GOL', ['pas', 'aer'], [0, 0], {}],
  c: ['🧱', 'Zagueiro xerife', 'Marca firme e não inventa.', 'ZAG', ['des', 'for'], [-1, 0], { def: 1.25, pas: .8 }],
  d: ['📐', 'Zagueiro construtor', 'Começa as jogadas lá de trás.', 'ZAG', ['pas', 'pos'], [2, 0], { pas: 1.5, def: .95 }],
  e: ['🔒', 'Lateral de marcação', 'Segura a posição e quase não sobe.', 'LE LD ALE ALD', ['des', 'pos'], [-3, 1], { def: 1.25, cru: .6, pas: .9 }],
  f: ['🏃', 'Lateral ofensivo', 'Sobe pela linha o jogo todo e cruza.', 'LE LD ALE ALD', ['vel', 'cru'], [6, 0], { cru: 1.6, ch: 1.4, def: .85 }],
  g: ['🧭', 'Lateral por dentro', 'Entra no meio para ajudar a armar.', 'LE LD ALE ALD', ['pas', 'vis'], [4, 9], { pas: 1.5, cru: .7 }],
  h: ['🛡️', 'Cão de guarda', 'Protege a zaga e rouba bolas.', 'VOL MC', ['des', 'for'], [-3, 0], { def: 1.4, pas: .85, ch: .6 }],
  i: ['🎼', 'Armador recuado', 'Dita o ritmo de trás, com passe longo.', 'VOL MC', ['pas', 'vis'], [-1, 0], { pas: 1.6, ch: .8 }],
  k: ['🔁', 'Área a área', 'Defende e chega para finalizar.', 'VOL MC ME MD', ['res', 'des'], [3, 0], { ch: 1.35, cab: 1.3, def: 1.1 }],
  l: ['🔟', 'Camisa 10', 'Joga entre as linhas e dá o último passe.', 'MEI MC SA', ['vis', 'dri'], [2, 0], { pas: 1.6, ch: 1.1, def: .7 }],
  m: ['🥷', 'Meia infiltrador', 'Aparece na área de surpresa.', 'MEI MC', ['fin', 'res'], [7, 0], { ch: 1.7, cab: 1.4, pas: .9 }],
  n: ['📏', 'Aberto na linha', 'Fica colado na lateral, dribla e cruza.', 'ME MD PE PD', ['vel', 'cru'], [1, -3], { cru: 1.7, ch: .85 }],
  o: ['↩️', 'Corta para dentro', 'Vem da ponta para o meio e chuta.', 'ME MD PE PD', ['dri', 'fin'], [2, 8], { ch: 1.45, cru: .7, pas: 1.1 }],
  p: ['🗼', 'Pivô', 'Segura a bola na área e briga no alto.', 'CA', ['for', 'cab'], [2, 0], { cab: 1.6, ch: 1.05, pas: 1.1 }],
  q: ['🏹', 'Atacante de velocidade', 'Corre nas costas da defesa.', 'CA SA PE PD', ['vel', 'fin'], [4, 0], { ch: 1.3, cab: .8, pas: .8 }],
  r: ['🎭', 'Falso 9', 'Recua para armar e abre espaço.', 'CA SA', ['pas', 'dri'], [-9, 0], { pas: 1.8, ch: .85, cab: .5 }],
  s: ['🎯', 'Matador da área', 'Vive de gol, sempre no lugar certo.', 'CA SA', ['fin', 'fri'], [3, 0], { ch: 1.45, pas: .6 }]
};
const FUNCOES = {}; for (const k in FUN) { const [ico, nome, txt, em, at, vai, w] = FUN[k]; FUNCOES[k] = { k, ico, nome, txt, em: em.split(' '), at, vai, w }; }
/* quanto cada atributo costuma ficar acima ou abaixo do geral em cada posição: sem isso, todo zagueiro seria "xerife" */
const COMUM = { GOL: { ref: 1, pos: 0, aer: 0, pas: -16 }, ZAG: { des: 2, for: 3, pas: -8, pos: 1 }, LAT: { des: 0, pos: -1, vel: 4, cru: 1, pas: -3, vis: -7 }, MEI: { des: -6, for: -7, pas: 2, vis: 1, res: 2, dri: 0, fin: -9, vel: -3, cru: -5 }, ATA: { vel: 1, cru: -10, dri: 0, fin: 1, for: -3, cab: -3, pas: -8, fri: 0 } };
function funcoesDe(j) { // [{ ...função, n }] da melhor para a pior; n: 2 = ideal (++), 1 = boa (+)
  const m = guarda(j); if (m.fun) return m.fun; const g = M.geral(j), c = COMUM[j.pos], ps = posicoesDe(j), v = []; for (const k in FUNCOES) { const f = FUNCOES[k]; if (!f.em.some(p => ps.includes(p))) continue; const s = f.at.reduce((t, a) => t + j.attr[a] - g - (c[a] === undefined ? -6 : c[a]), 0) / 2 + (f.em.includes(ps[0]) ? 1.5 : -1) + (sorte(j, 'fun' + k) - .5) * 3; v.push({ f, s }); }
  v.sort((a, b) => b.s - a.s || (a.f.k < b.f.k ? -1 : 1)); return m.fun = v.slice(0, 4).map((x, i) => ({ ...x.f, n: x.s >= 3.5 && i < 2 || i === 0 && x.s >= 1.5 ? 2 : i < 3 && x.s >= -1.5 || i === 0 ? 1 : 0 })).filter(x => x.n);
}
const notaFuncao = (j, k) => { const f = funcoesDe(j).find(x => x.k === k); return f ? f.n : 0; };

/* ---------- habilidades ---------- */
const HAB = { // id: [ícone, nome, o que faz, atributos, uso em campo, quem pode ter]
  colocado: ['🎯', 'Chute colocado', 'Acerta mais o canto.', ['fin', 'fri'], 'ch', 'X'], bomba: ['💥', 'Chute forte', 'Finaliza com potência de longe.', ['fin', 'for'], 'ch', 'X'], cabeca: ['🧱', 'Cabeçada certeira', 'Perigoso na bola alta.', ['cab', 'for'], 'cab', 'X'], falta: ['🌀', 'Bola parada', 'Bate falta e escanteio com veneno.', ['cru', 'vis'], 'falta', 'X'],
  enfiada: ['🪡', 'Passe enfiado', 'Acha o companheiro nas costas da defesa.', ['vis', 'pas'], 'pas', 'X'], lancamento: ['🚀', 'Lançamento', 'Vira o jogo com passe longo.', ['pas', 'for'], 'pas', 'X'], curva: ['🌈', 'Cruzamento com curva', 'Cruza na medida.', ['cru', 'vel'], 'cru', 'X'],
  ginga: ['🪄', 'Ginga', 'Passa pelo marcador no mano a mano.', ['dri', 'vis'], 'dri', 'X'], arranque: ['⚡', 'Arranque', 'Dispara e ninguém alcança.', ['vel', 'dri'], 'dri', 'X'], colada: ['🧲', 'Bola colada', 'Não perde a bola na pressão.', ['dri', 'pas'], 'pas', 'X'],
  leitura: ['🧠', 'Antecipação', 'Lê o passe e corta antes.', ['pos', 'vis'], 'def', 'X'], bote: ['🦵', 'Bote limpo', 'Desarma sem fazer falta.', ['des', 'pos'], 'def', 'X'], muralha: ['🛡️', 'Muralha', 'Bloqueia chute e ganha no corpo.', ['for', 'des'], 'def', 'X'], pulmao: ['🫁', 'Incansável', 'Cansa bem menos.', ['res', 'for'], 'res', 'X'],
  gato: ['🐱', 'Reflexo de gato', 'Pega chute à queima-roupa.', ['ref', 'pos'], 'gol', 'GOL'], area: ['🦅', 'Dono da área', 'Sai bem nas bolas altas.', ['aer', 'for'], 'gol', 'GOL'], penal: ['⛔', 'Pegador de pênalti', 'Cresce na hora do pênalti.', ['pen', 'fri'], 'gol', 'GOL'], pes: ['👟', 'Joga com os pés', 'Começa o ataque com passe certo.', ['pas', 'vis'], 'pas', 'GOL']
};
const HABILIDADES = {}; for (const k in HAB) { const [ico, nome, txt, at, uso, de] = HAB[k]; HABILIDADES[k] = { k, ico, nome, txt, at, uso, de }; }
function habilidadesDe(j) { // [{ ...habilidade, ouro }]: quanto melhor o jogador, mais habilidades
  const m = guarda(j); if (m.hab) return m.hab; const g = M.geral(j), c = COMUM[j.pos], max = g >= 88 ? 5 : g >= 82 ? 4 : g >= 74 ? 3 : g >= 62 ? 2 : 1, v = []; for (const k in HABILIDADES) { const h = HABILIDADES[k]; if ((h.de === 'GOL') !== (j.pos === 'GOL')) continue; const n = (j.attr[h.at[0]] * 2 + j.attr[h.at[1]]) / 3, s = n - g - (c[h.at[0]] === undefined ? -7 : c[h.at[0]]) * .6 + (sorte(j, 'hab' + k) - .5) * 6; if (n >= g - 7 + (h.de === 'GOL' ? Math.min(0, (c[h.at[0]] || 0) * .8) : 0) && n >= 45) v.push({ h, n, s }); }
  v.sort((a, b) => b.s - a.s || (a.h.k < b.h.k ? -1 : 1)); const usos = {}, r = []; for (const x of v) { if (r.length >= max || (usos[x.h.uso] || 0) >= 2) continue; usos[x.h.uso] = (usos[x.h.uso] || 0) + 1; r.push({ ...x.h, ouro: x.n >= 87 && r.filter(y => y.ouro).length < 2 }); } return m.hab = r.sort((a, b) => b.ouro - a.ouro);
}
function estilo(j, uso) { let n = 0; for (const h of habilidadesDe(j)) if (h.uso === uso) n = Math.max(n, h.ouro ? 2 : 1); return n; }

const antesLugar = K.lugar;
Object.assign(M, {
  POSICOES: POS, FUNCOES, HABILIDADES, posDaVaga, posicoesDe, funcoesDe, notaFuncao, habilidadesDe, estilo,
  encaixe(j, s) { // pequena diferença entre jogar no lugar exato e só perto dele; a função certa ajuda
    if (s[0] === 'GOL' && j.pos !== 'GOL') return 1; const p = posDaVaga(s), ok = posicoesDe(j).includes(p), f = s[3] ? notaFuncao(j, s[3]) : 0; return (ok || M.compat(j, s[0]) < .97 ? 1 : .985) * (s[3] ? [.99, 1.01, 1.025][f] : 1);
  },
  atributosEmCampo(j) { // no jogo controlado a habilidade vale alguns pontos no atributo principal dela
    const n = {}, r = Object.create(j.attr); for (const h of habilidadesDe(j)) n[h.at[0]] = (n[h.at[0]] || 0) + (h.ouro ? 4 : 2); for (const a in n) Object.defineProperty(r, a, { enumerable: true, get: () => Math.min(99, j.attr[a] + n[a]) }); return r;
  },
  pesoFuncao(k, uso) { const f = FUNCOES[k]; return f && f.w[uso] || 1; },
  vagaDaFuncao(s) { const f = FUNCOES[s[3]]; if (!f || s[0] === 'GOL') return s; const [x, dentro] = f.vai, y = s[2] === 34 ? 34 : s[2] < 34 ? Math.min(33, s[2] + dentro) : Math.max(35, s[2] - dentro); return [s[0], M.clamp(s[1] + x, 12, 80), M.clamp(y, 3, 65), s[3]]; },
  funcoesDaVaga(s) { const p = posDaVaga(s); return Object.values(FUNCOES).filter(f => f.em.includes(p)); }
});

/* ---------- desenho livre e palpite do auxiliar ---------- */
Object.assign(K, {
  lugar(j, s) { const v = antesLugar.call(this, j, s); return s[0] !== 'GOL' && v < .86 && j.pos === s[0] && posicoesDe(j).includes(posDaVaga(s)) ? .86 : v; }, // também sabe jogar ali
  nomeFormacao: f => M.nomeFormacao(f),
  moverVaga(f, i, x, y) { // devolve { f } com a formação nova ou { erro }
    const S = M.FORMACOES[f]; if (!S || !S[i]) return { erro: 'Vaga desconhecida.' }; if (S[i][0] === 'GOL') return { erro: 'O goleiro fica no gol.' }; x = M.clamp(Math.round(x), 12, 78); y = M.clamp(Math.round(y), 3, 65);
    if (S.some((s, k) => k !== i && Math.hypot(s[1] - x, s[2] - y) < 5)) return { erro: 'Já tem um jogador nesse lugar.' };
    const n = M.montarLivre(f, S.map((s, k) => k === i ? [M.zona(x, y), x, y, s[3] && FUNCOES[s[3]].em.includes(posDaVaga([M.zona(x, y), x, y])) ? s[3] : ''] : s)); return n ? { f: n } : { erro: 'O time precisa de pelo menos dois defensores, um no meio e um no ataque.' };
  },
  darFuncao(f, i, k) { const S = M.FORMACOES[f]; if (!S || !S[i] || S[i][0] === 'GOL' || k && (!FUNCOES[k] || !FUNCOES[k].em.includes(posDaVaga(S[i])))) return f; return M.montarLivre(f, S.map((s, q) => q === i ? [s[0], s[1], s[2], k || ''] : s)) || f; },
  notaNaVaga(j, s) { return M.geral({ pos: s[0], attr: j.attr }) * M.compat(j, s[0]) * M.encaixe(j, s); }, // força dele jogando ali
  melhorPosicao(j) { // onde ele rende mais, entre todas as posições que sabe fazer
    const v = posicoesDe(j).map(p => ({ p, nome: POS[p][0], n: this.notaNaVaga(j, [POS[p][1], ...POS[p][2]]) })); return v.sort((a, b) => b.n - a.n || posicoesDe(j).indexOf(a.p) - posicoesDe(j).indexOf(b.p))[0];
  },
  palpite(t, f, ids, id) { // o que o auxiliar diz quando a pessoa toca em um jogador
    const j = t.jogadores.find(x => x.id === id); if (!j) return null; const S = M.FORMACOES[f], i = ids.indexOf(id), s = i >= 0 ? S[i] : null, m = this.melhorPosicao(j), cond = x => .72 + .28 * (x.cond === undefined ? 100 : x.cond) / 100, vale = (x, v) => this.notaNaVaga(x, v) * cond(x), r = { j, vaga: s, i, melhor: m, funcao: funcoesDe(j)[0] || null, trocas: [], frase: '' };
    if (s) {
      const p = posDaVaga(s), agora = vale(j, s), so = s[0] === 'GOL'; r.pos = p; r.nota = Math.round(agora); r.boa = posicoesDe(j).includes(p);
      r.trocas = t.jogadores.filter(x => !ids.includes(x.id) && M.disponivel(x) && (x.pos === 'GOL') === so && M.compat(x, s[0]) >= .9).map(x => ({ j: x, n: Math.round(vale(x, s)), ganho: Math.round(vale(x, s) - agora), boa: posicoesDe(x).includes(p) })).sort((a, b) => b.n - a.n || (a.j.id < b.j.id ? -1 : 1)).slice(0, 3);
      const x = r.trocas[0], nome = q => q.nome.split(' ').pop(), cansado = (j.cond === undefined ? 100 : j.cond) < 74;
      // outro titular que ganharia trocando de lugar com ele
      let par = null; if (!so) S.forEach((q, k) => { if (k === i || q[0] === 'GOL') return; const o = t.jogadores.find(y => y.id === ids[k]); if (!o) return; const g = vale(o, s) + vale(j, q) - agora - vale(o, q); if (g >= 2.5 && (!par || g > par.g)) par = { j: o, vaga: q, g }; }); r.par = par;
      r.frase = x && x.ganho >= 2 ? `Eu colocaria o ${nome(x.j)} no lugar dele${cansado ? ': o ' + nome(j) + ' está cansado' : ''}. O time ganha ${x.ganho} de força nessa vaga.` : par ? `Eu trocaria ele de lugar com o ${nome(par.j)}: os dois rendem mais.` : !r.boa ? `Ele quebra o galho de ${POS[p][0].toLowerCase()}, mas rende mais de ${m.nome.toLowerCase()}.` : cansado && x ? `Ele é o melhor da posição, mas está cansado. Se quiser poupar, use o ${nome(x.j)}.` : `Está no lugar certo. Eu não mexeria.`;
    } else {
      const v = S.map((q, k) => { const o = t.jogadores.find(y => y.id === ids[k]); return { k, vaga: q, o, g: o && (o.pos === 'GOL') === (j.pos === 'GOL') && M.compat(j, q[0]) >= .9 ? Math.round(vale(j, q) - vale(o, q)) : -99 }; }).sort((a, b) => b.g - a.g)[0]; r.entra = v && v.g > -99 ? v : null;
      r.frase = !M.disponivel(j) ? 'Ele não pode jogar agora.' : v && v.g >= 2 ? `Ele merece ser titular: entraria no lugar do ${v.o.nome.split(' ').pop()} e o time ganharia ${v.g} de força.` : v && v.g > -6 ? `É uma boa opção para o segundo tempo, no lugar do ${v.o.nome.split(' ').pop()}.` : 'Hoje ele fica no banco. Os titulares estão bem à frente.';
    }
    return r;
  }
});
M.lugar = (j, s) => K.lugar(j, s);
if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
