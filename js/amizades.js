/* AMIZADES ENTRE JOGADORES: as regras puras (sem tela). Quem passeia na cidade hoje, conversa, desafios, lanche, foto, troca de camisa,
   contato, provocação, mensagens no celular e o que a amizade muda na carreira (indicação ao clube, entrosamento, jogo contra o rival).
   Guarda em C.eu.amizades (carreira) ou E.amizades (mundo aberto avulso). Cada pessoa leva uma ficha copiada: a amizade continua
   mesmo quando ela troca de clube ou se aposenta. Quem é do seu time também conta na amizade do vestiário (C.eu.vida.rel).
   A parte 3D e os painéis ficam em js/amizades-mundo.js. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, { Motor: M, Dados: D, Carreira: K } = WF, lim = (v, a, b) => v < a ? a : v > b ? b : v, r1 = v => Math.round(v * 10) / 10, num = v => typeof v === 'number' && isFinite(v);
/* fases: [a partir de, chave, ícone, nome] */
const FASES = [[0, 'novo', '👋', 'Desconhecido'], [15, 'conhecido', '🙂', 'Conhecido'], [35, 'amigo', '😀', 'Amigo'], [60, 'parceiro', '🤝', 'Parceiro'], [85, 'irmao', '💛', 'Irmão de bola']], RIVAL = 40, MAX = 60, TETO_DIA = 14, NO_DIA = 11;
/* jeito de cada um: o que ele gosta (1) e não gosta (-1) de ouvir */
const JEITOS = {
  'Líder': { ico: '🧭', nome: 'Líder', apoio: 1, foco: 1, zoeira: 0, desafio: 0, deboche: -1 }, 'Frio': { ico: '🧊', nome: 'Frio', apoio: 0, foco: 1, zoeira: -1, desafio: 0, deboche: -1 },
  'Nervoso': { ico: '😬', nome: 'Nervoso', apoio: 1, foco: 0, zoeira: 0, desafio: -1, deboche: -1 }, 'Decisivo': { ico: '🎯', nome: 'Decisivo', apoio: 0, foco: 1, zoeira: 0, desafio: 1, deboche: -1 },
  'Briguento': { ico: '🔥', nome: 'Esquentado', apoio: -1, foco: 0, zoeira: 1, desafio: 1, deboche: -1 }, 'Equilibrado': { ico: '⚖️', nome: 'Equilibrado', apoio: 1, foco: 1, zoeira: 0, desafio: 0, deboche: -1 },
  brinca: { ico: '😂', nome: 'Brincalhão', apoio: 0, foco: -1, zoeira: 1, desafio: 1, deboche: 0 }, caseiro: { ico: '🏡', nome: 'Caseiro', apoio: 1, foco: 0, zoeira: 1, desafio: -1, deboche: -1 }
};
const TOM = { apoio: 'palavras de apoio', foco: 'conversa séria de trabalho', zoeira: 'uma boa zoeira', desafio: 'desafios' };
/* conversas: [o que ele diz, [[tom, sua resposta, reação]]]. Sempre tem uma resposta que combina com cada jeito */
const PAPOS = [
  ['Joguei mal no último jogo. Não consigo parar de pensar nisso.', [['apoio', 'Todo mundo tem dia ruim. Você joga muito.', 'Ele respirou fundo e agradeceu.'], ['foco', 'Reveja os lances e treine em cima disso.', 'Ele anotou a ideia no celular.'], ['zoeira', 'Foi tão ruim que até o meu cachorro mudou de canal!', 'Ele caiu na gargalhada.'], ['deboche', 'Eu vi. Que vergonha, hein?', 'Ele fechou a cara.']]],
  ['O que você faz para aguentar a pressão da torcida?', [['foco', 'Rotina: treino, sono e cabeça no próximo jogo.', 'Ele concordou com a cabeça.'], ['apoio', 'Converso com quem gosta de mim. Pode contar comigo.', 'Ele sorriu, aliviado.'], ['desafio', 'Eu gosto de vaia. Dá mais vontade de fazer gol!', 'Os olhos dele brilharam.']]],
  ['Acabei de comprar um tênis. O que achou?', [['zoeira', 'Bonito! Pena que ele não ensina a chutar.', 'Ele riu alto no meio da rua.'], ['apoio', 'Ficou ótimo em você. Bom gosto!', 'Ele agradeceu, todo contente.'], ['foco', 'O importante é a chuteira do domingo.', 'Ele achou a resposta de profissional.'], ['deboche', 'Achei feio. Comprou no escuro?', 'Ele olhou para o tênis, chateado.']]],
  ['Será que eu devo bater os pênaltis do meu time?', [['desafio', 'Bate! Quem é craque pede a bola.', 'Ele estufou o peito.'], ['foco', 'Treine vinte por dia e depois peça ao técnico.', 'Ele gostou do plano.'], ['apoio', 'Se você se sentir bem, vai dar certo.', 'Ele ficou mais tranquilo.']]],
  ['Estou com saudade de casa. A cidade é grande demais.', [['apoio', 'Quando apertar, me chama. Ninguém fica sozinho aqui.', 'Ele ficou emocionado.'], ['zoeira', 'Saudade da comida da sua mãe, isso sim!', 'Ele riu e confessou que era verdade.'], ['foco', 'Use essa saudade como força no treino.', 'Ele guardou o conselho.'], ['desafio', 'Quem quer ser grande aguenta. Encara!', 'Ele levantou a cabeça.']]],
  ['Quem é o melhor da nossa geração?', [['desafio', 'Eu. Mas vem me provar o contrário!', 'Ele aceitou a provocação com um sorriso.'], ['foco', 'Quem treinar mais até o fim da carreira.', 'Ele achou a melhor resposta do dia.'], ['apoio', 'Você está na conversa, com certeza.', 'Ele ficou sem graça de tão feliz.'], ['deboche', 'Qualquer um, menos você.', 'O clima ficou pesado.']]],
  ['O meu técnico quer me mudar de posição. O que você faria?', [['foco', 'Aprenderia. Quem joga em duas posições joga mais.', 'Ele nunca tinha pensado assim.'], ['apoio', 'Fala com ele com calma. Você sabe o que é bom para você.', 'Ele agradeceu o carinho.'], ['zoeira', 'Pede para ir para o gol. Lá corre menos!', 'Ele quase engasgou de rir.']]],
  ['Vai ter resenha lá em casa. Futebol de botão valendo o jantar.', [['zoeira', 'Prepara a panela, porque eu vou comer de graça!', 'Ele já saiu contando para todo mundo.'], ['desafio', 'Fechado. Quem perder também lava a louça.', 'Ele apertou a sua mão na hora.'], ['apoio', 'Que legal! Obrigado por me chamar.', 'Ele gostou da sua educação.'], ['foco', 'Só se eu dormir cedo. Tenho treino amanhã.', 'Ele entendeu e respeitou.']]],
  ['A imprensa inventou que eu briguei com o meu capitão.', [['apoio', 'Quem conhece você sabe que é mentira.', 'Ele agradeceu de coração.'], ['foco', 'Responda em campo. O resto passa.', 'Ele achou sábio.'], ['desafio', 'Faz dois gols e manda eles escreverem isso!', 'Ele adorou a ideia.'], ['deboche', 'Onde tem fumaça tem fogo, né?', 'Ele não gostou nada.']]],
  ['Você acredita em superstição? Só entro com o pé direito.', [['zoeira', 'Eu entro com os dois. Um de cada vez cansa!', 'Ele riu e contou para o grupo.'], ['foco', 'Acredito em treino. Mas cada um tem o seu ritual.', 'Ele achou justo.'], ['apoio', 'Se faz bem para você, continua!', 'Ele se sentiu compreendido.']]],
  ['O meu contrato está acabando. Dá um frio na barriga.', [['foco', 'Jogue bem agora. O contrato vem atrás.', 'Ele fez que sim, decidido.'], ['apoio', 'Vai dar certo. Você merece ficar.', 'Ele soltou o ar, mais leve.'], ['desafio', 'Mostra para eles quanto você vale!', 'Ele fechou o punho, animado.']]],
  ['Um garoto me pediu autógrafo e assinei o nome errado de nervoso.', [['zoeira', 'Agora ele tem o autógrafo de um craque que não existe!', 'Vocês dois riram muito.'], ['apoio', 'Acontece! Ele vai lembrar do seu sorriso.', 'Ele achou bonito.'], ['foco', 'Treine a assinatura. É parte da profissão.', 'Ele pensou e concordou.'], ['deboche', 'Nem o próprio nome você acerta?', 'Ele ficou sem graça.']]]
];
const OLA = { novo: ['Opa, tudo bem?', 'E aí, beleza?', 'Fala! A gente se conhece?'], conhecido: ['Olha você por aqui!', 'E aí, como vai?', 'Tudo certo, craque?'], amigo: ['Fala, meu amigo!', 'Que bom te ver!', 'Bora colocar o papo em dia?'], parceiro: ['Chegou o parceiro!', 'Estava pensando em você!', 'Fala, parça! Tudo em paz?'], irmao: ['Meu irmão! Dá um abraço!', 'Família! Que saudade!', 'Irmão de bola é outra coisa!'], rival: ['Você de novo?', 'Aproveita a rua, que no campo você não passa.', 'O que você quer?'] };
const MSG = { conhecido: ['Foi legal te encontrar na cidade. Vamos marcar algo!', 'Salvei o seu número. Qualquer coisa, é só chamar.'], amigo: ['Vi o seu último lance. Que jogada!', 'Bom treino hoje! Amanhã a gente se fala.', 'Achei um lugar ótimo para almoçar. Depois te mostro.'], parceiro: ['Falei bem de você para o meu pessoal. Todo mundo te respeita.', 'Se precisar conversar, eu estou aqui.', 'Mostrei a nossa foto para a minha família. Adoraram!'], irmao: ['Quando eu parar de jogar, você vai na minha despedida, hein?', 'Contigo eu jogo em qualquer time do mundo.', 'Minha mãe perguntou quando você vem jantar de novo.'] };
const CONV = [['amigos', '👥', n => `${n} montou um racha no society hoje e quer você no time dele.`], ['varzea', '⚽', n => `${n} vai ver a várzea hoje e chamou você para jogar junto.`], ['academia', '🏋️', n => `${n} vai treinar na academia agora. Bora puxar ferro?`], ['campinho', '🥅', n => `${n} prometeu jogar com a molecada do campinho e quer a sua companhia.`]];
const hash = (...a) => M.hash(...a), curto = n => String(n || '').trim().split(' ').pop(), eId = C => C && C.eu.id && C.eu.id !== 'eu_1' ? [C.eu.id] : [];

/* ---------- o que fica guardado ---------- */
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, lista = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
function estado(C, E) { // campos novos com valor padrão: saves antigos continuam abrindo
  const dono = C ? C.eu : E, A = dono.amizades = obj(dono.amizades); if (A.pronto === 1 && A.p && A.cam && A.msg && A.pend && A.hoje && A.ind) return A;
  A.p = obj(A.p); for (const id in A.p) { const p = A.p[id]; if (!p || typeof p !== 'object' || typeof p.nome !== 'string') { delete A.p[id]; continue; } p.v = num(p.v) ? lim(p.v, 0, 100) : 0; p.riv = num(p.riv) ? lim(p.riv, 0, 100) : 0; p.h = obj(p.h); }
  A.cam = lista(A.cam); A.msg = lista(A.msg); A.pend = lista(A.pend); A.hoje = obj(A.hoje); A.ind = obj(A.ind); A.pronto = 1; return A;
}
const dia = (C, E) => Math.floor((E && E.hora || 0) / 24) + (C ? (C.temporada || 0) * 1000 + (C.data || 0) : 0);
function fase(p) { if (p && p.riv >= RIVAL) return { k: 'rival', ico: '⚔️', nome: 'Rival', n: -1 }; const v = p ? p.v : 0; let i = 0; FASES.forEach((f, k) => { if (v >= f[0]) i = k; }); const f = FASES[i]; return { k: f[1], ico: f[2], nome: f[3], n: i, prox: FASES[i + 1] || null }; }
const jeito = f => { const p = f && f.pers || 'Equilibrado'; return JEITOS[p === 'Equilibrado' ? ['Equilibrado', 'brinca', 'caseiro'][hash(f.id, 'jeito') % 3] : p] || JEITOS.Equilibrado; };

/* ---------- quem é a pessoa agora ---------- */
const paisDe = t => t.pais || (D.LIGAS.find(l => l.id === t.div) || {}).pais || '', CACHE = new Map(), convidado = t => { const l = D.LIGAS.find(x => x.id === t.div); return !!(l && l.convidados); };
const elencoAvulso = id => { if (!CACHE.has(id)) { const d = D.TIMES.find(t => t.id === id); CACHE.set(id, d ? D.criarTime(d, 2026) : null); } return CACHE.get(id); }; // no modo avulso, o time sai do banco de dados do jogo
const montar = (j, t) => ({ id: j.id, nome: j.nome, num: +j.num || 0, pos: j.pos, g: M.geral(j), idade: j.idade, pers: j.pers, pele: j.pele || 0, cabelo: j.cabelo || 0, vel: j.attr ? j.attr.vel : 65, dri: j.attr ? j.attr.dri : 60, clube: t ? t.nome : 'Sem clube', cid: t ? t.id : '', cor: t && /^#[0-9a-f]{6}$/i.test(t.cor) ? t.cor : '#5b6470', cor2: t && /^#[0-9a-f]{6}$/i.test(t.cor2) ? t.cor2 : '#ffffff' });
function achar(C, id) { // a ficha viva, ou null quando a pessoa saiu do futebol
  if (!C) { const t = elencoAvulso(String(id).slice(0, String(id).lastIndexOf('_'))), j = t && t.jogadores.find(x => x.id === id); return j ? montar(j, t) : null; }
  const x = K.indice(C).get(id); if (!x || x.j.eu) return null; if (x.t && x.t.selecao) return null; return montar(x.j, x.t);
}
const COPIA = ['nome', 'num', 'pos', 'g', 'idade', 'pers', 'pele', 'cabelo', 'vel', 'dri', 'clube', 'cid', 'cor', 'cor2'];
function ficha(C, A, id) { const f = achar(C, id), p = A.p[id]; if (f) return f; return p ? { id, ...Object.fromEntries(COPIA.map(k => [k, p[k]])), apos: 1 } : null; }
const colega = (C, id) => { if (!C || C.eu.semClube) return false; const t = K.meuClube(C); return !!(t && t.jogadores.some(j => j.id === id && !j.eu)); };
const rel = C => { const v = K.vidaEu ? K.vidaEu(C) : null; return v ? v.rel : null; };
function pessoa(C, E, id) { // o registro da pessoa (nasce na primeira conversa)
  const A = estado(C, E); if (A.p[id]) return A.p[id]; const f = achar(C, id); if (!f) return null; const p = A.p[id] = { v: 0, riv: 0, h: {}, d0: dia(C, E) }; for (const k of COPIA) p[k] = f[k];
  if (colega(C, id)) { const r = +((rel(C) || {})[id] || 0); p.v = r > 0 ? lim(Math.round(12 + r * .6), 0, 80) : 12; if (r <= -25) p.riv = lim(-r, 0, 80); } else if (C && C.eu.extra && C.eu.extra.rival && C.eu.extra.rival.id === id) p.riv = 45; // o rival eleito pela imprensa já chega torto
  const ids = Object.keys(A.p); if (ids.length > MAX) { const fora = ids.filter(k => k !== id && !A.p[k].cont && A.p[k].riv < RIVAL).sort((a, b) => A.p[a].v - A.p[b].v || (A.p[a].u || 0) - (A.p[b].u || 0))[0]; if (fora) delete A.p[fora]; }
  return p;
}
function atualizar(C, E) { // copia de novo clube, número e nota; devolve as novidades dos amigos
  const A = estado(C, E), nov = []; for (const id in A.p) { const p = A.p[id], f = achar(C, id); if (!f) { if (!p.apos) { p.apos = 1; nov.push({ id, p, tipo: 'apos' }); } continue; } if (p.apos) delete p.apos; const de = p.clube, mudou = p.cid !== f.cid; for (const k of COPIA) p[k] = f[k]; if (mudou) nov.push({ id, p, tipo: 'clube', de, para: f.clube }); } return nov;
}

/* ---------- quem está na cidade hoje ---------- */
function genteDoDia(C, E, pais) { // 11 por dia, sempre os mesmos no mesmo dia: amigos, um rival, colegas e gente de outros clubes
  const A = estado(C, E), d = dia(C, E); if (A.hoje.d === d && A.hoje.pais === pais && Array.isArray(A.hoje.l) && A.hoje.l.length) { const l = A.hoje.l.filter(id => ficha(C, A, id)); if (l.length >= 8) return l; }
  const r = M.criarRng(hash(C ? C.seed : E.seed || 7, 'amizades', pais, d, ...eId(C))), out = [], clubes = new Set(), sorte = v => v.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const poe = (id, livre) => { if (out.length >= NO_DIA || out.includes(id)) return false; const f = ficha(C, A, id); if (!f || !livre && f.cid && clubes.has(f.cid)) return false; out.push(id); if (f.cid) clubes.add(f.cid); return true; };
  const meu = C && !C.eu.semClube ? K.meuClube(C) : null, ids = Object.keys(A.p); let n = 0;
  for (const id of sorte(ids.filter(k => A.p[k].riv < RIVAL && A.p[k].v >= 35 && !colega(C, k)))) if (n < 3 && r.chance(.7) && poe(id, 1)) n++;
  const rivais = ids.filter(k => A.p[k].riv >= RIVAL && !A.p[k].apos); if (C && C.eu.extra && C.eu.extra.rival && !rivais.includes(C.eu.extra.rival.id)) rivais.push(C.eu.extra.rival.id); if (rivais.length && r.chance(.6)) poe(r.item(rivais), 1);
  if (meu) { const os = meu.jogadores.filter(j => !j.eu && !j.lesao); n = 0; for (const j of sorte(os)) if (n < 2 && poe(j.id, 1)) n++; clubes.add(meu.id); }
  const todos = C ? C.times : D.TIMES, serve = t => (!meu || t.id !== meu.id) && !t.selecao && !convidado(t) && !(C && (!t.jogadores.length || K.reserva && K.reserva(t))), DP = WF.MundoAberto && WF.MundoAberto.DE_PAIS || {}, daqui = t => DP[paisDe(t)] === pais, forte = t => (D.NIVEL_DIV[t.div] || 0) >= 74;
  const joga = t => { const js = C ? t.jogadores : (elencoAvulso(t.id) || { jogadores: [] }).jogadores, v = js.slice().sort((a, b) => M.geral(b) - M.geral(a)).slice(0, 12); return v.length ? v[Math.floor(Math.pow(r(), 1.4) * v.length)].id : null; };
  const puxa = (v, q) => { for (const t of sorte(v)) { if (q <= 0 || out.length >= NO_DIA) return; if (clubes.has(t.id)) continue; const id = joga(t); if (id && poe(id)) q--; } }, ok = todos.filter(serve);
  if (meu) puxa(ok.filter(t => t.div === meu.div), 3); puxa(ok.filter(t => daqui(t) && forte(t)), 4); puxa(ok.filter(daqui), 2); puxa(ok.filter(forte), NO_DIA); puxa(ok, NO_DIA);
  A.hoje = { d, pais, l: out }; return out;
}

/* ---------- mexer na amizade ---------- */
function mexe(C, E, id, q) { // devolve quanto mudou; cada pessoa rende até 14 pontos por dia
  const p = pessoa(C, E, id); if (!p) return 0; const d = dia(C, E), antes = p.v; if (p.hd !== d) { p.hd = d; p.h = {}; p.ganho = 0; } p.u = d;
  if (q > 0) { q = Math.min(q * (1 - p.v / 170), Math.max(0, TETO_DIA - (p.ganho || 0))); p.ganho = r1((p.ganho || 0) + q); if (p.riv > 0) { p.riv = r1(Math.max(0, p.riv - q * .8)); q *= .5; } }
  p.v = r1(lim(p.v + q, 0, 100)); const dif = r1(p.v - antes); if (dif && colega(C, id)) { const R = rel(C); if (R) R[id] = lim(Math.round((+R[id] || 0) + dif * 1.3), -100, 100); } return dif;
}
const LIMITES = { papo: 1, camisa: 1, bola: 1, corrida: 1, lanche: 1, foto: 1, contato: 1, provocar: 1 }, usos = (p, d, a) => p && p.hd === d ? p.h[a] || 0 : 0;
function pode(C, E, id, a) { // '' quando pode, ou o motivo do não
  const A = estado(C, E), p = A.p[id], d = dia(C, E), en = num(E.energia) ? E.energia : 100; if (!(a in LIMITES)) return 'Isso não existe.'; if (usos(p, d, a) >= LIMITES[a]) return 'Já foi hoje. Amanhã tem mais.'; const riv = p && p.riv >= RIVAL, v = p ? p.v : 0;
  if (a === 'camisa') { if (A.cam.some(c => c.id === id && c.cid === (p ? p.cid : ''))) return 'Você já tem a camisa dele.'; if (riv) return 'Rival não troca camisa.'; if (v < 25) return 'Fiquem mais próximos (amizade 25).'; }
  if (a === 'contato') { if (p && p.cont) return 'Você já tem o contato.'; if (riv) return 'Ele não quer papo com você.'; if (v < 15) return 'Conversem mais (amizade 15).'; } if ((a === 'lanche' || a === 'foto') && riv) return 'Façam as pazes primeiro.';
  if ((a === 'corrida' || a === 'bola') && en < 8) return 'Você está sem energia.'; return '';
}
function gasta(C, E, id, a) { const p = pessoa(C, E, id), d = dia(C, E); if (!p) return null; if (p.hd !== d) { p.hd = d; p.h = {}; p.ganho = 0; } p.h[a] = (p.h[a] || 0) + 1; return p; }
function papoDe(C, E, id) { const r = M.criarRng(hash(id, 'papo', dia(C, E))), k = r.int(PAPOS.length), P = PAPOS[k], ops = P[1].map((o, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return { k, p: P[0], ops: ops.map(i => ({ i, tom: P[1][i][0], txt: P[1][i][1] })) }; }
function responder(C, E, id, i) { // i = número da resposta em PAPOS
  if (pode(C, E, id, 'papo')) return null; const q = papoDe(C, E, id), o = PAPOS[q.k][1][i]; if (!o) return null; const p = gasta(C, E, id, 'papo'), g = jeito({ id, ...p })[o[0]], deb = o[0] === 'deboche'; if (deb && g < 0) p.riv = r1(lim(p.riv + 8, 0, 100)); const dif = mexe(C, E, id, g > 0 ? 7 : g < 0 ? -4 : 2.5); return { bom: g, dif, txt: o[2], nota: g > 0 ? 'Combinou com o jeito dele!' : g < 0 ? 'Não era o que ele queria ouvir.' : 'Foi uma conversa normal.' };
}
const alvoBola = f => lim(Math.round(5 + ((f.dri || 60) - 45) / 5 + hash(f.id, 'bola') % 4), 5, 18), tempoCorrida = f => r1(lim(11.6 - ((f.vel || 65) - 50) * .055, 8.4, 12.4)); // o quanto ele faz nas embaixadinhas e na corrida de 60 metros
function desafio(C, E, id, a, venceu) { const p = pessoa(C, E, id); if (!p) return null; const g = jeito({ id, ...p }), azedo = venceu && g.desafio < 0, dif = mexe(C, E, id, azedo ? 1.5 : venceu ? 4 : 5); return { dif, txt: venceu ? azedo ? 'Você ganhou. Ele não gosta muito de perder, mas apertou a sua mão.' : 'Você ganhou! Ele já pediu revanche.' : 'Ele ganhou e ficou se achando. Vocês riram muito.' }; }
function lanche(C, E, id) { if (pode(C, E, id, 'lanche')) return null; gasta(C, E, id, 'lanche'); return { dif: mexe(C, E, id, 6), txt: ['Vocês dividiram um pastel e falaram da infância.', 'O açaí virou resenha de uma hora.', 'Ele contou histórias engraçadas do vestiário.', 'Vocês dois pediram a mesma coisa e riram.'][hash(id, dia(C, E)) % 4] }; }
function foto(C, E, id) { if (pode(C, E, id, 'foto')) return null; const p = gasta(C, E, id, 'foto'); p.fotos = (p.fotos || 0) + 1; return { dif: mexe(C, E, id, 3), txt: 'A foto foi para as redes dos dois.' }; }
function contato(C, E, id) { if (pode(C, E, id, 'contato')) return null; const p = gasta(C, E, id, 'contato'); p.cont = 1; return { dif: mexe(C, E, id, 1.5), txt: 'Contato salvo! Agora ele pode mandar mensagens e convites.' }; }
function camisa(C, E, id) { if (pode(C, E, id, 'camisa')) return null; const A = estado(C, E), p = gasta(C, E, id, 'camisa'); A.cam.unshift({ id, nome: p.nome, num: p.num, clube: p.clube, cid: p.cid, cor: p.cor, cor2: p.cor2, q: C && K.ano ? String(K.ano(C)) : '' }); if (A.cam.length > 60) A.cam.length = 60; return { dif: mexe(C, E, id, 6), txt: `Vocês trocaram de camisa. A número ${p.num || '?'} do ${p.clube} entrou na sua coleção!` }; }
function provocar(C, E, id) { if (pode(C, E, id, 'provocar')) return null; const p = gasta(C, E, id, 'provocar'), era = p.riv >= RIVAL, esq = p.pers === 'Briguento'; p.riv = r1(lim(p.riv + (esq ? 34 : 24), 0, 100)); const dif = mexe(C, E, id, -14), virou = !era && p.riv >= RIVAL; // duas ou três provocações viram rivalidade
  if (virou && C && K.noticia) K.noticia(C, '⚔️', `${K.eu(C).nome} e ${p.nome}${p.cid ? ', do ' + p.clube + ',' : ''} trocam provocações na rua. Nasce uma rivalidade.`, 'clube', 'Rivalidade');
  return { dif, virou, txt: virou ? 'Agora é oficial: vocês são rivais. O próximo jogo entre os dois vai pegar fogo.' : era ? 'Ele respondeu na mesma moeda. A rivalidade só cresce.' : 'Ele não gostou nada. Mais uma dessas e vira rivalidade.' }; }

/* ---------- mensagens e convites no celular do mundo aberto ---------- */
function avisa(A, ico, txt, id, q) { A.msg.unshift({ ico, txt, id: id || '', q: q || '', nova: 1 }); if (A.msg.length > 14) A.msg.length = 14; }
function mensagemDoDia(C, E, forca) { // no máximo uma por dia do jogo; vai para E.conv, o celular que já existe
  const A = estado(C, E), d = dia(C, E); E.conv = E.conv || []; if (A.md === d && !forca || E.conv.length >= 4) return null; A.md = d; const nova = A.msg.find(m => m.nova); if (nova) { nova.nova = 0; const c = { tipo: 'amigo', ico: nova.ico, txt: nova.txt, id: hash(nova.txt, d) % 1e9, info: 1 }; E.conv.push(c); return c; } // novidades da carreira primeiro
  const am = Object.keys(A.p).filter(id => A.p[id].cont && A.p[id].riv < RIVAL && A.p[id].v >= 15), r = M.criarRng(hash(E.seed || 7, 'msgAm', d, ...eId(C))); if (!am.length || !forca && !r.chance(.75)) return null;
  const id = r.peso ? r.peso(am, x => 10 + A.p[x].v) : r.item(am), p = A.p[id], f = fase(p), n = p.nome; if (p.v >= 25 && r.chance(.6)) { const c = r.item(CONV), x = { tipo: c[0], ico: c[1], txt: c[2](n), id: hash(id, d, 'conv') % 1e9, am: id }; E.conv.push(x); A.pend.push({ c: x.id, p: id }); if (A.pend.length > 6) A.pend.shift(); return x; }
  const x = { tipo: 'amigo', ico: f.ico, txt: `${n}: “${r.item(MSG[f.k] || MSG.conhecido)}”`, id: hash(id, d, 'msg') % 1e9, info: 1, am: id }; E.conv.push(x); return x;
}
function conferirConvites(C, E) { // aceitou e foi: a amizade cresce; recusou: esfria só um pouco
  const A = estado(C, E), out = []; A.pend = A.pend.filter(q => { const c = (E.conv || []).find(x => x.id === q.c && x.am === q.p); if (c) { if (c.aceito) q.ac = 1; return true; } if (A.p[q.p]) out.push({ p: A.p[q.p], id: q.p, foi: !!q.ac, dif: mexe(C, E, q.p, q.ac ? 8 : -1) }); return false; }); return out;
}

/* ---------- o que muda na carreira ---------- */
const mundoDe = C => C.eu.mundo || {}; // o relógio da cidade, quando ela já foi aberta
const soma = (o, k, d) => { o[k] = r1(lim((+o[k] || 0) + d, 0, 100)); };
function diaCarreira(C) {
  const e = C.eu; if (!e || !e.amizades) return; const A = estado(C, mundoDe(C)), ids = Object.keys(A.p); if (!ids.length) return; const j = K.eu(C), meu = K.meuClube(C), r = K.rng(C, 'amizades', C.data, ...eId(C)), q = K.nomeData ? K.nomeData(C) : ''; if (!j || !meu) return;
  for (const n of atualizar(C, mundoDe(C))) { if (n.p.v < 35 && !n.p.cont) continue; if (n.tipo === 'apos') avisa(A, '👋', `${n.p.nome} se aposentou, mas a amizade continua.`, n.id, q); else if (n.p.cid === e.clube) { avisa(A, '🎉', `${n.p.nome} agora joga com você no ${n.para}!`, n.id, q); } else avisa(A, '✈️', `${n.p.nome} trocou o ${n.de} pelo ${n.para}.`, n.id, q); }
  const R = rel(C); if (R && !e.semClube) for (const id of ids) if (R[id] === undefined && colega(C, id)) R[id] = A.p[id].riv >= RIVAL ? -30 : Math.round(A.p[id].v * .6); // amigo que virou colega já chega amigo no vestiário
  if (C.fim || e.semClube) return;
  const maior = ids.filter(id => { const p = A.p[id]; if (p.v < 60 || p.riv >= RIVAL || p.apos || !p.cid || p.cid === e.clube || A.ind[id] === C.temporada) return false; const t = K.time(C, p.cid); return t && !t.selecao && !convidado(t) && !(K.reserva && K.reserva(t)) && K.nivel(t) > K.nivel(meu) + .5 && K.nivel(t) <= M.geral(j) + 7; });
  if (maior.length && r.chance(.1)) { const id = r.item(maior), p = A.p[id], t = K.time(C, p.cid), aceita = !K.clubeAceitaEu || K.clubeAceitaEu(C, t); A.ind[id] = C.temporada; // uma indicação por amigo a cada temporada
    K.noticia(C, '🗞️', `${p.nome} elogia ${j.nome} e pede a contratação dele ao ${t.nome}.`, 'mercado', 'Especulação');
    if (aceita && K.janela(C) && K.proporEu && e.propostas.length < 3 && r.chance(.6) && K.proporEu(C, t, r)) avisa(A, '✈️', `${p.nome}: “Falei de você aqui no ${t.nome} e eles fizeram uma proposta! Olha lá.”`, id, q);
    else { e.sonda = { clube: t.id, d: C.data }; avisa(A, '🗣️', `${p.nome}: “Indiquei você ao ${t.nome}. Eles vão observar os seus jogos.”`, id, q); } }
  const jg = K.jogosDaData(C).find(x => !x.res && K.euNoJogo(C, x)), s = jg && K.euNoJogo(C, jg); if (jg && !s.sel && A.jq !== jg.id) { const o = jg.casa === e.clube ? jg.fora : jg.casa, id = ids.filter(k => A.p[k].cid === o && A.p[k].riv >= RIVAL && !A.p[k].apos).sort((a, b) => A.p[b].riv - A.p[a].riv)[0]; if (id) { A.jq = jg.id; K.noticia(C, '🔥', `Clima quente! ${j.nome} e ${A.p[id].nome}, rivais declarados, se enfrentam no próximo jogo contra o ${A.p[id].clube}.`, 'clube', 'Rivalidade'); } }
}
function depoisDoJogo(C, jogo, x) {
  const e = C.eu, u = e.ult || {}, j = K.eu(C); if (!e.amizades || !j || x.sel || !u.jogou) return; const A = estado(C, mundoDe(C)), o = jogo.casa === e.clube ? jogo.fora : jogo.casa, eles = Object.keys(A.p).filter(k => A.p[k].cid === o && !A.p[k].apos), venc = jogo.res && jogo.res.vencedor === x.L, perd = jogo.res && jogo.res.vencedor && !venc && jogo.res.vencedor !== 'EMPATE', q = K.nomeData ? K.nomeData(C) : '';
  const rv = eles.filter(k => A.p[k].riv >= RIVAL).sort((a, b) => A.p[b].riv - A.p[a].riv)[0]; if (rv) { const p = A.p[rv]; if (venc) { soma(e, 'torcida', 1); soma(e, 'fama', .4); K.noticia(C, '⚔️', `${j.nome} leva a melhor sobre o rival ${p.nome} e a torcida faz a festa.`, 'clube', 'Rivalidade'); avisa(A, '😤', `${p.nome}: “Hoje foi sorte. No próximo jogo a gente conversa.”`, rv, q); } else if (perd) { j.moral = lim(Math.round(j.moral - 1), 20, 100); p.riv = r1(lim(p.riv + 3, 0, 100)); avisa(A, '😏', `${p.nome}: “Avisei que você não ia passar por mim.”`, rv, q); } }
  const am = eles.filter(k => A.p[k].riv < RIVAL && A.p[k].v >= 35 && A.p[k].cont).sort((a, b) => A.p[b].v - A.p[a].v)[0]; if (am) { const p = A.p[am]; p.v = r1(lim(p.v + 1, 0, 100)); avisa(A, '⚽', `${p.nome}: “${venc ? 'Parabéns pela vitória. Mereceram!' : perd ? 'Hoje deu a gente, mas você jogou bem.' : 'Jogão! Empate justo.'} Abraço!”`, am, q); }
}
const amigosNoTime = C => { const A = C.eu && C.eu.amizades && estado(C, mundoDe(C)), t = A && !C.eu.semClube && K.meuClube(C); return t ? t.jogadores.filter(j => !j.eu && A.p[j.id] && A.p[j.id].v >= 35 && A.p[j.id].riv < RIVAL).slice(0, 4) : []; };
function entrosar(C, cfg) { const am = amigosNoTime(C), me = am.length && K.eu(C); if (!me) return cfg; for (const L of ['casa', 'fora']) { const js = cfg[L] && cfg[L].time && cfg[L].time.jogadores; if (!js || !js.some(j => j.id === me.id) || cfg[L].time.id !== C.eu.clube) continue; for (const j of js) if (j.id === me.id || am.some(a => a.id === j.id)) j.forma = lim((j.forma === undefined ? 50 : j.forma) + (j.id === me.id ? Math.min(4, am.length) : 2), 0, 100); } return cfg; } // quem se conhece se acha em campo: um pouco mais de forma
function resumo(C, E) { const A = estado(C, E), l = Object.keys(A.p).map(id => ({ id, ...A.p[id], f: fase(A.p[id]) })).sort((a, b) => b.v - a.v || b.riv - a.riv); return { amigos: l.filter(p => p.f.n >= 2), conhecidos: l.filter(p => p.f.n >= 0 && p.f.n < 2 && (p.v > 0 || p.cont)), rivais: l.filter(p => p.f.n < 0), camisas: A.cam, msgs: A.msg }; }

if (K && K.avancar && K.depoisDoJogoEu && K.config) { const a = { avancar: K.avancar, jogo: K.depoisDoJogoEu, config: K.config }, erro = x => { if (typeof console !== 'undefined') console.error('amizades:', x); };
  K.avancar = function (C, op) { const r = a.avancar.call(this, C, op); if (C.eu) this.cadaEu(C, () => { try { diaCarreira(C); } catch (x) { erro(x); } }); return r; };
  K.depoisDoJogoEu = function (C, jogo, partida, x, fora) { const r = a.jogo.call(this, C, jogo, partida, x, fora); try { depoisDoJogo(C, jogo, x); } catch (y) { erro(y); } return r; };
  K.config = function (C, jogo, op) { const c = a.config.call(this, C, jogo, op); if (C.eu) this.cadaEu(C, () => { try { entrosar(C, c); } catch (x) { erro(x); } }); return c; }; }
WF.Amizades = { FASES, RIVAL, JEITOS, TOM, PAPOS, OLA, NO_DIA, TETO_DIA, estado, dia, fase, jeito, ficha, achar, pessoa, colega, atualizar, genteDoDia, mexe, pode, gasta, papoDe, responder, alvoBola, tempoCorrida, desafio, lanche, foto, contato, camisa, provocar, mensagemDoDia, conferirConvites, diaCarreira, depoisDoJogo, amigosNoTime, entrosar, resumo, curto };
if (typeof module !== 'undefined' && module.exports) module.exports = WF.Amizades;
})(typeof window !== 'undefined' ? window : globalThis);
