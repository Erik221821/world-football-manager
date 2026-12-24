/* RUAS PERIGOSAS: regras puras das turmas, dos territórios, da milícia e dos ladrões do mundo aberto (sem tela). Tudo inventado, com humor.
   No save: E.gangues = { resp: { turma: -100 a 100 }, terr: { território: 'eu' ou outra turma }, forca: { território: 0 a 3 }, dia, caixa, den (denúncias), ladroes, tomados }. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, lim = (v, a, b) => Math.min(b, Math.max(a, v));
/* arma: o que a turma costuma carregar (repetir = mais comum); fala: dita na rua; briga: dita na confusão */
const TURMAS = {
  domino: { ico: '🎲', nome: 'Turma do Dominó', chefe: 'Tia Bucha', cor: '#2f7fe0', rival: 'kombi', arma: ['punho', 'taco', 'pistola'], txt: 'Mandam na praça desde o tempo do tabuleiro de papelão.', oi: 'Senta aí, falta um na mesa!', fala: ['Bateu na mesa, tá batido!', 'Aqui é tudo no seis duplo.', 'Quem não tem peça, passa.'], briga: ['Fechou o jogo!', 'Passou a vez, parceiro!', 'Vou te carimbar!'] },
  kombi: { ico: '🚐', nome: 'Turma da Kombi', chefe: 'Nonato Marcha-Lenta', cor: '#f2b01e', rival: 'domino', arma: ['taco', 'punho', 'espingarda'], txt: 'Doze pessoas, uma Kombi e nenhum freio.', oi: 'Cabe mais um, aperta aí!', fala: ['Se não pegar no tranco, empurra.', 'Lotação esgotada, meu chapa.', 'Aqui sobe gente até no teto.'], briga: ['Vai pegar no tranco!', 'Sai da frente que é ladeira!', 'Acabou a gasolina pra você!'] },
  fliper: { ico: '🕹️', nome: 'Galera do Fliper', chefe: 'Fichinha', cor: '#9a4fe8', rival: 'iate', arma: ['pistola', 'punho', 'metralhadora'], txt: 'Cresceram na galeria e nunca devolveram a ficha.', oi: 'Fala, jogador dois!', fala: ['Recorde da galeria é meu.', 'Ficha se ganha na raça.', 'Hoje tem fase bônus.'], briga: ['Fim de jogo!', 'Perdeu, insere outra ficha!', 'Agora é o chefão!'] },
  iate: { ico: '🛥️', nome: 'Herdeiros do Iate', chefe: 'Enzo Quarto', cor: '#ff5fa8', rival: 'fliper', arma: ['taco', 'pistola', 'pistola'], txt: 'Playboys entediados. O taco é de golfe e a camisa é de linho.', oi: 'Meu pai conhece o seu presidente.', fala: ['Você sabe com quem está falando?', 'Isso aqui é área VIP.', 'Cuidado com o meu sapato.'], briga: ['Vou ligar para o meu pai!', 'Amassou meu linho!', 'Seguranças! Ah, é, somos nós!'] },
  sossego: { ico: '🕶️', nome: 'Sossego & Cia.', chefe: 'Seu Sossego', cor: '#7c8a3f', rival: null, milicia: 1, arma: ['pistola', 'taco', 'espingarda', 'pistola'], txt: 'Milícia que cobra "taxa de sossego" dos comerciantes. Ninguém pediu.', oi: 'Já pagou o sossego deste mês?', fala: ['Lugar tranquilo, né? Custa caro.', 'Seria uma pena quebrar essa vitrine.', 'Aqui o silêncio tem boleto.'], briga: ['Acabou o sossego!', 'Isso vai para a sua fatura!', 'Boleto vencido!'] }
};
const OUTROS = { ladrao: { ico: '🥷', nome: 'Ladrão', cor: '#2b2f36', arma: ['punho'], briga: ['Perdeu, perdeu!', 'Fui!', 'Nem vem, craque!'] }, valentao: { ico: '😤', nome: 'Valentão', cor: '#a83232', arma: ['punho'], briga: ['Tá maluco?!', 'Cai pra dentro!', 'Mexeu com o cara errado!'] }, seguranca: { ico: '💂', nome: 'Segurança', cor: '#15181d', arma: ['punho', 'taco'], briga: ['Parado aí!', 'Vai sair no colo!'] }, policial: { ico: '👮', nome: 'Policial', cor: '#22375c', arma: ['pistola'], briga: ['Mãos para o alto!', 'Parado, polícia!'] }, civil: { ico: '🧑', nome: 'Morador', cor: '#5fc7c0', arma: ['punho'], briga: ['Socorro!'] }, eu: { ico: '⭐', nome: 'Sua turma', cor: '#4af07a', arma: ['punho', 'taco', 'pistola'], oi: 'Fala, chefe! Tudo calmo por aqui.', briga: ['Mexeu com ele, mexeu com a gente!', 'Tô contigo, craque!'] } };
const grupo = id => TURMAS[id] || OUTROS[id] || OUTROS.valentao;
/* territórios: retângulos de quarteirões [i0, j0, i1, j1] da cidade 11 x 11; renda = parte da base da loja por dia */
const TERR = [
  { id: 'estacao', nome: 'Estação Velha', b: [0, 0, 1, 2], dono: 'domino', renda: .010 }, { id: 'tabuleiro', nome: 'Largo do Tabuleiro', b: [0, 4, 1, 6], dono: 'domino', renda: .012 },
  { id: 'oficinas', nome: 'Rua das Oficinas', b: [0, 9, 3, 10], dono: 'kombi', renda: .010 }, { id: 'galpoes', nome: 'Galpões do Sul', b: [5, 9, 7, 10], dono: 'kombi', renda: .013 },
  { id: 'galeria', nome: 'Galeria do Fliper', b: [3, 3, 4, 4], dono: 'fliper', renda: .016 }, { id: 'cinema', nome: 'Cinema Antigo', b: [6, 6, 8, 7], dono: 'fliper', renda: .015 },
  { id: 'marina', nome: 'Marina', b: [9, 0, 10, 1], dono: 'iate', renda: .022 }, { id: 'jardins', nome: 'Jardins do Linho', b: [9, 5, 10, 8], dono: 'iate', renda: .022 },
  { id: 'mercadao', nome: 'Mercadão', b: [4, 0, 6, 1], dono: 'sossego', renda: .018 }, { id: 'calcadao', nome: 'Calçadão das Lojas', b: [7, 3, 8, 4], dono: 'sossego', renda: .020 }
];
const T = id => TERR.find(t => t.id === id);
function estado(E) { const g = E.gangues = E.gangues && typeof E.gangues === 'object' ? E.gangues : {}; g.resp = g.resp || {}; g.terr = g.terr || {}; g.forca = g.forca || {}; g.caixa = g.caixa > 0 ? g.caixa : 0; g.den = g.den || 0; g.ladroes = g.ladroes || 0; return g; }
const resp = (E, id) => estado(E).resp[id] || 0, dono = (E, id) => { const g = estado(E), d = g.terr[id]; return d === 'eu' || TURMAS[d] ? d : T(id).dono; };
const NIVEIS = [[60, 'Aliado'], [25, 'Amigo'], [-29, 'Neutro'], [-59, 'Desafeto'], [-101, 'Inimigo']], nivel = v => NIVEIS.find(n => v >= n[0])[1];
const hostil = (E, id) => TURMAS[id] ? resp(E, id) <= -30 : false, aliado = (E, id) => id === 'eu' || resp(E, id) >= 60;
function respeito(E, id, v) { // muda o respeito com uma turma; a rival sente metade ao contrário
  if (!TURMAS[id] || !v) return 0; const g = estado(E), m = (k, q) => { g.resp[k] = Math.round(lim((g.resp[k] || 0) + q, -100, 100) * 10) / 10; }; m(id, v); const rv = TURMAS[id].rival; if (rv && v > 0) m(rv, -v / 2); return g.resp[id];
}
const bloco = (CD, t) => { const o = Math.floor((CD.N - 11) / 2); return t.b.map(v => Math.min(CD.N - 1, Math.max(0, v + o))); }; // os quarteirões foram marcados numa cidade de 11 por 11: nas outras, contam a partir do meio
const canto = (CD, t) => { const c = CD.CELL, m = CD.RUA / 2, b = bloco(CD, t); return [CD.INI + b[0] * c + m, CD.INI + b[1] * c + m, CD.INI + (b[2] + 1) * c + m, CD.INI + (b[3] + 1) * c + m]; }; // [x0, z0, x1, z1] pelo meio das ruas
function onde(CD, x, z) { for (const t of TERR) { const [a, b, c, d] = canto(CD, t); if (x >= a && x < c && z >= b && z < d) return t; } return null; }
const forca = (E, id) => { const f = estado(E).forca[id]; return f === undefined ? 2 : f; };
/* as ondas para tomar um território: quantos vêm, quanto aguentam e o que carregam. Denúncia e brigas antes deixam a turma mais fraca */
function ondas(E, id) { const f = forca(E, id), d = grupo(dono(E, id)), n = [2, 3, 3].map((q, i) => q + (f > 1 && i ? 1 : 0)); return n.map((q, i) => ({ n: q, vida: 32 + i * 10 + f * 4, arma: d.arma.slice(0, i === 0 ? 2 : d.arma.length), chefe: i === n.length - 1 ? d.chefe : null })); }
function tomar(E, id) { const g = estado(E), de = dono(E, id); if (de === 'eu') return null; g.terr[id] = 'eu'; g.forca[id] = 1; g.tomados = (g.tomados || 0) + 1; respeito(E, de, -30); return de; }
function perder(E, id) { const g = estado(E); if (g.terr[id] !== 'eu') return null; delete g.terr[id]; g.forca[id] = 2; return T(id).dono; }
const meus = E => TERR.filter(t => dono(E, t.id) === 'eu'), rendaDia = E => meus(E).reduce((s, t) => s + t.renda, 0), restaMilicia = E => TERR.some(t => dono(E, t.id) === 'sossego');
/* vira o dia: junta a renda (guarda no máximo 3 dias) e sorteia se alguém tenta retomar um território. Devolve { ganhou (k), ataque } */
function virarDia(E, dia, r) {
  const g = estado(E); if (g.dia === undefined || dia < g.dia) { g.dia = dia; return { ganhou: 0, ataque: null }; } const n = dia - g.dia; if (n <= 0) return { ganhou: 0, ataque: null }; g.dia = dia;
  const rd = rendaDia(E), antes = g.caixa; g.caixa = Math.round(Math.min(rd * 3, g.caixa + rd * n) * 1e5) / 1e5; for (const id in g.forca) if (dono(E, id) !== 'eu' && g.forca[id] < 2) g.forca[id]++; for (const k in g.resp) if (Math.abs(g.resp[k]) < 60) g.resp[k] = Math.round(g.resp[k] * .97 * 10) / 10; // o tempo acalma, mas grande amizade e grande raiva ficam
  const m = meus(E); return { ganhou: Math.max(0, g.caixa - antes), ataque: m.length && r() < Math.min(.45, .12 + m.length * .05) ? m[Math.floor(r() * m.length)].id : null };
}
function sacar(E) { const g = estado(E), v = g.caixa; g.caixa = 0; return v; }
/* serviços que cada turma pede. prazo em segundos; k = pagamento em relação à base; resp = quanto sobe */
const COISAS = { domino: ['a mesa nova de dominó', 'o troféu do campeonato da praça', 'cem pastéis para a final'], kombi: ['o câmbio da Kombi', 'o pneu careca (o melhor que eles têm)', 'o rádio que só pega uma estação'], fliper: ['uma sacola de fichas raras', 'a placa do fliperama', 'o controle remendado com fita'], iate: ['o blazer que ficou na lavanderia', 'os canapés da festa', 'o cachorro de penteado novo'] };
const SERVICOS = { entrega: { ico: '📦', nome: 'Entrega rápida', prazo: 100, k: .006, resp: 9 }, pintar: { ico: '🎨', nome: 'Pintar o muro do rival', prazo: 200, k: .009, resp: 13 }, briga: { ico: '👊', nome: 'Acertar as contas', prazo: 240, k: .014, resp: 16 } };
function servico(id, tipo, r) { const s = SERVICOS[tipo], g = TURMAS[id], rv = TURMAS[g.rival]; if (!s || !rv) return null; const c = COISAS[id][Math.floor(r() * 3)]; return { tipo, turma: id, ...s, txt: tipo === 'entrega' ? `Leve ${c} até o ponto marcado antes do tempo acabar.` : tipo === 'pintar' ? `Deixe o recado no muro da ${rv.nome} e saia de lá inteiro.` : `Três da ${rv.nome} andaram falando demais. Resolva na rua.` }; }
/* a taxa da milícia: o que acontece com cada resposta */
function taxa(E, acao, r) { const g = estado(E); if (acao === 'pagar') { respeito(E, 'sossego', 4); return { ok: true, k: .004, torcida: .3 }; } if (acao === 'denunciar') { const deu = r() < Math.min(.85, .5 + g.den * .07); g.den++; respeito(E, 'sossego', -12); if (deu) for (const t of TERR) if (dono(E, t.id) === 'sossego') g.forca[t.id] = Math.max(0, forca(E, t.id) - 1); return { ok: deu, k: 0, torcida: deu ? .6 : .2 }; } respeito(E, 'sossego', -18); return { ok: true, k: 0, torcida: 0 }; }
/* o que o ladrão leva de você: pouco, com teto; a recompensa por pegar um ladrão */
const levou = (base, saldo) => Math.round(Math.min(Math.max(0, saldo) * .05, base * .02) * 1000) / 1000, recompensa = base => Math.max(.05, Math.round(base * .004 * 1000) / 1000);
/* qual confusão de rua aparece agora. q = { noite, praia, carro (tem carro seu parado por perto), terr (dono do território onde você está), dirigindo } */
function sorteio(E, q, r) { const l = []; const p = (id, n) => { if (n > 0) l.push([id, n]); }; p('assalto', q.dirigindo ? 1 : 3); p('comigo', q.dirigindo ? 0 : q.noite ? 2.4 : .8); p('furto', q.carro && !q.dirigindo ? 1.2 : 0); p('arrastao', q.praia && !q.noite ? 5 : 0); p('taxa', q.terr === 'sossego' ? 6 : restaMilicia(E) ? .5 : 0); p('foto', q.dirigindo ? 0 : 2.4); const s = l.reduce((a, b) => a + b[1], 0); let v = r() * s; for (const [id, n] of l) if ((v -= n) < 0) return id; return 'foto'; }
WF.Gangues = { TURMAS, OUTROS, TERR, SERVICOS, grupo, T, estado, resp, dono, nivel, hostil, aliado, respeito, bloco, canto, onde, forca, ondas, tomar, perder, meus, rendaDia, restaMilicia, virarDia, sacar, servico, taxa, levou, recompensa, sorteio };
})(typeof window !== 'undefined' ? window : globalThis);
