/* RIVALIDADES: um sistema só para clube x clube, técnico x técnico e você x o seu rival pessoal. Cresce com o que acontece
   (clássico, eliminação, goleada, jogador que muda de lado, provocação), guarda a história de uma temporada para a outra e
   pesa na partida (torcida, nervosismo, confusão, preço do ingresso). Também cuida da semana de clássico, da polêmica do vídeo,
   do chapéu na janela e dos assuntos do momento. Completa a Carreira; sem tela (rivalidade-tela.js) e com as frases à parte
   (rivalidade-textos.js). Guarda em C.riv (clubes e assuntos), no técnico (h.sem, h.pos, h.pol, h.tecRiv, h.chapeu, h.juiz)
   e no atleta (e.arq = rival da carreira). Tudo opcional: save antigo abre e começa a contar dali. */
(function (raiz) {
'use strict';
const W = raiz.WFM, { Motor: M, Dados: D, Carreira: K } = W, T = W.TextosRivais, KC = W.COMPETICOES, E = W.ECONOMIA; if (!K || !T) return;
const antes = {}; for (const k of ['config', 'publico', 'registrar', 'transferir', 'antesDoJogo', 'vidaDaData', 'encerrar', 'novaTemporada', 'evoluir', 'escolherRival', 'demitir', 'assumir', 'limparVida', 'depoisDoJogoEu']) antes[k] = K[k];
const lim = M.clamp, r1 = v => Math.round(v * 10) / 10, vg = v => String(v).replace('.', ','), agora = C => C.temporada * 1000 + C.data, erro = e => { if (typeof console !== 'undefined') console.error('rivalidade:', e); };
const TRAD = 62, CLASSICO = 50, MAX_PARES = 36; // rivalidade de berço começa em 62; as outras viram clássico em 50
const NIVEIS = [[0, '🤝', 'Sem rixa'], [12, '🙄', 'Implicância'], [30, '😤', 'Bronca antiga'], [50, '⚔️', 'Rivalidade'], [70, '🔥', 'Clássico de arrepiar'], [88, '🌋', 'Clássico eterno']];
const FASES = [[0, '👀', 'Comparação'], [25, '⚔️', 'Rixa declarada'], [50, '🔥', 'Rivais de uma geração'], [75, '👑', 'Duelo de lendas']];
const FTEC = [[-100, '🤝', 'Respeito mútuo'], [-14, '😐', 'Conhecidos'], [20, '😒', 'Clima frio'], [35, '😠', 'Desafeto'], [65, '🌋', 'Inimigo de prancheta']];
const faixa = (v, n) => { let i = 0; v.forEach((x, k) => { if (n >= x[0]) i = k; }); return { i, de: v[i][0], ico: v[i][1], nome: v[i][2], prox: v[i + 1] || null }; };
const JEITOS = { marrento: ['😎', 'Marrento', 'provMarrento'], zoeiro: ['🤪', 'Zoeiro', 'provZoeiro'], certinho: ['🧐', 'Certinho', 'provCerto'], calado: ['🤐', 'Calado', 'provCalado'] };

function riv(C) { const R = C.riv = C.riv || {}; R.p = R.p || {}; R.ass = R.ass || []; R.us = R.us || []; return R; }
const paisDe = d => (D.LIGAS && D.LIGAS[d] || {}).pais || '';
const chave = (a, b) => a < b ? a + '|' + b : b + '|' + a, tag = s => String(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)).join('');
const tagT = t => t ? (x => x.length > 15 && t.sigla ? t.sigla : x)(tag(t.nome)) : '';
const troca = (s, m) => s.replace(/\{(\w+)\}/g, (x, k) => m[k] === undefined || m[k] === null ? x : String(m[k]));
function frase(C, k, rng, m) { // sorteia sem repetir as últimas usadas
  const v = T[k], us = riv(C).us, livres = v.map((_, i) => i).filter(i => !us.includes(k + i)), i = (livres.length ? livres : v.map((_, n) => n))[rng.int(livres.length || v.length)]; us.push(k + i); if (us.length > 90) us.splice(0, us.length - 90); return troca(v[i], m || {});
}
const nomes = (t, r, x) => ({ t: t && t.nome, r: r && r.nome, T: tagT(t), R: tagT(r), ...x });
const clubes = C => new Set(C.humanos.map(h => h.clube).concat((C.eus || (C.eu ? [C.eu] : [])).map(e => e.clube)).filter(Boolean)); // os clubes das pessoas
const oficial = j => !!(j && KC[j.comp] && !KC[j.comp].amistoso), ehAtl = (C, H) => !!C.eu && H === C.eu;
const base = (a, b) => K.rivais(a, b) ? TRAD : 0;
function par(C, a, b) { // o registro da dupla de clubes; nasce quando algo acontece
  const R = riv(C), k = chave(a.id, b.id); if (R.p[k]) return R.p[k]; const v = Object.keys(R.p); if (v.length >= MAX_PARES) { const meus = clubes(C), f = v.filter(q => !meus.has(q.split('|')[0]) && !meus.has(q.split('|')[1])), sai = (f.length ? f : v).sort((x, y) => R.p[x].n - R.p[y].n)[0]; delete R.p[sai]; }
  const p = { a: a.id < b.id ? a.id : b.id, n: base(a, b), v: [0, 0, 0], g: [0, 0], u: [], mem: [] }; p.b = p.a === a.id ? b.id : a.id; return R.p[k] = p;
}
const sobe = (p, d) => { p.n = r1(lim(p.n + (d > 0 ? d * (1 - p.n / 150) : d), 0, 100)); }, lembra = (C, p, ico, txt) => { p.mem.unshift({ a: K.ano(C), ico, txt }); p.mem.length = Math.min(8, p.mem.length); };
function efeito(C, H, x) { // mexe no técnico ou no atleta, conforme quem é
  if (!x) return; if (ehAtl(C, H)) return K.efeitoRede(C, x); const t = H.clube && K.time(C, H.clube); if (x.torcida) K.torcer(H, x.torcida); if (x.conf) K.confianca(H, x.conf); if (x.moral && t) K.animar(t, x.moral);
}
const NOMES_EF = { conf: ['Diretoria', 'Técnico'], torcida: ['Torcida', 'Torcida'], moral: ['Elenco', 'Ânimo'], fama: ['', 'Fama'], img: ['', 'Imagem'], seg: ['', 'Seguidores'] };
const efTxt = (x, atl) => Object.entries(x || {}).filter(([k, v]) => v && NOMES_EF[k] && NOMES_EF[k][atl ? 1 : 0]).map(([k, v]) => `${NOMES_EF[k][atl ? 1 : 0]} ${v > 0 ? '▲' : '▼'}`).join(' · ');
const rngDe = (C, ...x) => K.rng(C, 'riv', ...x), soma = (a, b) => { for (const k in b) a[k] = r1((a[k] || 0) + b[k]); return a; };

/* ---------- as escolhas da semana de clássico ---------- */
const SEM_TEC = {
  prov: { ico: '🎙️', tit: 'O que você responde?', ops: [['Devolver na mesma moeda', { torcida: 3 }, 'A torcida amou. O outro vestiário também: colaram a sua frase na porta.', 'Anima os dois lados. Perdendo, cobram você.'], ['Elogiar o adversário', { conf: 1.5, torcida: -1 }, 'A diretoria gostou. O seu elenco entra mais calmo.', 'Menos nervosismo no jogo.'], ['Colar a frase no nosso vestiário', { moral: 2 }, 'O elenco leu calado. Vai entrar mordido, e um pouco nervoso.', 'Mais forma, e um pouco mais de nervosismo.']] },
  cob: { ico: '📣', tit: 'E com a torcida?', ops: [['Abrir o treino', { torcida: 4 }, 'Teve festa no treino. A cobrança sobe junto: o elenco sentiu o peso.', 'Mais nervosismo no jogo.'], ['Treino fechado', { torcida: -2 }, 'Portão fechado e cabeça no jogo. Menos nervosismo.', 'Menos nervosismo no jogo.']] },
  ing: { ico: '🎟️', tit: 'Preço do ingresso no clássico', ops: [['Popular', { torcida: 3 }, 'Fila na porta desde cedo. Casa mais cheia e renda menor.', 'Mais gente, menos dinheiro.'], ['Normal', {}, 'Preço de sempre.'], ['Preço de clássico', { torcida: -3 }, 'A renda sobe. A torcida paga reclamando.', 'Mais dinheiro. Perdendo, a bronca é maior.']] }
};
const SEM_EU = {
  prov: { ico: '📱', tit: 'O que você responde?', ops: [['Prometer um gol', { fama: 1, torcida: 2, seg: 4000 }, 'Está gravado: se fizer, vira herói. Se não fizer, vira figurinha.', 'Se fizer, ganha em dobro. Se não, a torcida cobra.'], ['Mostrar respeito', { img: 2, conf: 1 }, 'Resposta madura. O técnico repostou.', 'Menos nervosismo no jogo.'], ['Treinar em silêncio', { moral: 2 }, 'Você treinou uma hora a mais. Chega mais afiado.', 'Você entra em melhor forma.']] },
  cob: { ico: '📣', tit: 'A torcida está no portão do CT', ops: [['Parar e dar autógrafos', { torcida: 3 }, 'Ninguém foi embora sem foto. O coração acelerou um pouco.', 'Um pouco mais nervoso no jogo.'], ['Fone de ouvido e foco', { torcida: -1 }, 'Você passou direto. Cabeça no lugar, menos nervosismo.', 'Menos nervosismo no jogo.']] }
};
const POL = { // polêmica do vídeo: [botão, efeito fixo ou função]
  tec: { contra: ['Pedir o áudio da cabine', 'Esbravejar na coletiva', 'Virar a página'], favor: ['Admitir que teve ajuda', 'Dizer que foi lance normal', 'Zoar a reclamação deles'] },
  eu: { contra: ['Pedir o áudio nas redes', 'Reclamar do juiz ao vivo', 'Virar a página'], favor: ['Admitir que teve ajuda', 'Dizer que foi lance normal', 'Zoar a reclamação deles'] }
};
const EV_ARQ = {
  lesao: { ico: '🩹', txt: '{p} se machucou e vai ficar fora por um bom tempo. A imprensa quer saber de você.', ops: [['Mandar uma mensagem de força', { img: 3, torcida: -.5 }, 18, -3, '{p} respondeu com um áudio de dois minutos. Tinha até risada.'], ['Postar foto treinando sorrindo', { fama: 2, img: -4, seg: 5000 }, -18, 7, 'Todo mundo entendeu a indireta. {p} imprimiu a foto.'], ['Não comentar', {}, 0, 0, 'O assunto passou. {p} anotou.']] },
  colega: { ico: '😳', txt: '{p} acabou de assinar com o seu clube. Os armários são vizinhos.', ops: [['Receber com um abraço', { conf: 3, moral: 3, img: 2 }, 22, -10, 'O abraço durou meio segundo, mas valeu capa.'], ['Avisar de quem é a vaga', { fama: 2, torcida: 2, conf: -2 }, -16, 10, 'O roupeiro trocou os armários de lugar. Por segurança.']] },
  selecao: { ico: '🌍', txt: 'Você e {p} foram convocados juntos. Sobrou um quarto de duas camas na concentração.', ops: [['Dividir o quarto', { img: 2, moral: 2 }, 20, -5, 'Ele ronca. Você contou para todo mundo. Ficaram quase amigos.'], ['Pedir outro quarto', { fama: 1, img: -1 }, -12, 5, 'O corredor do hotel virou notícia.']] }
};

Object.assign(K, {
  RIVALIDADE: { NIVEIS, FASES, FTEC, TRAD, CLASSICO, SEM_TEC, SEM_EU, POL, EV_ARQ, JEITOS }, efTxtRival: efTxt,
  // ---------- clube x clube ----------
  rivalidade(C, a, b) { if (!a || !b || a === b || a.selecao || b.selecao) return 0; const p = C.riv && C.riv.p && C.riv.p[chave(a.id, b.id)]; return p ? p.n : base(a, b); },
  ehClassico(C, a, b) { return !!(a && b) && (this.rivais(a, b) || this.rivalidade(C, a, b) >= CLASSICO); },
  pesoRivalidade(C, a, b) { const n = this.rivalidade(C, a, b); return this.rivais(a, b) ? .6 + Math.max(0, n - TRAD) * .003 : n >= CLASSICO ? .5 + (n - CLASSICO) * .003 : n >= 30 ? .27 + (n - 30) * .004 : .1; }, // entra no peso do jogo (vestiario.js)
  nivelRival: n => faixa(NIVEIS, n), faseRival: n => faixa(FASES, n), nivelTec: n => faixa(FTEC, n),
  retrospecto(C, meu, outro) { // a história vista do lado de "meu"
    const a = this.time(C, meu), b = this.time(C, outro); if (!a || !b) return null; const p = C.riv && C.riv.p && C.riv.p[chave(meu, outro)], n = this.rivalidade(C, a, b), i = !p || p.a === meu ? 0 : 1, u = p ? p.u.map(x => ({ ...x, g: i ? [x.g[1], x.g[0]] : x.g, s: i ? -x.s : x.s })) : [];
    let seq = 0, tabu = 0, inv = 0; for (const x of u) { if (!seq || Math.sign(seq) === x.s) seq += x.s; else break; if (!x.s) break; } for (const x of u) { if (x.s > 0) break; tabu++; } for (const x of u) { if (x.s < 0) break; inv++; }
    return { a, b, n, nivel: faixa(NIVEIS, n), trad: this.rivais(a, b), cl: this.ehClassico(C, a, b), v: p ? p.v[i ? 2 : 0] : 0, e: p ? p.v[1] : 0, d: p ? p.v[i ? 0 : 2] : 0, gp: p ? p.g[i] : 0, gc: p ? p.g[1 - i] : 0, u, seq, tabu, inv, mem: p ? p.mem : [] };
  },
  fraseRetro(R) { const j = R.v + R.e + R.d; return !j ? 'Vocês ainda não se enfrentaram nesta história.' : R.seq >= 3 ? `${R.seq} vitórias seguidas suas. Freguesia oficial.` : R.seq <= -3 ? `${-R.seq} derrotas seguidas. Alguém precisa parar isso.` : R.tabu >= 4 ? `${R.tabu} jogos sem ganhar deles. Virou tabu.` : R.inv >= 4 ? `${R.inv} jogos sem perder para eles.` : R.v > R.d ? `Você leva vantagem: ${R.v} a ${R.d}.` : R.v < R.d ? `Eles levam vantagem: ${R.d} a ${R.v}.` : 'Tudo igual até aqui.'; },
  rivaisDoClube(C, id) { // do mais quente ao mais morno
    const t = this.time(C, id), ids = new Set(); if (!t) return []; const R = C.riv && C.riv.p || {}; for (const k in R) if (R[k].a === id || R[k].b === id) ids.add(R[k].a === id ? R[k].b : R[k].a); if (t.rival && this.time(C, t.rival)) ids.add(t.rival);
    return [...ids].map(o => this.retrospecto(C, id, o)).filter(Boolean).sort((a, b) => b.n - a.n || (b.v + b.e + b.d) - (a.v + a.e + a.d));
  },
  momentoRival(C, usa) { const m = C.riv && C.riv.mom || null; if (m && usa) C.riv.mom = null; return m; }, // gancho das cenas: { k, jogo, a, b, venc, n, txt }

  // ---------- semana de clássico ----------
  proximoMeu(C, H) { const s = this.jogosDaData(C) || []; return s.find(j => !j.res && (j.casa === H.clube || j.fora === H.clube)) || null; },
  semanaRival(C, H) { // cria uma vez por jogo; devolve null quando o jogo é comum
    if (C.soCopa || C.fim || !H || !H.clube || H.semClube) return null; const j = this.proximoMeu(C, H); if (!oficial(j)) return null; if (H.sem && H.sem.jogo === j.id) return H.sem.nada ? null : H.sem;
    const t = this.time(C, H.clube), r = this.time(C, j.casa === t.id ? j.fora : j.casa), atl = ehAtl(C, H), A = atl ? this.arqEu(C) : null, cl = this.ehClassico(C, t, r), duelo = !!(A && this.clubeDe(C, A.id) === r), tc = !atl && !this.humano(C, r.id) && r.tec && !r.tec.int ? r.tec.n : null, TR = tc && H.tecRiv && H.tecRiv[tc], ree = !!(TR && TR.n >= 35);
    if (!cl && !duelo && !ree) { H.sem = { jogo: j.id, nada: 1 }; return null; }
    const g = rngDe(C, 'semana', j.id, atl && H.id || H.nome || ''), R = this.retrospecto(C, t.id, r.id), m = nomes(t, r, { n: atl ? this.eu(C).nome : H.nome, p: atl ? A && A.nome : tc }), S = { jogo: j.id, adv: r.id, tipo: cl ? 'classico' : duelo ? 'duelo' : 'reencontro', casa: j.casa === t.id ? 1 : 0, f: {}, cl: { meu: 0, dele: 0, nv: 1 }, red: [] };
    if (cl) { S.red = [['nos', frase(C, 'aquecNos', g, m)], ['eles', frase(C, 'aquecEles', g, m)], ['impr', frase(C, 'aquecImpr', g, m)], ['nos', frase(C, 'aquecNos', g, m)]]; const x = Math.max(R.tabu, -R.seq); S.cob = x >= 3 ? { k: 'mal', txt: frase(C, 'cobraMal', g, { ...m, x }) } : { k: R.seq >= 2 ? 'bem' : 'normal', txt: frase(C, R.seq >= 2 ? 'cobraBem' : 'cobraNormal', g, m) }; }
    if (duelo) S.prov = { de: 'riv', nome: A.nome, txt: frase(C, JEITOS[A.j][2], g, m) };
    else if (tc) S.prov = { de: 'tec', nome: tc, txt: TR && TR.n <= -14 || !TR && g.chance(.2) ? frase(C, 'tecRespeita', g, m) : frase(C, 'tecProvoca', g, m) };
    else S.prov = { de: 'torc', nome: `Torcida do ${r.nome}`, txt: frase(C, 'aquecEles', g, m) };
    if (cl && !atl) { S.ap = { i: this.sorteiaAposta(C, 'apostas', g) }; } else if (duelo) S.ap = { i: this.sorteiaAposta(C, 'apostasEu', g), eu: 1 };
    if (ree && !cl) this.noticia(C, '🧢', frase(C, 'tecReencontro', g, m), 'clube', 'Reencontro'); H.sem = S;
    if (cl) { this.assunto(C, 'classico' + j.id, frase(C, 'tagClassico', g, m), S.red[2][1], 90); if (atl) this.postRede(C, { tipo: 'fofoca', ico: '⚔️', txt: S.red[2][1], coms: S.red.filter(x => x[0] !== 'impr').map(x => ({ quem: x[0] === 'nos' ? '@arquibancada10' : '@rival_secador', txt: x[1], h: x[0] === 'nos' ? 1 : -1 })), nova: 1, curt: Math.round(900 + H.fama * 60) }); }
    return S;
  },
  sorteiaAposta(C, k, g) { const us = riv(C).us, v = T[k].map((_, i) => i).filter(i => !us.includes(k + i)), i = v.length ? v[g.int(v.length)] : g.int(T[k].length); us.push(k + i); return i; },
  textoAposta(C, S, H) { const x = T[S.ap.eu ? 'apostasEu' : 'apostas'][S.ap.i]; if (!x) return null; const A = S.ap.eu && this.arqEu(C); return troca(x, nomes(this.time(C, H.clube), this.time(C, S.adv), { p: A ? A.nome : '' })).split('|'); },
  opcoesSemana(C, H) { // o que ainda falta decidir: [{ k, ico, tit, ops: [[texto, efeito]] }]
    const S = this.semanaRival(C, H); if (!S) return []; const B = ehAtl(C, H) ? SEM_EU : SEM_TEC, v = [];
    if (S.prov && S.f.prov === undefined) v.push({ k: 'prov', ...B.prov }); if (S.cob && S.f.cob === undefined) v.push({ k: 'cob', ...B.cob });
    if (S.ap && S.f.ap === undefined) v.push({ k: 'ap', ico: '🤝', tit: `Aposta amigável: ${this.textoAposta(C, S, H)[0]}`, ops: [['Topar a aposta', {}, '', 'Ganhando, é festa. Perdendo, você paga.'], ['Melhor não', {}, '', 'Nada muda.']] });
    if (B.ing && S.tipo === 'classico' && S.casa && S.f.ing === undefined) v.push({ k: 'ing', ...B.ing }); return v;
  },
  responderSemana(C, H, k, i) { // devolve o que aconteceu
    const S = this.semanaRival(C, H), o = this.opcoesSemana(C, H).find(x => x.k === k), op = o && o.ops[i]; if (!op) return null; S.f[k] = i; const atl = ehAtl(C, H), t = this.time(C, H.clube), r = this.time(C, S.adv), P = par(C, t, r); efeito(C, H, op[1]);
    if (k === 'prov') { const alvo = S.prov.de, q = i === 0 ? 1 : i === 1 ? -1 : 0; if (i === 0) { S.cl.dele += 5; if (S.tipo !== 'reencontro') sobe(P, 3); } else if (i === 1) S.cl.nv *= .7; else { S.cl.meu += atl ? 6 : 4; if (!atl) S.cl.nv *= 1.2; } if (alvo === 'tec' && q) this.mexeTec(C, H, S.prov.nome, q > 0 ? 9 : -9, r); if (alvo === 'riv' && q) this.mexeArq(C, q > 0 ? 6 : -1, q > 0 ? -8 : 9); if (i === 0) this.noticia(C, '🎙️', atl ? `${this.eu(C).nome} promete gol contra o ${r.nome}.` : `${H.nome} rebate ${S.prov.de === 'torc' ? 'a torcida do ' + r.nome : S.prov.nome} e esquenta o jogo contra o ${r.nome}.`, 'entrevista', 'Provocação'); }
    if (k === 'cob') { if (i === 0) S.cl.nv *= 1.15; else S.cl.nv *= .75; }
    if (k === 'ap') { if (i === 0) this.noticia(C, '🤝', `Aposta fechada antes de ${t.nome} x ${r.nome}: ${this.textoAposta(C, S, H)[0]}.`, 'clube', 'Aposta amigável'); return i === 0 ? 'Aposta fechada. Agora é ganhar.' : 'Você preferiu não apostar. Alguém chamou de prudência.'; }
    return op[2] || '';
  },
  provocouNaImprensa(C, H, k) { // resposta dada na coletiva (vida.js)
    const S = this.semanaRival(C, H); if (k === 'juiz') { H.juiz = { k: .16, d: agora(C) }; return; } if (!S) return; const r = this.time(C, S.adv);
    if (k === 'prov') { S.cl.dele += 4; S.falou = 1; sobe(par(C, this.time(C, H.clube), r), 3); if (S.prov && S.prov.de === 'tec') this.mexeTec(C, H, S.prov.nome, 6, r); } else if (k === 'calma') S.cl.nv *= .85;
  },

  // ---------- técnico x técnico ----------
  mexeTec(C, h, nome, d, clube, mot) { const R = h.tecRiv = h.tecRiv || {}, x = R[nome] = R[nome] || { n: 0, v: [0, 0, 0] }; x.n = r1(lim(x.n + d, -60, 100)); x.t = C.temporada; if (clube) x.c = clube.id; if (mot) x.m = mot; const ks = Object.keys(R); if (ks.length > 14) delete R[ks.filter(k => k !== nome).sort((a, b) => Math.abs(R[a].n) - Math.abs(R[b].n))[0]]; return x; },
  desafetos(C, h) { return Object.entries(h.tecRiv || {}).map(([nome, x]) => { const t = C.times.find(c => c.tec && c.tec.n === nome && !c.tec.int); return { nome, ...x, nivel: faixa(FTEC, x.n), clube: t || null }; }).filter(x => x.n >= 12 || x.n <= -14 || x.v[0] + x.v[1] + x.v[2] >= 3).sort((a, b) => b.n - a.n); },
  demitir(C, h, motivo) { const id = h.clube, r = antes.demitir.call(this, C, h, motivo); try { const n = h.demissao && h.demissao.novo; h.sem = h.pos = h.pol = h.chapeu = null; if (id && n && !h.atleta) this.mexeTec(C, h, n, 32, this.time(C, id), `Assumiu o seu lugar no ${this.time(C, id).nome}`); } catch (e) { erro(e); } return r; },
  assumir(C, h, id) {
    const t = this.time(C, id), tc = t && t.tec && !t.tec.int && !this.humano(C, id) ? t.tec.n : null, ja = !!h.clube || h.jogos > 0 || (h.historico || []).length > 0, r = antes.assumir.call(this, C, h, id);
    if (r) { h.sem = h.pos = h.pol = h.chapeu = null; if (tc && ja && !C.soCopa) this.mexeTec(C, h, tc, 18, null, `Perdeu o cargo no ${t.nome} para você`); } return r;
  },

  // ---------- você x o seu rival ----------
  arqEu(C) { // o rival da carreira; save antigo vira a partir do rival da temporada
    const e = C.eu; if (!e || !this.extraEu) return null; const x = this.extraEu(C), rv = x.rival; if (rv && (!e.arq || e.arq.id !== rv.id)) { const p = this.jogador(C, rv.id); if (!p) return e.arq || null; e.arq = this.novoArq(C, p, rv); for (const h of x.rivHist.slice().reverse()) if (h.nome === rv.nome) this.anotaAno(e.arq, h); }
    return e.arq && !e.arq.fim ? e.arq : null;
  },
  novoArq(C, p, rv) { const js = Object.keys(JEITOS), c = this.clubeDe(C, p.id); return { id: p.id, nome: p.nome, t0: C.temporada, n: 12, tom: 0, j: js[M.hash(C.seed, p.id, 'jeito') % js.length], d: rv && rv.d ? rv.d.slice() : [0, 0, 0], ano: this.ano(C), v: 0, l: 0, h: [], lid: 0, c: c ? c.id : null }; },
  anotaAno(A, h) { A.h.unshift(h); A.h.length = Math.min(16, A.h.length); if (h.ven) A.v++; else A.l++; A.n = r1(lim(A.n + 9, 0, 100)); },
  mexeArq(C, n, tom) { const A = this.arqEu(C); if (!A) return; if (n) A.n = r1(lim(A.n + n * (n > 0 ? 1 - A.n / 160 : 1), 0, 100)); if (tom) A.tom = lim(A.tom + tom, -60, 60); },
  tomRival: A => A.tom >= 25 ? ['🤝', 'Rivais que se respeitam'] : A.tom <= -25 ? ['🧊', 'Não se cumprimentam'] : ['😐', 'Se olham de lado'],
  escolherRival(C) { // o mesmo rival volta todo ano, até um dos dois parar
    const e = C.eu, x = this.extraEu(C); this.arqEu(C); const A = e.arq;
    const t = this.meuClube(C), eu0 = this.eu(C), longe = A && !A.fim && t && eu0 && !(A.d[0] + A.d[1] + A.d[2]) && this.jogador(C, A.id) && (this.clubeDe(C, A.id) || {}).div !== t.div && A.t0 !== C.temporada; // um ano inteiro sem se cruzar e em outra liga: a imprensa arruma um rival de verdade
    if (A && !A.fim) A.t0 = C.temporada;
    const perto = longe && C.times.some(c => c.div === t.div && c !== t && !c.selecao && c.jogadores.some(p => p.pos === eu0.pos && !p.eu && Math.abs(M.geral(p) - M.geral(eu0)) <= 6));
    if (A && !A.fim && !perto) {
      const p = this.jogador(C, A.id), j = this.eu(C); if (p && j && (p.idade || 25) <= 38 && M.geral(j) - M.geral(p) <= 16) { x.rival = { id: p.id, nome: p.nome, t: C.temporada, d: [0, 0, 0] }; A.nome = p.nome; A.lid = 0; const c = this.clubeDe(C, p.id); this.noticia(C, '⚔️', `Mais um ano de ${j.nome} contra ${p.nome}${c ? ', do ' + c.nome : ''}. Placar das temporadas: ${A.v} a ${A.l}.`, 'clube', 'Rivalidade'); return x.rival; }
      if (j && A.h.length) this.noticia(C, '👋', frase(C, 'rivalDespede', rngDe(C, 'despede', A.id), { p: A.nome, n: j.nome }), 'clube', 'Fim de uma rivalidade'); (e.arqs = e.arqs || []).unshift({ nome: A.nome, v: A.v, l: A.l, d: A.d, de: A.ano, ate: this.ano(C) - 1, n: A.n }); e.arqs.length = Math.min(5, e.arqs.length); A.fim = 1;
    }
    const r = antes.escolherRival.call(this, C); if (r) { const p = this.jogador(C, r.id); if (p) e.arq = this.novoArq(C, p, r); } return r;
  },
  evoluir(C, f, chaveE) { // o rival cresce com você: quando fica para trás, corre atrás
    const r = antes.evoluir.call(this, C, f, chaveE); if (!C.eu) return r;
    this.cadaEu(C, () => { try { const A = this.arqEu(C), p = A && this.jogador(C, A.id), j = this.eu(C); if (!p || !j || p.eu || p.idade > 34) return; const g0 = M.geral(p), dif = M.geral(j) - g0; if (dif < 1) return; const alvo = Math.min(95, g0 + Math.min(3, Math.ceil(dif * .5))), as = D.PRINCIPAIS[p.pos]; for (let k = 0; k < 60 && M.geral(p) < alvo; k++) { const a = as[k % as.length]; p.attr[a] = Math.min(97, p.attr[a] + 1); } p.pot = Math.max(p.pot || 0, M.geral(p)); } catch (e) { erro(e); } }); return r;
  },
  responderArq(C, i) { const A = this.arqEu(C), X = A && A.ev && EV_ARQ[A.ev.k], o = X && X.ops[i]; if (!o) return null; A.ev = null; efeito(C, C.eu, o[1]); this.mexeArq(C, o[3], o[2]); return troca(o[4], { p: A.nome }); },
  eventoArq(C) { const A = C.eu && this.arqEu(C), X = A && A.ev && EV_ARQ[A.ev.k]; return X ? { ico: X.ico, txt: troca(X.txt, { p: A.nome }), ops: X.ops.map(o => [o[0], o[1]]) } : null; },
  aproximarArq(C, A) { // rival longe demais não disputa nada: na janela, quem já tem bola para isso assina com um time da sua liga, onde vai jogar
    const p = this.jogador(C, A.id), t = this.meuClube(C), c = p && this.clubeDe(C, A.id); if (!p || p.eu || p.fiel || !t || t.selecao || C.eu.semClube || A.apr === C.temporada || !this.janela(C) || c && (c.div === t.div || this.humano(C, c.id) || clubes(C).has(c.id))) return null; const g = M.geral(p);
    const v = C.times.filter(x => x.div === t.div && x !== t && !x.selecao && !this.humano(C, x.id) && !this.reserva(x)).map(x => [x, x.jogadores.filter(q => q.pos === p.pos).map(M.geral).sort((a, b) => b - a)[0] || 0]).filter(([x, m]) => m <= g + 3 && this.nivel(x) >= g - 9).sort((a, b) => (b[0].id === t.rival) - (a[0].id === t.rival) || this.nivel(b[0]) - this.nivel(a[0])); if (!v.length) return null; A.apr = C.temporada;
    const para = v[0][0].id === t.rival ? v[0][0] : v[rngDe(C, 'perto', A.id).int(Math.min(4, v.length))][0]; this.transferir(C, A.id, para.id, c ? Math.min(this.valor(p), Math.max(0, Math.round(para.caixa * .4))) : 0); return para;
  },
  diaDoArq(C) { // disputa de gols, vaga na seleção, lesão e mudança de clube, a cada data
    const e = C.eu, A = this.arqEu(C), j = this.eu(C), p = A && this.jogador(C, A.id); if (!p || !j || C.fim) return; this.aproximarArq(C, A); const g = rngDe(C, 'arq', C.data, A.id), a = this.numeros(j).gols, b = this.numeros(p).gols, d = Math.sign(a - b), m = { p: p.nome, n: j.nome, x: b, y: a }, posta = (ico, txt, h) => { this.noticia(C, ico, txt, 'clube', 'Seu rival'); this.postRede(C, { tipo: 'fofoca', ico, txt, coms: [{ quem: h > 0 ? '@fiel_desde_1999' : '@rival_secador', txt: h > 0 ? 'Aqui é {n}!'.replace('{n}', j.nome.split(' ')[0]) : 'Cadê o melhor da posição? 😂', h }], nova: 1, curt: Math.round(600 + e.fama * 50) }); };
    if (d && A.lid && d !== A.lid && Math.max(a, b) >= 4) { posta('⚽', frase(C, d > 0 ? 'vocePassou' : 'rivalPassou', g, m), d); this.mexeArq(C, 5, 0); efeito(C, e, d > 0 ? { fama: 1, torcida: 1 } : { moral: -2 }); } if (d) A.lid = d;
    const s = e.sel && C.selecoes && C.selecoes.find(q => q.id === e.sel.id), eu = s && e.sel.j ? 1 : 0, ele = s && s.jogadores.some(q => q.origem === A.id) ? 1 : 0, st = eu + ele * 2; if (ele) A.pais = 1;
    if (A.pais && A.sel !== undefined && st !== A.sel) { if (st === 1) { posta('🌍', `Você entra na lista da seleção e ${p.nome} fica fora. Era a mesma vaga.`, 1); this.mexeArq(C, 6, 0); } else if (st === 2) { posta('🌍', `${p.nome} está na seleção. Você ficou fora. O técnico jura que não foi pessoal.`, -1); this.mexeArq(C, 6, 0); efeito(C, e, { moral: -2 }); } else if (st === 3 && !A.ev) A.ev = { k: 'selecao', d: agora(C) }; } A.sel = st;
    if (p.lesao >= 4) { if (!A.les && !A.ev) A.ev = { k: 'lesao', d: agora(C) }; A.les = 1; } else if (!p.lesao) A.les = 0;
    const c = this.clubeDe(C, p.id), cid = c ? c.id : null; if (cid !== A.c) { if (cid && cid === e.clube) A.ev = { k: 'colega', d: agora(C) }; else if (c && A.c !== e.clube) { const meu = this.meuClube(C); posta('✍️', this.ehClassico(C, c, meu) ? `${p.nome} assina com o ${c.nome}, justo o rival do ${meu.nome}. Isso foi pessoal.` : `${p.nome} vai jogar no ${c.nome}. O empresário dele perguntou quanto você ganha.`, -1); this.mexeArq(C, this.ehClassico(C, c, meu) ? 12 : 2, 0); } A.c = cid; }
    if (A.ev && agora(C) - A.ev.d > 6) A.ev = null;
  },
  depoisDoJogoEu(C, jogo, partida, x, fora) {
    const e = C.eu, A0 = this.arqEu && this.arqEu(C), rv = e.extra && e.extra.rival, d0 = rv ? rv.d.slice() : null, r = antes.depoisDoJogoEu.call(this, C, jogo, partida, x, fora);
    try { this.fimDaSemanaEu(C, jogo, partida, x, A0 && rv && d0 ? [0, 1, 2].find(k => rv.d[k] !== d0[k]) : undefined); } catch (y) { erro(y); } return r;
  },
  fimDaSemanaEu(C, jogo, partida, x, duelo) {
    const e = C.eu, u = e.ult || {}, S = e.sem && e.sem.jogo === jogo.id && !e.sem.nada ? e.sem : null, A = this.arqEu(C), j = this.eu(C); if (x.sel || !u.jogo) return; e.juiz = null; const outro = this.time(C, x.L === 'CASA' ? jogo.fora : jogo.casa), s = jogo.res.vencedor ? jogo.res.vencedor === x.L ? 1 : -1 : 0, li = [], ef = {}, g = rngDe(C, 'fimEu', jogo.id, e.id || ''), m = nomes(x.t, outro, { p: A ? A.nome : '', n: j.nome });
    if (u.gols && (e.exs || []).includes(outro.id)) { this.noticia(C, '📜', `Lei do ex: ${j.nome} marca contra o ${outro.nome}. Comemorou baixinho, com as mãos altas.`, 'clube', 'Lei do ex'); soma(ef, { fama: 1.5, torcida: 1.5 }); li.push('📜 Lei do ex: você marcou contra o seu antigo clube.'); }
    if (duelo !== undefined && A) { A.d[duelo]++; this.mexeArq(C, duelo === 1 ? 3 : 6, 0); const txt = duelo === 1 ? '' : frase(C, duelo ? 'rivalVenceu' : 'rivalPerdeu', g, m); if (txt) { li.push('⚔️ ' + txt); this.postRede(C, { tipo: 'fofoca', ico: '⚔️', txt, coms: [], nova: 1, curt: Math.round(900 + e.fama * 60) }); } }
    if (S) {
      if (S.f.prov === 0 && u.jogou) { const ok = u.gols > 0; soma(ef, ok ? { fama: 3, torcida: 4, seg: 9000 } : { torcida: -3, fama: -.5 }); li.push(ok ? '✅ Prometeu e cumpriu: gol seu. A frase virou camiseta.' : '❌ Prometeu gol e não fez. A frase virou figurinha.'); }
      if (S.ap && S.f.ap === 0) { const v = duelo === undefined ? s : duelo === 0 ? 1 : duelo === 2 ? -1 : 0, a = this.textoAposta(C, S, e); if (v) { li.push('🤝 ' + a[v > 0 ? 1 : 2]); soma(ef, v > 0 ? { fama: 2, moral: 4, seg: 5000 } : { moral: -3, img: 1 }); this.mexeArq(C, 2, 6); } else li.push('🤝 Empate na aposta: ninguém paga nada.'); }
    }
    if (li.length || S) { efeito(C, e, ef); e.pos = { jogo: jogo.id, s, tipo: S ? S.tipo : 'duelo', a: x.t.id, b: outro.id, li, ef, d: agora(C) }; }
  },

  // ---------- depois de cada jogo dos clubes das pessoas ----------
  registrar(C, jogo, partida, disputa) {
    const novo = !jogo.res, r = antes.registrar.call(this, C, jogo, partida, disputa); if (novo && !C.soCopa && oficial(jogo)) try { this.anotarConfronto(C, jogo, partida); } catch (e) { erro(e); } return r;
  },
  anotarConfronto(C, jogo, partida) {
    const a = this.time(C, jogo.casa), b = this.time(C, jogo.fora), meus = clubes(C); if (!a || !b || a.selecao || b.selecao || !meus.has(a.id) && !meus.has(b.id)) return;
    const P = par(C, a, b), i = P.a === a.id ? 0 : 1, { CASA: x, FORA: y } = jogo.res.placar, venc = jogo.res.vencedor, s = venc === 'CASA' ? 1 : venc === 'FORA' ? -1 : 0, n0 = P.n, cl0 = this.ehClassico(C, a, b), R = M.resumo(partida), g = rngDe(C, 'conf', jogo.id), ga = venc === 'CASA' ? a : b, pe = ga === a ? b : a, sal = Math.abs(x - y), F = KC[jogo.comp];
    P.v[s === 0 ? 1 : (s > 0) === !i ? 0 : 2]++; P.g[i] += x; P.g[1 - i] += y; P.u.unshift({ t: C.temporada, a: this.ano(C), c: jogo.comp === 'liga' ? 'liga' : jogo.comp, g: i ? [y, x] : [x, y], s: i ? -s : s, m: i ? 0 : 1 }); P.u.length = Math.min(10, P.u.length);
    let d = n0 >= 25 ? 1.8 : .5, k = null; const mata = jogo.comp !== 'liga' && !jogo.rodada && jogo.perna === jogo.pernas - 1, conf = mata && C[jogo.comp] && C[jogo.comp][jogo.fase] && C[jogo.comp][jogo.fase].conf[jogo.conf], fin = mata && jogo.fase === F.fases.length - 1;
    if (conf && conf.vencedor) { const v = conf.vencedor === a.id ? a : b, q = v === a ? b : a; d += fin ? 22 : 14; k = fin ? 'final' : 'eliminou'; lembra(C, P, fin ? '🏆' : '🚪', `${v.nome} ${fin ? 'ganha o título em cima do' : 'elimina o'} ${q.nome} na ${this.curtoComp ? this.curtoComp(jogo.comp) : F.nome}.`); const eu = meus.has(q.id) && !meus.has(v.id); if (!fin) this.noticia(C, '🚪', frase(C, eu ? 'memEliminado' : 'memElimina', g, nomes(eu ? q : v, eu ? v : q)), 'jogos', 'Rivalidade'); }
    if (sal >= 3) { d += sal >= 4 ? 7 : 4; if (sal >= 4) lembra(C, P, '😱', `Goleada: ${ga.nome} ${Math.max(x, y)} x ${Math.min(x, y)} ${pe.nome}.`); }
    const gols = partida.eventos.filter(e => e.tipo === 'GOL'), ult = gols[gols.length - 1]; if (sal === 1 && ult && ult.time === venc && ult.minuto >= 85) { d += 5; const q = ga.jogadores.find(z => z.id === ult.autor); lembra(C, P, '⏱️', `${q ? q.nome : ga.nome} decide aos ${ult.minuto} para o ${ga.nome}.`); }
    if (R.CASA.vermelhos + R.FORA.vermelhos) d += 3; if (partida.eventos.some(e => e.tipo === 'CONFUSAO')) d += 4; sobe(P, d);
    if (!cl0 && P.n >= CLASSICO) { k = k || 'nasceu'; const t = meus.has(a.id) ? a : b; this.noticia(C, '⚔️', frase(C, 'nasceu', g, nomes(t, t === a ? b : a)), 'clube', 'Nasce um clássico'); lembra(C, P, '⚔️', 'O confronto passa a ser tratado como clássico.'); }
    if (cl0 || k) riv(C).mom = { k: k || (s ? 'classico' : 'empate'), jogo: jogo.id, a: a.id, b: b.id, venc: s ? ga.id : null, n: P.n, trad: this.rivais(a, b) ? 1 : 0, d: agora(C) };
    for (const [L, t, o] of [['CASA', a, b], ['FORA', b, a]]) if (meus.has(t.id)) {
      const sm = L === 'CASA' ? s : -s, h = this.humano(C, t.id), H = h && !h.atleta && C.humanos.includes(h) ? h : null, mN = nomes(t, o);
      if (H) this.fimDaSemana(C, H, jogo, t, o, sm, mata, sal, g); this.verPolemica(C, H, jogo, partida, L, t, o, sm, sal, g);
      if (cl0) { this.assunto(C, 'pos' + jogo.id, frase(C, sm > 0 ? 'tagVenceu' : sm < 0 ? 'tagPerdeu' : 'tagClassico', g, mN), frase(C, sm > 0 ? 'posGanhou' : sm < 0 ? 'posPerdeu' : 'posEmpatou', g, mN), 100); }
      const mx = R[L].xg, dx = R[L === 'CASA' ? 'FORA' : 'CASA'].xg, f = z => vg(z.toFixed(1)); if (sm < 0 && mx - dx >= .9 || sm > 0 && dx - mx >= .9) { const pd = sm < 0; this.assunto(C, 'xg' + jogo.id, frase(C, pd ? 'tagXgPerdeu' : 'tagXgVenceu', g, mN), frase(C, pd ? 'txtXgPerdeu' : 'txtXgVenceu', g, { ...mN, x: f(mx), y: f(dx) }), 45); if (H && pd) { this.confianca(H, 1.2); this.noticia(C, '📊', `A diretoria do ${t.nome} viu os números da derrota: o time criou mais (${f(mx)} a ${f(dx)} em gols esperados). A cobrança veio menor.`, 'clube', 'Estatística'); } }
    }
  },
  fimDaSemana(C, h, jogo, t, o, s, mata, sal, g) {
    const S = h.sem && h.sem.jogo === jogo.id && !h.sem.nada ? h.sem : null, li = [], ef = {}, tc = !this.humano(C, o.id) && o.tec && !o.tec.int ? o.tec.n : null; h.juiz = null;
    if (tc) { const q = this.mexeTec(C, h, tc, (this.ehClassico(C, t, o) ? 5 : 1.5) + (mata ? 9 : 0) + (sal >= 3 ? 5 : 0), o); q.v[s > 0 ? 0 : s < 0 ? 2 : 1]++; }
    if (!S) return; const prov = S.f.prov === 0 || S.falou;
    if (prov && s) { soma(ef, s > 0 ? { torcida: 3, moral: 2 } : { torcida: -4, conf: -1.5 }); li.push(s > 0 ? `🎙️ Você falou, o time cumpriu. ${S.prov ? S.prov.nome : 'O outro lado'} cancelou a coletiva.` : '🎙️ Você provocou e perdeu. A frase passou no telão deles, em repetição.'); }
    if (S.cob && S.cob.k === 'mal' && s) { soma(ef, s > 0 ? { torcida: 5 } : { torcida: -3, conf: -1 }); li.push(s > 0 ? '📣 Acabou o tabu! A torcida que cobrava agora manda flores.' : '📣 A cobrança virou bronca. O muro do CT ganhou texto novo.'); }
    if (S.ap && S.f.ap === 0) { const a = this.textoAposta(C, S, h); if (s) { li.push('🤝 ' + a[s > 0 ? 1 : 2]); soma(ef, s > 0 ? { torcida: 3 } : { torcida: -1.5 }); this.noticia(C, '🤝', a[s > 0 ? 1 : 2], 'clube', 'Aposta paga'); } else { li.push('🤝 Deu empate: os dois clubes pagam metade e ninguém ri.'); soma(ef, { torcida: 1 }); } }
    if (S.f.ing === 2 && s < 0) { soma(ef, { torcida: -2 }); li.push('🎟️ Ingresso caro e derrota: a conta chegou na arquibancada.'); }
    efeito(C, h, ef); h.pos = { jogo: jogo.id, s, tipo: S.tipo, a: t.id, b: o.id, li, ef, d: agora(C) };
  },

  // ---------- polêmica do vídeo ----------
  verPolemica(C, H, jogo, partida, L, t, o, s, sal, g) {
    const R = riv(C); if (sal > 1 || agora(C) - (R.pol || -99) < 4) return; let v = null; for (const e of partida.eventos) { if (e.tipo === 'VAR' && e.resultado === 'ANULADO' && e.lance === 'GOL') { if (e.time === L && s <= 0) v = ['contra', 'varContra', e]; else if (e.time !== L && s >= 0) v = ['favor', 'varFavor', e]; } }
    if (!v && sal === 1) { const p = partida.eventos.find(e => e.tipo === 'GOL' && e.penalti && e.minuto >= 55); if (p && (p.time === L) === s > 0) v = [s > 0 ? 'favor' : 'contra', s > 0 ? 'penFavor' : 'penContra', p]; } if (!v) return;
    R.pol = agora(C); const txt = frase(C, v[1], g, nomes(t, o, { x: v[2].minuto })), poe = X => { X.pol = { jogo: jogo.id, adv: o.id, k: v[0], txt, juiz: (partida.cfg.arbitro || {}).nome || 'o juiz', d: agora(C) }; };
    if (H) poe(H); if (C.eu) this.cadaEu(C, e => { if (e.clube === t.id) poe(e); }); sobe(par(C, t, o), 4); this.assunto(C, 'var' + jogo.id, frase(C, 'tagVar', g, {}), txt, 80); this.noticia(C, '📺', txt, 'jogos', 'Polêmica do vídeo');
  },
  opcoesPolemica(C, H) { return H.pol ? POL[ehAtl(C, H) ? 'eu' : 'tec'][H.pol.k] : []; },
  responderPolemica(C, H, i) {
    const x = H.pol, atl = ehAtl(C, H); if (!x || !(i >= 0 && i < 3)) return null; H.pol = null; const t = this.time(C, H.clube), o = this.time(C, x.adv), P = o && par(C, t, o), g = rngDe(C, 'pol', x.jogo, i), R = (ef, txt) => { efeito(C, H, ef); return { txt, ef }; };
    if (x.k === 'contra') {
      if (i === 0) { const ok = g.chance(.5), f = frase(C, ok ? 'audioBom' : 'audioRuim', g, {}); this.noticia(C, '🎧', f, 'jogos', 'Áudio da cabine'); return R(ok ? { torcida: 4, conf: 1.5, img: 1 } : { torcida: 1, conf: -1, img: -1 }, f); }
      if (i === 1) { H.juiz = { k: .16, d: agora(C) }; if (!atl) { const m = Math.max(1, Math.round(this.folha(t) * .002)); this.lancar(t, 'Multa por reclamação', -m); return R({ torcida: 5, conf: -1.5 }, `A torcida aplaudiu de pé. Multa de ${this.dinheiro(m)}, e o próximo juiz já entra de cara fechada.`); } return R({ torcida: 4, fama: 2, conf: -1.5, img: -2, seg: 5000 }, 'O corte do vídeo rodou o país. O próximo juiz já entra de cara fechada.'); }
      return R({ moral: 3, torcida: -1 }, 'Você encerrou o assunto. O elenco voltou a treinar mais leve.');
    }
    if (i === 0) { sobe(P, -5); return R(atl ? { img: 4, torcida: -1 } : { torcida: -1.5, conf: 1 }, `Honesto. A torcida do ${o.nome} não sabia o que fazer com isso.`); }
    if (i === 1) { sobe(P, 3); return R({ torcida: 2 }, 'Lance normal, vida normal. Ninguém acreditou, mas funcionou.'); }
    sobe(P, 8); return R(atl ? { fama: 3, torcida: 3, img: -3, seg: 6000 } : { torcida: 4, conf: -2 }, `O ${o.nome} imprimiu a sua frase. O próximo jogo já esquentou.`);
  },

  // ---------- chapéu na janela ----------
  verChapeu(C, h) {
    const x = h.chapeu; if (x) { if (x.vence <= C.data || !this.janela(C)) this.responderChapeu(C, h, 1); return; } const t = h.clube && this.time(C, h.clube), jan = C.temporada * 2 + (C.data > C.calendario.length * .4 ? 1 : 0); if (!t || h.chJ === jan || !this.janela(C)) return;
    const g = rngDe(C, 'chapeu', C.data, h.nome), falta = this.infoJanela ? this.infoJanela(C).falta : 9; if (falta < 2 || !g.chance(falta <= 3 ? .5 : .14)) return;
    const b = this.rivaisDoClube(C, t.id).map(r => r.b).find(q => !this.humano(C, q.id) && !this.semLiga(q)); if (!b) return; const nv = this.nivel(t), serve = (j, a) => a && a !== b && a !== t && !a.selecao && !this.humano(C, a.id) && !j.fiel && !j.eu && j.idade <= 32 && M.geral(j) >= nv - 1 && M.geral(j) <= nv + 6 && this.querVir(C, j, a, t);
    let j = null, a = null; for (const s of C.espec || []) if (s.h === h.nome && s.tipo === 'vem') { const p = this.jogador(C, s.j), c = p && this.clubeDe(C, p.id); if (p && serve(p, c)) { j = p; a = c; break; } } for (let k = 0; k < 80 && !j; k++) { const c = g.item(C.times), p = c.jogadores.length && g.item(c.jogadores); if (p && serve(p, c)) { j = p; a = c; } } if (!j) return;
    h.chJ = jan; h.chapeu = { j: j.id, para: b.id, v: Math.max(1, Math.round(this.pedido(C, j, a) * 1.1)), txt: frase(C, 'chapeu', g, nomes(t, b, { x: j.nome })), vence: C.data + 2 }; this.noticia(C, '🎩', h.chapeu.txt, 'mercado', 'Chapéu à vista');
  },
  chapeuDe(C, h) { const x = h && h.chapeu, j = x && this.jogador(C, x.j), a = j && this.clubeDe(C, x.j), b = x && this.time(C, x.para), t = h && h.clube && this.time(C, h.clube); if (!j || !b || !t || a === b || a === t || !this.janela(C)) return null; const falta = t.caixa < x.v ? 'O caixa não cobre.' : t.jogadores.length >= E.elencoMax ? 'O elenco está cheio.' : ''; return { ...x, jog: j, a, b, falta }; },
  responderChapeu(C, h, i) { // 0 cobre, 1 deixa ir, 2 blefa
    const x = this.chapeuDe(C, h), t = h.clube && this.time(C, h.clube); if (!x) { h.chapeu = null; return null; } if (i === 0 && x.falta) return x.falta; h.chapeu = null; const P = par(C, t, x.b), g = rngDe(C, 'chapeuR', x.j), m = nomes(t, x.b, { x: x.jog.nome });
    if (i === 0) { this.transferir(C, x.j, t.id, x.v); this.torcer(h, 5); sobe(P, 9); const f = frase(C, 'chapeuDeu', g, m); lembra(C, P, '🎩', `O ${t.nome} tira ${x.jog.nome} da mão do ${x.b.nome}.`); this.noticia(C, '🎩', f, 'clube', 'Chapéu'); this.assunto(C, 'chapeu' + x.j, '#ChapéuDo' + tagT(t), f, 85); return f; }
    const blefe = i === 2, caiu = blefe && g.chance(.55); this.transferir(C, x.j, x.b.id, Math.round(x.v * (caiu ? 1.35 : 1))); sobe(P, caiu ? 6 : 8); this.torcer(h, caiu ? 1.5 : blefe ? -3 : -2); const f = frase(C, 'chapeuLevou', g, m); lembra(C, P, '🎩', `O ${x.b.nome} dá um chapéu no ${t.nome} por ${x.jog.nome}.`); this.noticia(C, '🎩', f, 'clube', 'Chapéu'); this.assunto(C, 'chapeu' + x.j, '#ChapéuNo' + tagT(t), f, 85);
    return caiu ? `O blefe colou: o ${x.b.nome} pagou ${this.dinheiro(Math.round(x.v * 1.35))}. Caro, para um chapéu.` : blefe ? 'Eles não caíram no blefe e levaram pelo preço combinado.' : f;
  },

  // ---------- assuntos do momento ----------
  assunto(C, k, tg, txt, w) { const R = riv(C); R.ass = R.ass.filter(a => a.k !== k); R.ass.unshift({ k, tag: tg, txt, w, d: agora(C) }); if (R.ass.length > 14) R.ass.length = 14; },
  assuntosDoMomento(C) { const h = agora(C); return (C.riv && C.riv.ass || []).filter(a => h - a.d >= 0 && h - a.d <= 4).map(a => ({ ...a, p: a.w / (1 + (h - a.d) * .5), posts: Math.round(a.w * a.w * (6 + M.hash(a.k) % 9) / (1 + (h - a.d) * .4)) })).sort((a, b) => b.p - a.p).slice(0, 5); },
  podeNoAssunto(C, H) { return H.assD !== agora(C); },
  entrarNoAssunto(C, H, k, modo) { // uma postagem por data: meme arrisca, opinião séria é segura
    const a = this.assuntosDoMomento(C).find(x => x.k === k); if (!a || !this.podeNoAssunto(C, H)) return null; H.assD = agora(C); const atl = ehAtl(C, H), g = rngDe(C, 'assunto', k, C.data, modo, atl && H.id || ''); let ef, txt;
    if (modo === 'meme') { const ok = g.chance(.62); ef = ok ? { torcida: 2, fama: 1, seg: 5000 } : { torcida: -1, img: -2, conf: atl ? 0 : -1 }; txt = frase(C, ok ? 'memeBom' : 'memeRuim', g, {}); if (/^(classico|pos)/.test(k) && H.clube) { const r = this.rivaisDoClube(C, H.clube)[0]; if (r) sobe(par(C, r.a, r.b), 2); } }
    else { ef = { torcida: .5, conf: .5, img: 1, seg: 1200 }; txt = frase(C, 'serioBom', g, {}); }
    efeito(C, H, ef); if (atl) this.postRede(C, { tipo: 'jogo', ico: modo === 'meme' ? '😂' : '💬', txt: `${a.tag} ${modo === 'meme' ? 'Desculpa, eu precisava postar isso. 😂' : 'Futebol é paixão, mas com respeito. Bora jogar.'}`, coms: [{ quem: '@resenhaFC', txt, h: ef.torcida > 0 ? 1 : -1 }], nova: 1, curt: Math.round((ef.torcida > 0 ? 2400 : 300) + H.fama * 70) }); return { txt, ef };
  },
  gerarAssuntos(C, c) { // o que aconteceu de verdade na data vira assunto
    const g = rngDe(C, 'gera', C.data), divs = [...new Set([...clubes(C)].map(id => (this.time(C, id) || {}).div))].filter(d => C.ligas[d]), d = divs[0]; if (d === undefined) return;
    if (c.comp === 'liga') { const js = (C.ligas[d][c.i] || []).filter(j => j.res), x = js.filter(j => Math.abs(j.res.placar.CASA - j.res.placar.FORA) >= 5)[0]; if (x) { const v = x.res.placar.CASA > x.res.placar.FORA, a = this.time(C, v ? x.casa : x.fora), b = this.time(C, v ? x.fora : x.casa), pl = `${Math.max(x.res.placar.CASA, x.res.placar.FORA)} a ${Math.min(x.res.placar.CASA, x.res.placar.FORA)}`; this.assunto(C, 'goleada', '#' + pl.replace(/ /g, ''), frase(C, 'txtGoleada', g, { x: a.nome, y: pl, r: b.nome }), 60); }
      if (c.i > 4 && c.i % 5 === 0) { const a = this.artilheiros(C, this.DIV[d])[0]; if (a && a.clube) this.assunto(C, 'artilheiro', '#' + tag(a.nome.split(' ').pop()) + 'NelesTodos', frase(C, 'txtLider', g, { x: a.nome, y: a.gols }), 40); } }
    const q = (C.plantoes || []).slice(-1)[0], tq = q && this.time(C, q.clube); if (q && tq && q.nome !== riv(C).ultTec && paisDe(tq.div) === paisDe(d)) { riv(C).ultTec = q.nome; this.assunto(C, 'tecnico', '#Fora' + tag(q.nome.split(' ').pop()), frase(C, 'txtTecnico', g, { x: q.nome, r: tq.nome }), 50); }
    const bo = (C.boatos || []).slice(-1)[0], bj = bo && this.jogador(C, bo.j), bt = bo && this.time(C, bo.para); if (bj && bt && g.chance(.7)) this.assunto(C, 'boato', '#' + tag(bj.nome.split(' ').pop()) + 'No' + tagT(bt), frase(C, 'txtBoato', g, { x: bj.nome, r: bt.nome }), 38);
    if (C.eu && this.janela(C)) this.cadaEu(C, e => { const jan = C.temporada * 2 + (C.data > C.calendario.length * .4 ? 1 : 0), t = this.meuClube(C), g2 = rngDe(C, 'boatoEu', C.data, e.id || ''); if (e.boJ === jan || e.fama < 6 || !g2.chance(.18)) return; const o = t.rival && this.time(C, t.rival) || null; if (!o) return; e.boJ = jan; this.postRede(C, { tipo: 'fofoca', ico: '✈️', txt: frase(C, 'txtBoato', g2, { x: this.eu(C).nome, r: o.nome }), coms: [{ quem: '@fiel_desde_1999', txt: 'Para o rival NÃO. Eu devolvo a sua camisa autografada.', h: -1 }], pede: 'janela', nova: 1, curt: Math.round(1500 + e.fama * 80) }); });
  },

  // ---------- encaixe ----------
  config(C, jogo, op) {
    const c = antes.config.call(this, C, jogo, op); if (C.soCopa || !oficial(jogo)) return c;
    try {
      const a = this.time(C, jogo.casa), b = this.time(C, jogo.fora); if (a.selecao || b.selecao) return c; const n = this.rivalidade(C, a, b), cl = this.ehClassico(C, a, b);
      if (cl) { c.regras.classico = true; c.quente = Math.max(c.quente || 0, .95); } else if (n >= 30) c.quente = Math.max(c.quente || 0, .35);
      if (n >= 12) { const R = this.retrospecto(C, a.id, b.id); c.rivalidade = { n, nivel: R.nivel.i, nome: R.nivel.nome, trad: R.trad ? 1 : 0, v: [R.v, R.e, R.d] }; } // para a entrada, a narração e as cenas
      for (const L of ['casa', 'fora']) {
        const O = L === 'casa' ? 'fora' : 'casa', lado = c[L].time, outro = c[O].time, h = this.humano(C, lado.id), soma2 = (j, v) => { j.forma = lim((j.forma === undefined ? 50 : j.forma) + v, 0, 100); }, nervo = (j, k) => { if (j.nervo) { j.nervo = Math.round(j.nervo * k * 100) / 100; if (j.nervo > 1) j.nervo = 1; } }, juiz = H => { if (H.juiz && c.arbitro) c.arbitro = { ...c.arbitro, rigor: lim((c.arbitro.rigor || .5) + H.juiz.k, 0, 1) }; };
        if (h && !h.atleta && C.humanos.includes(h) && h.clube === lado.id) { juiz(h); const S = h.sem; if (S && S.jogo === jogo.id && S.cl) { if (S.cl.meu || S.cl.nv !== 1) lado.jogadores.forEach(j => { soma2(j, S.cl.meu); nervo(j, S.cl.nv); }); if (S.cl.dele) outro.jogadores.forEach(j => soma2(j, S.cl.dele)); } }
        if (C.eu) this.cadaEu(C, e => { if (e.clube !== lado.id) return; juiz(e); const S = e.sem, j = lado.jogadores.find(x => x.id === (e.id || 'eu_1')); if (!j || !S || S.jogo !== jogo.id || !S.cl) return; soma2(j, S.cl.meu); nervo(j, S.cl.nv); if (S.cl.dele && e.arq) { const p = outro.jogadores.find(x => x.id === e.arq.id); if (p) soma2(p, S.cl.dele * 1.5); } });
      }
    } catch (e) { erro(e); } return c;
  },
  publico(C, jogo) { // clássico quente enche mais; no clássico em casa você escolhe o preço
    const r = antes.publico.call(this, C, jogo); if (C.soCopa || !oficial(jogo) || !r || !r.pessoas) return r; const t = this.time(C, jogo.casa), v = this.time(C, jogo.fora); if (t.selecao || v.selecao) return r; const n = this.rivalidade(C, t, v), h = this.humano(C, t.id), S = h && h.sem && h.sem.jogo === jogo.id ? h.sem : null, ing = S && S.f ? S.f.ing : undefined, f = (1 + Math.max(0, n - (this.rivais(t, v) ? TRAD : 20)) / 220) * (ing === 0 ? 1.12 : ing === 2 ? .92 : 1), k = ing === 0 ? .62 : ing === 2 ? 1.4 : 1; if (f === 1 && k === 1) return r;
    const p = Math.min(t.capacidade, Math.round(r.pessoas * f)), q = Math.max(p, Math.min(r.pessoas, t.capacidade) * (f < 1 ? 0 : 1)); return { ...r, pessoas: q, taxa: q / t.capacidade, renda: Math.round(r.renda * q / r.pessoas * k) };
  },
  transferir(C, id, para, valor) {
    const x = this.indice(C).get(id), j = x && x.j, de = x && x.t, b = para ? this.time(C, para) : null, r = antes.transferir.call(this, C, id, para, valor);
    try { if (j && de && b && de !== b && !C.soCopa && this.clubeDe(C, id) === b) { const meus = clubes(C); if (C.eu) this.cadaEu(C, e => { if ((e.id || 'eu_1') === id) e.exs = [de.id].concat((e.exs || []).filter(q => q !== de.id && q !== b.id)).slice(0, 5); }); if ((meus.has(de.id) || meus.has(b.id)) && (M.geral(j) >= this.nivel(de) - 2 || j.eu)) { const n = this.rivalidade(C, de, b), P = n >= 12 || j.eu ? par(C, de, b) : null; if (P) { sobe(P, n >= 30 ? 14 : 6); lembra(C, P, '✍️', `${j.nome} troca o ${de.nome} pelo ${b.nome}.`); } } } } catch (e) { erro(e); } return r;
  },
  antesDoJogo(C) { const r = antes.antesDoJogo.call(this, C); if (!C.soCopa && C.data < C.calendario.length) this.cadaPessoa(C, H => this.semanaRival(C, H)); return r; },
  cadaPessoa(C, f) { try { C.humanos.forEach(h => { if (h.clube && !h.atleta) f(h); }); if (C.eu) this.cadaEu(C, e => { if (this.eu(C)) f(e); }); } catch (e) { erro(e); } },
  vidaDaData(C, c) {
    const r = antes.vidaDaData.call(this, C, c); if (C.soCopa) return r; try { this.gerarAssuntos(C, c); if (C.eu) this.cadaEu(C, () => this.diaDoArq(C)); C.humanos.forEach(h => { if (h.clube && !h.atleta) this.verChapeu(C, h); }); this.cadaPessoa(C, H => { const h = agora(C); if (H.pol && h - H.pol.d > 2) H.pol = null; if (H.pos && h - H.pos.d > 2) H.pos = null; }); } catch (e) { erro(e); } return r;
  },
  encerrar(C) { // balanço do ano: título disputado ponto a ponto e placar da temporada contra o rival
    const G = []; if (C.eu) this.cadaEu(C, (e, i) => { try { const A = this.arqEu(C), x = this.extraEu(C); G[i] = A && x.rival && x.rival.id === A.id ? { n: x.rivHist.length ? x.rivHist[0].ano : 0 } : null; } catch (y) { erro(y); } }); const r = antes.encerrar.call(this, C); if (C.soCopa) return r;
    try {
      for (const id of clubes(C)) { const t = this.time(C, id), o = t && (C.ordem || [])[t.div]; if (!o || o.length < 4) continue; const p = o.indexOf(id), q = p === 0 ? o[1] : p === 1 ? o[0] : null, b = q && this.time(C, q); if (b) { const P = par(C, t, b), v = p === 0; sobe(P, 13); lembra(C, P, '🏁', v ? `${t.nome} campeão, ${b.nome} vice.` : `${b.nome} campeão, ${t.nome} vice.`); } }
      if (C.eu) this.cadaEu(C, (e, i) => { const A = this.arqEu(C), h = G[i] && this.extraEu(C).rivHist[0]; if (!A || !h || h.nome !== A.nome || h.ano !== this.ano(C)) return; const pr = z => this.premiosDe(C, z).filter(p => p.ano === this.ano(C)).length, a = pr(this.idEu(C)), b = pr(A.id); this.anotaAno(A, { ...h, pr: [a, b], sel: [A.sel & 1 ? 1 : 0, A.sel & 2 ? 1 : 0] }); if (a !== b) { this.mexeArq(C, 5, 0); this.noticia(C, '🏅', a > b ? `${this.eu(C).nome} leva mais prêmios que ${A.nome} no ano: ${a} a ${b}. Ele aplaudiu sentado.` : `${A.nome} leva mais prêmios no ano: ${b} a ${a}. O discurso dele teve o seu nome.`, 'clube', 'Seu rival'); } });
    } catch (e) { erro(e); } return r;
  },
  novaTemporada(C) { // o tempo esfria um pouco tudo, menos a memória
    const r = antes.novaTemporada.call(this, C); try { if (C.riv) { const R = riv(C), meus = clubes(C); for (const k in R.p) { const p = R.p[k], a = this.time(C, p.a), b = this.time(C, p.b); if (!a || !b) { delete R.p[k]; continue; } p.n = r1(p.n + (base(a, b) - p.n) * .14); if (p.n < 3 && !meus.has(p.a) && !meus.has(p.b)) delete R.p[k]; } R.ass = []; R.mom = null; } C.humanos.forEach(h => { for (const k in h.tecRiv || {}) { h.tecRiv[k].n = r1(h.tecRiv[k].n * .9); if (Math.abs(h.tecRiv[k].n) < 3 && C.temporada - (h.tecRiv[k].t || 0) > 2) delete h.tecRiv[k]; } }); this.cadaPessoa(C, H => this.semanaRival(C, H)); } catch (e) { erro(e); } return r;
  },
  limparVida(C) { const r = antes.limparVida.call(this, C); const z = H => { H.sem = H.pos = H.pol = H.chapeu = H.juiz = null; }; C.humanos.forEach(z); if (C.eu) this.cadaEu(C, z); return r; }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
