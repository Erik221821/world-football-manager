/* NOITE DO MUNDO ABERTO (regras puras, sem tela): horário das festas, o minijogo de ritmo, amizades, foto com fãs e o que
   a noitada faz com a carreira. Os lugares nascem em mundo-aberto.js (C.festas); a parte 3D e os painéis ficam em mundo-noite3d.js.
   A primeira noite depois de um jogo é folga; da segunda em diante já é véspera do próximo jogo, e a imprensa fica de olho. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, M = WF.Motor, cl = (v, a, b) => v < a ? a : v > b ? b : v, r1 = v => Math.round(v * 10) / 10;
const ABRE = 19, FECHA = 4, GASTO = 14; // das 19h às 4h; cada dança gasta 14 de energia
const aberta = hora => { const h = ((hora % 24) + 24) % 24; return h >= ABRE || h < FECHA; };
const noiteDe = hora => Math.floor((hora - 12) / 24); // a mesma noite vai do meio-dia ao meio-dia seguinte
const ateAbrir = hora => aberta(hora) ? 0 : ABRE - hora % 24;
const TIPOS = { // preços em mil reais, como nas barracas de lanche
  balada: { txt: 'Casa noturna: pista, DJ e luzes', bpm: 124, fama: .5, moral: 3, risco: 1, cor: '#ff3fa4', entrada: .06, bebidas: [['🍹 Suco de frutas gelado', .018, 14], ['🥤 Refrigerante', .01, 8], ['💧 Água', .005, 6]] },
  comunidade: { txt: 'Paredão de som, comida boa e varal de luzes', bpm: 112, fama: .3, moral: 4, risco: .55, rep: 1, cor: '#ffb52e', bebidas: [['🍢 Espetinho com farofa', .015, 18], ['🥤 Refrigerante', .006, 8], ['🧃 Suco de maracujá', .008, 11]] },
  praia: { txt: 'Fogueira, tochas e DJ ao ar livre', bpm: 104, fama: .4, moral: 4, risco: .75, cor: '#ff8a2e', bebidas: [['🥥 Água de coco', .008, 12], ['🌽 Milho verde', .01, 14], ['🍉 Suco de melancia', .01, 12]] }
};

// ---------- minijogo de ritmo: três setas descem até a linha; toque na hora ----------
const Ritmo = {
  JAN: .17, BOM: .085, // janelas em segundos: acerto e acerto perfeito
  nova(semente, bpm) { const r = M.criarRng(M.hash(semente || 1, 'ritmo')), b = 60 / (bpm || 112), notas = []; let t = b * 4, ant = -1; // começa depois de um compasso
    for (let k = 0; k < 40; k++) { const fase = k / 40; let l = r.int(3); if (l === ant && r.chance(.6)) l = (l + 1) % 3; ant = l; notas.push({ t, l, ok: 0 }); t += b * (fase > .35 && r.chance(.12 + fase * .22) ? .5 : r.chance(.2) ? 2 : 1); }
    return { t: 0, b, notas, i: 0, pontos: 0, seq: 0, melhor: 0, certos: 0, perfeitos: 0, fim: 0, dura: t + b, ult: '', tu: 0 }; },
  passo(e, dt) { if (e.fim) return e; e.t += dt; e.tu = Math.max(0, e.tu - dt); while (e.i < e.notas.length && (e.notas[e.i].ok || e.notas[e.i].t < e.t - Ritmo.JAN)) { const n = e.notas[e.i++]; if (!n.ok) { n.ok = -1; e.seq = 0; e.ult = 'Passou!'; e.tu = .4; } } if (e.t > e.dura) e.fim = 1; return e; },
  toque(e, l) { if (e.fim) return 0; let m = null; for (let k = e.i; k < e.notas.length && e.notas[k].t < e.t + Ritmo.JAN; k++) { const n = e.notas[k]; if (!n.ok && n.l === l && Math.abs(n.t - e.t) <= Ritmo.JAN && (!m || Math.abs(n.t - e.t) < Math.abs(m.t - e.t))) m = n; }
    if (!m) { e.seq = 0; e.ult = 'Fora do ritmo'; e.tu = .35; return 0; } const p = Math.abs(m.t - e.t) <= Ritmo.BOM ? 2 : 1; m.ok = p; e.seq++; e.melhor = Math.max(e.melhor, e.seq); e.certos++; if (p > 1) e.perfeitos++; e.pontos += p * 10 + Math.min(20, e.seq); e.ult = p > 1 ? 'Perfeito!' : 'Boa!'; e.tu = .4; return p; },
  nota: e => e.notas.length ? cl((e.certos - e.perfeitos) * .7 + e.perfeitos, 0, e.notas.length) / e.notas.length : 0 // de 0 a 1
};
const estrelas = n => n >= .85 ? 5 : n >= .68 ? 4 : n >= .48 ? 3 : n >= .25 ? 2 : 1;

// ---------- estado salvo (tudo opcional: saves antigos abrem) ----------
function padrao(E) {
  const x = E.noite = E.noite && typeof E.noite === 'object' && !Array.isArray(E.noite) ? E.noite : {};
  for (const k of ['rec', 'feitos']) if (!x[k] || typeof x[k] !== 'object' || Array.isArray(x[k])) x[k] = {}; if (!Array.isArray(x.amigos)) x.amigos = [];
  for (const k of ['saidas', 'total', 'flagras']) if (typeof x[k] !== 'number' || !isFinite(x[k])) x[k] = 0; return x;
}
const jogoDe = C => { const K = WF.Carreira; if (!C || !C.eu || C.fim || !K || !K.jogosDaData) return null; try { return K.jogosDaData(C).find(j => !j.res && K.euNoJogo(C, j)) || null; } catch (e) { return null; } };
const marcaData = C => C ? (C.temporada || 0) * 1000 + (C.data || 0) : 0;
function sair(E, C) { // conta a noite de hoje (uma vez só) e diz se é folga ou véspera
  const x = padrao(E), n = noiteDe(E.hora), d = marcaData(C); if (x.data !== d) { x.data = d; x.saidas = 0; x.n = null; } if (x.n !== n) { x.n = n; x.saidas++; x.total++; x.feitos = {}; x.pego = 0; x.vista = 0; } return x;
}
function vespera(E, C) { const x = padrao(E), novo = x.data !== marcaData(C), hoje = !novo && x.n === noiteDe(E.hora); return !!jogoDe(C) && (novo ? 0 : x.saidas) + (hoje ? 0 : 1) > 1; }
function risco(o) { // chance de a imprensa flagrar; fora da carreira é sempre zero
  if (!o.carreira) return 0; const h = ((o.hora % 24) + 24) % 24, tarde = h >= 1 && h < 12 ? .15 : 0, f = (TIPOS[o.tipo] || TIPOS.balada).risco;
  return cl((o.vespera ? .3 + (o.fama || 0) / 220 + tarde : .02 + (o.fama || 0) / 1500) * f + (o.fotos ? o.vespera ? .12 : .01 : 0), 0, .85);
}
function efeitos(o) { // o que uma dança faz: nota de 0 a 1; repetir na mesma noite só cansa
  const T = TIPOS[o.tipo] || TIPOS.balada, k = o.repetida ? .15 : .4 + .6 * cl(o.nota, 0, 1);
  return { energia: -GASTO, fama: Math.round(T.fama * k * 100) / 100, moral: o.repetida ? 0 : Math.round(T.moral * k), rep: T.rep && !o.repetida ? r1(T.rep * k) : 0, cond: o.carreira ? (o.vespera ? -7 : -4) : 0 };
}
function aplicar(C, x) { // mexe no atleta da carreira sem sair dos limites
  const K = WF.Carreira, e = C && C.eu, j = e && K && K.eu(C); if (!j) return; const s = (o, k, d, a) => { if (d) o[k] = r1(cl((+o[k] || 0) + d, a || 0, 100)); };
  s(e, 'conf', x.conf); s(e, 'torcida', x.torcida); s(e, 'fama', x.fama); if (x.moral) j.moral = cl(Math.round((+j.moral || 60) + x.moral), 20, 100); if (x.cond) j.cond = cl(Math.round((+j.cond || 80) + x.cond), 30, 100);
}
function flagra(E, C, nomeLugar) { // saiu no jornal: técnico e torcida não gostam (mesma manchete da vida do jogador)
  const K = WF.Carreira, x = padrao(E), j = C && C.eu && K.eu(C), v = vespera(E, C); if (!j) return null; x.flagras++; x.pego = 1; if (v) x.flD = marcaData(C);
  const ef = v ? { conf: -5, torcida: -4, fama: 1 } : { fama: .5, conf: -.5 }, txt = v ? `${j.nome} foi visto dançando em ${nomeLugar} na véspera do jogo.` : `${j.nome} aproveitou a noite de folga em ${nomeLugar}.`; aplicar(C, ef);
  if (K.fofoca) K.fofoca(C, v ? '📸' : '🕺', v ? 'Flagra na balada' : 'Noite de folga', txt, v ? -4 : 0); if (v && K.noticia) K.noticia(C, '📸', `${txt} O técnico não gostou nada.`, 'clube', 'Flagra na balada'); return { vespera: v, txt, ef };
}
function voltarPraCasa(E, C, lugar) { // depois de dançar ou tirar foto: um sorteio por noite, sempre igual para a mesma noite
  const x = padrao(E); if (!C || x.pego || vespera(E, C) && x.flD === marcaData(C)) return null; /* uma bronca por jogo já basta */ const fama = C.eu && C.eu.fama || 0, v = vespera(E, C), p = risco({ carreira: 1, vespera: v, hora: E.hora, fama, tipo: lugar.tipo, fotos: x.vista });
  const d = M.criarRng(M.hash(E.seed || 7, 'flagra', marcaData(C), x.n))(); return d < p ? flagra(E, C, lugar.nome.replace('Festa · ', '')) : null;
}

// ---------- gente que você conhece na noite ----------
const NOMES = ['Bia', 'Caio', 'Duda', 'Enzo', 'Fê', 'Gabi', 'Heitor', 'Iara', 'João', 'Kiko', 'Lara', 'Malu', 'Nando', 'Olga', 'Pedro', 'Rute', 'Sol', 'Téo', 'Vivi', 'Yuri'];
const QUEM = { balada: ['toca teclado numa banda', 'estuda arquitetura', 'dança em um grupo da cidade', 'faz vídeos de comida'], comunidade: ['é cozinheira de mão cheia', 'dá aula de percussão para as crianças', 'joga no time do bairro', 'pinta os murais da vila'], praia: ['dá aula de surfe', 'cuida das tartarugas da praia', 'joga vôlei de areia', 'toca violão na fogueira'] };
const PAPOS = [['⚽ Contar uma história do campo', 'A roda inteira riu da sua história.'], ['🎵 Perguntar da música', 'Vocês gostam das mesmas músicas!'], ['🍽️ Chamar para dividir um lanche', 'Nada une mais do que comida boa.']];
function pessoa(E, lugar) { const x = padrao(E), r = M.criarRng(M.hash(E.seed || 7, 'gente', lugar.id, noiteDe(E.hora))), nomes = NOMES.filter(n => !x.amigos.some(a => a.nome === n)); return { nome: r.item(nomes.length ? nomes : NOMES), quem: r.item(QUEM[lugar.tipo]), gosta: r.int(3) }; }
function amizade(E, lugar, papo) { // acertar o assunto preferido rende um amigo novo; os outros rendem uma boa conversa
  const x = padrao(E), p = pessoa(E, lugar), k = 'papo_' + lugar.id; if (x.feitos[k]) return null; x.feitos[k] = 1; const novo = papo === p.gosta && !x.amigos.some(a => a.nome === p.nome); if (novo) { x.amigos.push({ nome: p.nome, quem: p.quem, onde: lugar.nome }); if (x.amigos.length > 40) x.amigos.shift(); }
  return { novo, p, txt: PAPOS[papo][1] };
}
WF.MundoNoite = { ABRE, FECHA, GASTO, TIPOS, PAPOS, Ritmo, aberta, noiteDe, ateAbrir, estrelas, padrao, jogoDe, sair, vespera, risco, efeitos, aplicar, flagra, voltarPraCasa, pessoa, amizade };
})(typeof window !== 'undefined' ? window : globalThis);
