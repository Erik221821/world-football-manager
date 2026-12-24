/* =====================================================================
   MOTOR DE SIMULAÇÃO - não conhece tela, 2D, 3D nem navegador.
   simular(config, comandos) -> partida (log de eventos)
   Mesma config + mesma semente + mesmos comandos = mesma partida, sempre.
   Só usa operações exatas (+ - * / sqrt) para dar igual em qualquer aparelho.
   ===================================================================== */
(function (raiz) {
'use strict';

// ---------- Parâmetros de calibragem (seção 6.3 do documento) ----------
const PAR = {
  acao: 1.06,          // frequência de ações ofensivas
  gol: 1.12,           // multiplicador geral de conversão
  perda: 0.27,         // ação termina em perda de bola
  faltaAtaque: 0.115,  // ação termina em falta
  penalti: 0.0062,     // ação termina em pênalti
  impedimento: 0.05,
  cruzamento: 0.24,
  faltaMeio: 0.33,     // falta em minuto sem ação ofensiva
  amarelo: 0.165,      // cartão por falta
  vermelhoDireto: 0.0024,
  segundoAmarelo: 0.22,// jogador amarelado toma mais cuidado
  lesao: 0.0026,       // por minuto, por partida
  casa: 1.025,         // vantagem de jogar em casa
  varGol: 0.085,       // gol revisado no VAR (metade é anulada)
  varPenalti: 0.25     // pênalti revisado no VAR (um terço é cancelado)
};

// ---------- Aleatoriedade com semente ----------
function criarRng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.entre = (x, y) => x + (y - x) * f();
  f.int = n => Math.floor(f() * n);
  f.chance = p => f() < p;
  f.item = v => v[Math.floor(f() * v.length)];
  f.peso = (v, peso) => {
    let s = 0; const p = v.map(x => { const w = Math.max(0, peso(x)); s += w; return w; });
    let r = f() * s;
    for (let i = 0; i < v.length; i++) { r -= p[i]; if (r < 0) return v[i]; }
    return v[v.length - 1];
  };
  return f;
}
function hash() {
  let h = 2166136261;
  for (const c of Array.prototype.join.call(arguments, '|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h >>> 0;
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const r1 = v => Math.round(v * 10) / 10;
const cubo = v => v * v * v;

// ---------- Formações: [posição, u, v] (u = distância do próprio gol) ----------
const FIXAS = {
  '4-3-3':   [['GOL',4,34],['LAT',25,8],['ZAG',19,25],['ZAG',19,43],['LAT',25,60],['MEI',38,34],['MEI',47,18],['MEI',47,50],['ATA',66,12],['ATA',71,34],['ATA',66,56]],
  '4-4-2':   [['GOL',4,34],['LAT',25,8],['ZAG',19,25],['ZAG',19,43],['LAT',25,60],['MEI',46,10],['MEI',41,27],['MEI',41,41],['MEI',46,58],['ATA',68,26],['ATA',68,42]],
  '4-2-3-1': [['GOL',4,34],['LAT',25,8],['ZAG',19,25],['ZAG',19,43],['LAT',25,60],['MEI',36,26],['MEI',36,42],['MEI',55,12],['MEI',54,34],['MEI',55,56],['ATA',71,34]],
  '3-5-2':   [['GOL',4,34],['ZAG',20,18],['ZAG',18,34],['ZAG',20,50],['MEI',46,7],['MEI',38,25],['MEI',49,34],['MEI',38,43],['MEI',46,61],['ATA',68,26],['ATA',68,42]],
  '5-3-2':   [['GOL',4,34],['LAT',27,7],['ZAG',19,20],['ZAG',17,34],['ZAG',19,48],['LAT',27,61],['MEI',40,34],['MEI',46,19],['MEI',46,49],['ATA',66,26],['ATA',66,42]],
  '4-4-2 losango': [['GOL',4,34],['LAT',25,8],['ZAG',19,25],['ZAG',19,43],['LAT',25,60],['MEI',36,34],['MEI',46,18],['MEI',46,50],['MEI',57,34],['ATA',70,26],['ATA',70,42]],
  '4-1-4-1': [['GOL',4,34],['LAT',25,8],['ZAG',19,25],['ZAG',19,43],['LAT',25,60],['MEI',34,34],['MEI',50,10],['MEI',46,26],['MEI',46,42],['MEI',50,58],['ATA',70,34]],
  '4-5-1':   [['GOL',4,34],['LAT',24,8],['ZAG',18,25],['ZAG',18,43],['LAT',24,60],['MEI',45,8],['MEI',38,22],['MEI',43,34],['MEI',38,46],['MEI',45,60],['ATA',68,34]],
  '4-3-2-1': [['GOL',4,34],['LAT',25,8],['ZAG',19,25],['ZAG',19,43],['LAT',25,60],['MEI',37,34],['MEI',43,18],['MEI',43,50],['MEI',57,25],['MEI',57,43],['ATA',71,34]],
  '4-2-4':   [['GOL',4,34],['LAT',25,8],['ZAG',19,25],['ZAG',19,43],['LAT',25,60],['MEI',41,24],['MEI',41,44],['ATA',64,9],['ATA',70,26],['ATA',70,42],['ATA',64,59]],
  '3-4-3':   [['GOL',4,34],['ZAG',20,18],['ZAG',18,34],['ZAG',20,50],['MEI',46,7],['MEI',40,25],['MEI',40,43],['MEI',46,61],['ATA',66,13],['ATA',71,34],['ATA',66,55]],
  '3-4-2-1': [['GOL',4,34],['ZAG',20,18],['ZAG',18,34],['ZAG',20,50],['MEI',45,7],['MEI',38,25],['MEI',38,43],['MEI',45,61],['MEI',57,25],['MEI',57,43],['ATA',71,34]],
  '5-4-1':   [['GOL',4,34],['LAT',27,7],['ZAG',19,20],['ZAG',17,34],['ZAG',19,48],['LAT',27,61],['MEI',46,11],['MEI',40,26],['MEI',40,42],['MEI',46,57],['ATA',68,34]],
  '5-2-3':   [['GOL',4,34],['LAT',27,7],['ZAG',19,20],['ZAG',17,34],['ZAG',19,48],['LAT',27,61],['MEI',41,25],['MEI',41,43],['ATA',65,13],['ATA',70,34],['ATA',65,55]]
};
/* Desenho livre: "4-3-3~1:4520a7:3010-" é o 4-3-3 com a vaga 1 em (45, 20) na função "a" e a vaga 7 em (30, 10) sem função.
   Fica tudo no nome da formação, então vale igual no save, na partida ao vivo, no jogo controlado, na repetição e online. */
const zona = (x, y) => { const lado = y < 15 || y > 53; return x < 31 ? (lado ? 'LAT' : 'ZAG') : x < 36 && lado ? 'LAT' : x < 62 ? 'MEI' : 'ATA'; };
const lidas = new Map();
function lerLivre(nome) {
  if (nome.length > 90) return undefined; if (lidas.has(nome)) return lidas.get(nome); const m = /^([^~]+)~((?:[1-9a]:\d{4}[a-z-])+)$/.exec(nome), b = m && Object.prototype.hasOwnProperty.call(FIXAS, m[1]) && FIXAS[m[1]]; let r;
  if (b) {
    r = b.map(s => s.slice()); for (const q of m[2].match(/.{7}/g)) { const i = parseInt(q[0], 16), x = clamp(+q.slice(2, 4), 12, 78), y = clamp(+q.slice(4, 6), 3, 65); r[i] = [zona(x, y), x, y]; if (q[6] !== '-') r[i].push(q[6]); }
    const n = p => r.filter(s => p.includes(s[0])).length; if (n(['ZAG', 'LAT']) < 2 || !n(['MEI']) || !n(['ATA'])) r = undefined; // time sem defesa, sem meio ou sem ataque não vale
  }
  if (lidas.size > 300) lidas.clear(); lidas.set(nome, r); return r;
}
const FORMACOES = new Proxy(FIXAS, { get: (o, k) => typeof k === 'string' && k.includes('~') ? lerLivre(k) : o[k] });
/* monta o nome a partir das vagas (só anota as que mudaram); devolve null quando o desenho não vale */
function montarLivre(base, vagas) {
  base = String(base).split('~')[0]; const b = FIXAS[base], d = n => String(Math.round(n)).padStart(2, '0'); let t = ''; if (!b) return null; vagas.forEach((s, i) => { if (i && (s[1] !== b[i][1] || s[2] !== b[i][2] || s[3])) t += `${i.toString(16)}:${d(clamp(s[1], 12, 78))}${d(clamp(s[2], 3, 65))}${s[3] || '-'}`; }); const n = t ? base + '~' + t : base; return FORMACOES[n] ? n : null;
}
function nomeFormacao(f) { // o que a pessoa lê na tela
  f = String(f || ''); if (!f.includes('~')) return f; const S = FORMACOES[f], base = f.split('~')[0]; if (!S) return base; const mudou = S.some((s, i) => s[1] !== FIXAS[base][i][1] || s[2] !== FIXAS[base][i][2]), n = (...p) => S.filter(s => p.includes(s[0])).length; return mudou ? `${n('ZAG', 'LAT')}-${n('MEI')}-${n('ATA')} livre` : base;
}
const COMPAT = {
  GOL: { GOL: 1, ZAG: .35, LAT: .35, MEI: .35, ATA: .35 },
  ZAG: { ZAG: 1, LAT: .93, MEI: .88, ATA: .75, GOL: .4 },
  LAT: { LAT: 1, ZAG: .92, MEI: .9, ATA: .84, GOL: .4 },
  MEI: { MEI: 1, LAT: .9, ATA: .91, ZAG: .85, GOL: .4 },
  ATA: { ATA: 1, MEI: .91, LAT: .8, ZAG: .72, GOL: .35 }
};
const compat = (j, vaga) => api.compat ? api.compat(j, vaga) : COMPAT[vaga][j.pos]; // talento.js: quem sabe jogar em outra posição quase não perde força
const TATICA_PADRAO = { mentalidade: 0, pressao: 0, ritmo: 0, linha: 0, auxiliar: true, penalti: null, falta: null, escanteio: null };

// ---------- Qualidade por setor ----------
const SETOR = {
  ATA: a => (a.fin * 3 + a.dri + a.vel + a.pos) / 6,
  MEI: a => (a.pas * 2 + a.vis * 2 + a.res + a.des) / 6,
  DEF: a => (a.des * 2 + a.pos * 2 + a.for + a.vel) / 6,
  GOL: a => (a.ref * 2 + a.pos + a.aer) / 4
};
const setorDe = pos => pos === 'ZAG' || pos === 'LAT' ? 'DEF' : pos;
function geral(j) { return Math.round(SETOR[setorDe(j.pos)](j.attr)); }
function fator(p) { // p = {j, slot, cond, moral}
  return (0.72 + 0.28 * p.cond / 100) * (1 + (p.moral - 70) * 0.0009) *
    (1 + ((p.j.forma === undefined ? 50 : p.j.forma) - 50) * 0.0006) * (p.j.nervo ? 1 - .07 * p.j.nervo : 1) * compat(p.j, p.slot[0]) * (api.encaixe ? api.encaixe(p.j, p.slot) : 1); // funcoes.js: posição exata e função
}

// Escolhe os jogadores para os espaços da formação (determinístico)
function distribuir(jogadores, formacao) {
  const slots = FORMACOES[formacao], livres = jogadores.slice(), res = new Array(slots.length).fill(null);
  const lugar = (j, s) => api.lugar ? api.lugar(j, s) : 1; // comissao.js: lado do campo e função
  for (const minimo of [1, .97, .9, .8, .3]) slots.forEach((s, i) => {
    if (res[i]) return;
    let m = null;
    for (const j of livres) {
      const c = compat(j, s[0]); if (c < minimo) continue;
      const n = c * geral(j) * (.6 + .4 * (j.cond === undefined ? 100 : j.cond) / 100) * (.9 + .1 * lugar(j, s));
      if (!m || n > m.n) m = { j, n };
    }
    if (m) { res[i] = m.j; livres.splice(livres.indexOf(m.j), 1); }
  });
  return api.lugar ? ajeitar(res, slots) : res;
}
function ajeitar(v, S) { // os mesmos jogadores, cada um no lado e na função dele: troca dois de lugar enquanto isso melhorar o time
  const n = (j, s) => j ? compat(j, s[0]) * 60 + api.lugar(j, s) : 0; for (let k = 0, muda = true; muda && k < 8; k++) { muda = false; for (let a = 1; a < v.length; a++) for (let b = a + 1; b < v.length; b++) if (v[a] && v[b] && n(v[a], S[b]) + n(v[b], S[a]) > n(v[a], S[a]) + n(v[b], S[b]) + .02) { [v[a], v[b]] = [v[b], v[a]]; muda = true; } } return v;
}
function completar(time, ids, formacao) { // mantém quem está escalado e preenche só as vagas de quem não pode jogar
  const S = FORMACOES[formacao], J = id => time.jogadores.find(j => j.id === id), v = S.map((s, i) => { const j = J(ids[i]); return j && disponivel(j) ? j : null; }); if (!v.includes(null)) return ids;
  for (const min of [1, .97, .9, .8, 0]) S.forEach((s, i) => { if (v[i]) return; let m = null; for (const j of time.jogadores) { if (v.includes(j) || !disponivel(j)) continue; const c = compat(j, s[0]); if (c < min) continue; const n = c * geral(j) * (.6 + .4 * (j.cond === undefined ? 100 : j.cond) / 100) * (.9 + .1 * (api.lugar ? api.lugar(j, s) : 1)); if (!m || n > m.n) m = { j, n }; } if (m) v[i] = m.j; });
  return v.filter(Boolean).map(j => j.id);
}
const improvisa = (time, formacao) => { const S = FORMACOES[formacao], ids = escalar(time, formacao); return S.filter((s, i) => { const j = time.jogadores.find(x => x.id === ids[i]); return !j || compat(j, s[0]) < .97; }).length; };
function disponivel(j) { return !(j.suspenso > 0) && !(j.lesao > 0); }
function escalar(time, formacao) {
  return distribuir(time.jogadores.filter(disponivel), formacao).filter(Boolean).map(j => j.id);
}
// Força exibida do time (todos descansados)
function forcaTime(time, formacao, titulares) {
  const ids = titulares || escalar(time, formacao), s = { ATA: [], MEI: [], DEF: [], GOL: [] };
  FORMACOES[formacao].forEach((sl, i) => {
    const j = time.jogadores.find(x => x.id === ids[i]); if (!j) return;
    const k = setorDe(sl[0]); s[k].push(SETOR[k](j.attr) * compat(j, sl[0]));
  });
  const m = v => v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
  return { ataque: m(s.ATA), meio: m(s.MEI), defesa: m(s.DEF), goleiro: m(s.GOL) };
}

const naFuncao = s => s[3] && api.vagaDaFuncao ? api.vagaDaFuncao(s) : s; // a função mexe um pouco no lugar em que ele joga
const est = (j, uso) => api.estilo ? api.estilo(j, uso) : 0; // habilidades: 0, 1 ou 2 (dourada)
// Posição tática esperada: usada pelo motor para os eventos e pelos leitores para desenhar
function posTatica(slot, bu, bv, comPosse) {
  if (slot[0] === 'GOL') return [clamp(4 + (bu - 40) * 0.13, 2.5, 13), 34 + (bv - 34) * 0.14];
  const aperto = comPosse ? 1 : 0.84;
  return [clamp(slot[1] + (bu - 50) * 0.44 + (comPosse ? 5 : -4), 7, 98),
    clamp(34 + (slot[2] - 34) * aperto + (bv - 34) * 0.26, 2, 66)];
}

// ---------- Nervosismo: só em jogo importante, e só em alguns jogadores ----------
const CALMA = { Nervoso: .75, Briguento: .28, Equilibrado: .24, 'Líder': .05, Decisivo: .03, Frio: .02 };
function nervosismo(j, importancia, semente) { // de 0 (tranquilo) a 1 (tremendo); importancia vai de 0 a 1
  if (!(importancia > .25)) return 0; const r = criarRng(hash(semente, j.id, 'nervos')), i = j.idade || 26, base = CALMA[j.pers] === undefined ? .2 : CALMA[j.pers];
  const p = clamp((base + (i <= 20 ? .16 : i <= 22 ? .08 : i >= 31 ? -.08 : 0) - (j.attr.fri - 70) / 200) * (.35 + importancia * .85), 0, .85);
  return r() < p ? Math.round((.35 + r() * .65 * importancia) * 100) / 100 : 0;
}

// ---------- Cobrança de pênalti (seção 5.3) ----------
// zona: 0..2 alto (esq, centro, dir), 3..5 baixo. lado do goleiro: 0 esq, 1 centro, 2 dir (visão do cobrador)
function chancesPenalti(cob, gol, esc, def, pressao) {
  const alta = esc.zona < 3 ? 1 : 0, forca = esc.forca === undefined ? 60 : esc.forca;
  const nervo = cob.nervo === undefined ? cob.j.nervo || 0 : cob.nervo, pers = { Frio: .4, Decisivo: .5, 'Líder': .8, Nervoso: 1.6 }[cob.j.pers] || 1;
  const timing = esc.timing === undefined || esc.timing === null ? 0.02 : esc.timing * 0.07 - 0.02;
  const fora = clamp(0.06 + 0.10 * alta + pressao * pers * 0.08 - cob.j.attr.fri / 600 - timing +
    (forca > 80 ? (forca - 80) * 0.003 : 0) + (100 - cob.cond) * 0.0006 + (70 - cob.moral) * 0.0005 , 0.01, 0.30) + nervo * .1;
  const trave = 0.03 + 0.03 * alta;
  const defesa = clamp(0.40 + (gol.j.attr.pen - cob.j.attr.fin) / 300 + (gol.j.attr.ref - 75) / 500 + (1 - alta) * 0.05 +
    (esc.zona % 3 === 1 ? 0.12 : 0) + (50 - forca) * 0.002 - (def.esperar ? 0.06 : 0) + nervo * .06, 0.15, 0.70);
  return { fora, trave, defesa };
}
function cobrarPenalti(rng, cob, gol, esc, def, pressao) {
  const c = chancesPenalti(cob, gol, esc, def, pressao), a = rng(), b = rng(), d = rng();
  let acertou = def.lado === esc.zona % 3;
  if (!acertou && def.esperar && b < (esc.forca < 45 ? 0.45 : 0.15)) acertou = true; // esperou e leu o chute
  let resultado = 'GOL';
  if (a < c.fora) resultado = 'FORA'; else if (a < c.fora + c.trave) resultado = 'TRAVE';
  else if (acertou && d < c.defesa) resultado = 'DEFENDIDO';
  return { resultado, acertou, zona: esc.zona, forca: esc.forca, lado: acertou ? esc.zona % 3 : def.lado };
}
function escolhaCobradorIA(rng, j) {
  const t = j.tend || [40, 20, 40], r = rng() * 100;
  const lado = r < t[0] ? 0 : r < t[0] + t[1] ? 1 : 2;
  return { zona: lado + (rng() < 0.36 ? 0 : 3), forca: Math.round(45 + rng() * 45), timing: null };
}
function escolhaGoleiroIA(rng, cob) {
  const t = cob.tend || [40, 20, 40], r = rng() * 100, m = [(t[0] + 40) / 2, (t[1] + 10) / 2];
  return { lado: r < m[0] ? 0 : r < m[0] + m[1] ? 1 : 2, esperar: rng() < 0.2 };
}

// =====================================================================
//  SIMULAÇÃO
// =====================================================================
function simular(cfg, comandos) {
  const rng = criarRng(cfg.seed), rngBriga = criarRng(hash(cfg.seed, 'briga')), regras = cfg.regras || {}, cmds = (comandos || []).slice();
  const eventos = [], minutos = [], quadros = [], jogou = {};
  const S = { idx: -1, t: 0, x: 52.5, y: 34, posse: 'CASA', dono: null, pend: null, placar: { CASA: 0, FORA: 0 }, perdeuPor: { CASA: 0, FORA: 0 }, min: null };

  // perfil do árbitro: rigor e tendência de marcar pênalti, de 0 a 1 (0,5 = neutro)
  const AR = cfg.arbitro || { rigor: .5, pen: .5 }, usaVar = cfg.var !== false && !cfg.semSurpresas;
  const mCartao = .6 + .8 * AR.rigor, mFalta = .86 + .28 * AR.rigor, mPen = .6 + .8 * AR.pen, gramado = cfg.gramado || 3;
  const OURO = {}; for (const c of cmds) if (c.tipo === 'OURO') OURO[c.ev] = c; // lances decididos pelo jogador

  function montar(lado) {
    const c = cfg[lado === 'CASA' ? 'casa' : 'fora'], formacao = c.formacao || '4-4-2';
    const porId = {}; c.time.jogadores.forEach(j => porId[j.id] = j);
    let tit = (c.titulares || []).filter(id => porId[id] && disponivel(porId[id]));
    if (tit.length < 11) { // completa automaticamente quem estiver faltando
      const extra = escalar(c.time, formacao).concat(c.time.jogadores.filter(disponivel).map(j => j.id));
      for (const id of extra) if (tit.length < 11 && !tit.includes(id)) tit.push(id);
      const fica = c.titulares && completar(c.time, c.titulares, formacao); tit = fica && fica.length === 11 ? fica : distribuir(tit.map(id => porId[id]), formacao).filter(Boolean).map(j => j.id);
    }
    const T = {
      lado, formacao, ia: !!c.ia, tat: Object.assign({}, TATICA_PADRAO, c.tatica), subs: 0, maxSubs: regras.maxSubs || 5,
      mom: 0, calma: 1, campo: [], foraDeCampo: {}
    };
    FORMACOES[formacao].forEach((s, i) => { if (tit[i]) T.campo.push(noCampo(porId[tit[i]], naFuncao(s))); });
    T.banco = c.time.jogadores.filter(j => disponivel(j) && !tit.includes(j.id));
    return T;
  }
  function noCampo(j, slot) {
    jogou[j.id] = true;
    return { j, slot, cond: j.cond === undefined ? 100 : j.cond, moral: j.moral === undefined ? 70 : j.moral, amarelo: false };
  }
  const CASA = montar('CASA'), FORA = montar('FORA');
  const outro = T => T === CASA ? FORA : CASA;

  // ----- coordenadas: cada time ataca para u = 105 -----
  const paraT = T => T === CASA ? [S.x, S.y] : [105 - S.x, 68 - S.y];
  const abs = (T, u, v) => T === CASA ? [r1(u), r1(v)] : [r1(105 - u), r1(68 - v)];
  function bola(T, u, v) { const p = abs(T, clamp(u, -1.5, 106.5), clamp(v, 0, 68)); S.x = p[0]; S.y = p[1]; }

  function ev(tipo, T, p, o) {
    o = o || {};
    const t = Math.min(59.5, S.t), ini = [S.x, S.y];
    const e = {
      id: eventos.length + 1, minuto: S.min.minuto, acrescimo: S.min.acrescimo, segundo: Math.floor(t), periodo: S.min.periodo,
      tl: r1(S.idx * 60 + t), tipo, time: T ? T.lado : null, autor: p ? p.j.id : null, assistencia: o.assistencia || null, alvo: o.alvo || null,
      pos_inicio: [r1(ini[0]), r1(ini[1])], pos_fim: o.para || [r1(ini[0]), r1(ini[1])], dur: o.dur ? r1(Math.min(o.dur, Math.max(.5, 59.9 - t))) : 0,
      resultado: o.resultado || null, xg: o.xg === undefined ? null : Math.round(o.xg * 1000) / 1000, relevancia: Math.round(o.rel || 0)
    };
    if (o.extra) Object.assign(e, o.extra);
    eventos.push(e);
    S.t += (o.dur || 0) + (o.pausa === undefined ? rng.entre(2, 4) : o.pausa);
    return e;
  }
  function quadro() {
    const f = T => T.campo.map(p => ({ id: p.j.id, slot: p.slot }));
    quadros.push({ tl: S.idx < 0 ? 0 : r1(S.idx * 60 + Math.min(59.5, S.t)), CASA: f(CASA), FORA: f(FORA) });
  }

  // ----- forças do time no minuto -----
  function forcas(T) {
    const s = { ATA: [0, 0], MEI: [0, 0], DEF: [0, 0], GOL: [0, 0] };
    for (const p of T.campo) { const k = setorDe(p.slot[0]); s[k][0] += SETOR[k](p.j.attr) * fator(p); s[k][1]++; }
    const m = k => s[k][1] ? s[k][0] / s[k][1] : 0, menos = 1 - 0.055 * (11 - T.campo.length);
    const meio = m('MEI') || 45, ata = m('ATA') || meio * 0.82, def = m('DEF') || meio * 0.8;
    const casa = T === CASA && !regras.neutro ? PAR.casa * (1 + (cfg.publico === undefined ? .6 : cfg.publico) * 0.01 - (cfg.apoioFora || 0) * .004) : 1;
    T.f = {
      ata: ata * (1 + 0.035 * (s.ATA[1] - 2)) * menos * casa, meio: meio * (1 + 0.035 * (s.MEI[1] - 4)) * menos * casa,
      def: def * (1 + 0.04 * (s.DEF[1] - 4)) * menos * casa, gol: s.GOL[1] ? m('GOL') : 25
    };
  }

  // ----- escolhas de jogadores -----
  const linhaDe = T => T.campo.filter(p => p.slot[0] !== 'GOL');
  const goleiro = T => T.campo.find(p => p.slot[0] === 'GOL') || T.campo[0];
  const papel = (p, uso) => uso && p.slot[3] && api.pesoFuncao ? api.pesoFuncao(p.slot[3], uso) : 1;
  function sorteia(T, pesos, fn, exceto) {
    const v = linhaDe(T).filter(p => p !== exceto);
    const uso = pesos === PCHUTE ? 'ch' : pesos === PCAB ? 'cab' : pesos === PDEF ? 'def' : pesos === PPASSE ? 'pas' : '';
    return rng.peso(v, p => (pesos[p.slot[0]] || 0.01) * (fn ? fn(p) : 1) * papel(p, uso));
  }
  const PCHUTE = { ATA: 6, MEI: 2.6, LAT: .7, ZAG: .25 }, PCAB = { ATA: 5, ZAG: 3, MEI: 1.6, LAT: .5 };
  const PPASSE = { MEI: 5, LAT: 3, ZAG: 2.2, ATA: 2 }, PDEF = { ZAG: 4, LAT: 3, MEI: 3, ATA: .6 };
  function cobrador(T, qual, fn) {
    return T.campo.find(p => p.j.id === T.tat[qual]) || linhaDe(T).reduce((a, b) => fn(b.j.attr) > fn(a.j.attr) ? b : a);
  }
  function maisPerto(T, semGoleiro) {
    const b = paraT(T); let m = null;
    for (const p of semGoleiro ? linhaDe(T) : T.campo) {
      const q = posTatica(p.slot, b[0], b[1], false), d = (q[0] - b[0]) * (q[0] - b[0]) + (q[1] - b[1]) * (q[1] - b[1]);
      if (!m || d < m.d) m = { p, d };
    }
    return m.p;
  }
  function donoAtual(T) {
    let p = S.posse === T.lado ? T.campo.find(x => x.j.id === S.dono) : null;
    if (!p) { p = maisPerto(T, paraT(T)[0] > 14); S.posse = T.lado; S.dono = p.j.id; }
    return p;
  }

  // ----- ações com bola -----
  function tomarBola(T) {
    if (S.posse === T.lado) return donoAtual(T);
    const ant = outro(T).campo.find(x => x.j.id === S.dono), p = maisPerto(T, true);
    S.posse = T.lado; S.dono = p.j.id;
    ev('DESARME', T, p, { alvo: ant ? ant.j.id : null, dur: 1.5, pausa: 2, rel: 4 });
    return p;
  }
  function passe(T, para, tipo, u, v) {
    const de = donoAtual(T), b = paraT(T);
    if (u === undefined) {
      const q = posTatica(para.slot, b[0] + 4, b[1], true);
      u = clamp(q[0] + rng.entre(-4, 6), 6, 97); v = clamp(q[1] + rng.entre(-5, 5), 2, 66);
    }
    // quem está com a bola conduz um pouco antes de passar
    if (tipo !== 'CRUZAMENTO' && b[0] < 88) bola(T, Math.max(1, b[0] + rng.entre(0, 3.5)), clamp(b[1] + rng.entre(-2, 2), 1, 67));
    const b2 = paraT(T), dist = Math.sqrt((u - b2[0]) * (u - b2[0]) + (v - b2[1]) * (v - b2[1]));
    const e = ev(tipo || 'PASSE', T, de, { alvo: para.j.id, para: abs(T, u, v), dur: 6 + dist * 0.13, resultado: 'CERTO', rel: tipo === 'CRUZAMENTO' ? 8 : 1 });
    bola(T, u, v); S.dono = para.j.id;
    return e;
  }
  function falta(T, p, infrator, perigosa, penalti) {
    const D = outro(T);
    ev('FALTA', D, infrator, { alvo: p.j.id, dur: 1, pausa: 4, rel: perigosa ? 25 : 6, resultado: penalti ? 'PENALTI' : perigosa ? 'PERIGOSA' : 'COMUM' });
    const nerv = 0.55 + infrator.j.attr.agr / 150 + (infrator.j.pers === 'Briguento' ? 0.35 : 0);
    const ctx = mCartao * (regras.classico ? 1.25 : 1) * D.calma * (penalti ? 1.6 : 1) * (T === CASA && !regras.neutro ? 1.05 : 1);
    const r = rng();
    if (r < PAR.vermelhoDireto * nerv * ctx) cartao(D, infrator, true);
    else if (r < PAR.vermelhoDireto + PAR.amarelo * nerv * ctx * (infrator.amarelo ? PAR.segundoAmarelo : 1)) cartao(D, infrator, false);
    if (cfg.quente && !S.briga && rngBriga.chance(cfg.quente * (perigosa ? .022 : .011) * (infrator.j.pers === 'Briguento' || p.j.pers === 'Briguento' ? 2 : 1))) confusao(T, p, D, infrator);
  }
  function confusao(T, p, D, infrator) { // empurra-empurra: no máximo um por jogo, com cartão para os dois lados
    S.briga = true; const perto = X => linhaDe(X).filter(x => x !== p && x !== infrator).sort((a, b) => b.j.attr.agr - a.j.attr.agr).slice(0, 4).map(x => x.j.id);
    ev('CONFUSAO', D, infrator, { alvo: p.j.id, dur: 10, pausa: 3, rel: 58, extra: { quem: [...perto(T), ...perto(D)] } });
    if (D.campo.includes(infrator)) cartao(D, infrator, rngBriga.chance(.22)); if (T.campo.includes(p) && !p.amarelo) cartao(T, p, false);
  }
  function cartao(T, p, direto) {
    if (!direto && !p.amarelo) {
      p.amarelo = true; ev('CARTAO', T, p, { resultado: 'AMARELO', rel: 14, pausa: 3 }); T.mom = clamp(T.mom - .05, -1, 1); return;
    }
    const dif = Math.abs(S.placar.CASA - S.placar.FORA), igual = CASA.campo.length === FORA.campo.length;
    ev('CARTAO', T, p, { resultado: 'VERMELHO', rel: 65 + (igual && dif <= 1 ? 10 : 0), pausa: 3, extra: { segundoAmarelo: !direto } });
    T.mom = clamp(T.mom - .25, -1, 1);
    sair(T, p);
    ajustarAposExpulsao(T, p);
  }
  function sair(T, p) { T.campo.splice(T.campo.indexOf(p), 1); T.foraDeCampo[p.j.id] = p; }
  function ajustarAposExpulsao(T, p) { // o time se reorganiza sozinho
    const pos = p.slot[0], saldo = S.placar[T.lado] - S.placar[outro(T).lado];
    if (pos === 'GOL') {
      const gr = T.banco.find(j => j.pos === 'GOL');
      if (gr && T.subs < T.maxSubs) {
        const nota = x => (x.slot[0] === 'ATA' ? 200 : 0) - x.cond;
        trocar(T, T.campo.reduce((a, b) => nota(b) > nota(a) ? b : a), gr, 'expulsão');
        T.campo.find(x => x.j === gr).slot = p.slot;
      } else T.campo.reduce((a, b) => b.j.attr.ref > a.j.attr.ref ? b : a).slot = p.slot;
    } else if (pos === 'ZAG' || pos === 'LAT') {
      const c = T.campo.filter(x => x.slot[0] === 'MEI' || x.slot[0] === 'ATA');
      if (c.length) c.reduce((a, b) => b.j.attr.des > a.j.attr.des ? b : a).slot = p.slot;
    }
    if (saldo >= 0) T.tat.mentalidade = -1;
    quadro();
    ev('TATICA', T, null, { rel: 3, pausa: 1, extra: { texto: 'se reorganiza com ' + T.campo.length + ' jogadores', mudou: { mentalidade: T.tat.mentalidade } } });
  }
  function trocar(T, sai, entraJ, motivo) {
    T.campo[T.campo.indexOf(sai)] = noCampo(entraJ, sai.slot); T.foraDeCampo[sai.j.id] = sai;
    T.banco.splice(T.banco.indexOf(entraJ), 1); T.subs++;
    ev('SUBSTITUICAO', T, sai, { alvo: entraJ.id, rel: 8, pausa: 1.5, extra: { motivo } });
    quadro();
  }

  function finalizar(T, p, o) {
    const D = outro(T), g = goleiro(D), b = paraT(T);
    const dx = Math.max(1, 105 - b[0]), dy = b[1] - 34, d = Math.sqrt(dx * dx + dy * dy);
    let xg = 0.385 / (1 + (d / 9) * (d / 9)) * (0.35 + 0.65 * dx / d) * (o.cabeca ? 0.8 : 1);
    xg *= rng.entre(0.72, 1.22) * (1 + 0.05 * D.tat.linha) * (o.falta ? 1.15 : 1); // pressão do defensor
    xg = clamp(xg, 0.015, 0.85);
    const at = (o.cabeca ? p.j.attr.cab : p.j.attr.fin) * fator(p) * (p.j.pers === 'Decisivo' ? 1.03 : 1) * (1 + .02 * est(p.j, o.falta ? 'falta' : o.cabeca ? 'cab' : 'ch'));
    const pGol = clamp(xg * at / (D.f.gol * (1 + .02 * est(g.j, 'gol'))) * PAR.gol, 0.01, 0.95), r = rng();
    let res, fim, v = 34 + rng.entre(-3.2, 3.2);
    if (r < pGol) res = 'GOL';
    else { const q = rng(); res = q < 0.34 ? 'DEFENDIDO' : q < 0.375 ? 'TRAVE' : q < 0.64 ? 'BLOQUEADO' : 'FORA'; }
    if (res === 'FORA') { v = 34 + (rng() < .5 ? -1 : 1) * rng.entre(4.2, 10); fim = [106, v]; }
    else if (res === 'TRAVE') { v = 34 + (rng() < .5 ? -3.66 : 3.66); fim = [105, v]; }
    else if (res === 'BLOQUEADO') fim = [b[0] + (105 - b[0]) * .3, b[1] + (34 - b[1]) * .3];
    else if (res === 'DEFENDIDO') fim = [103.6, v]; else fim = [106.3, v];
    let altOuro = null; const ou = OURO[eventos.length + 1];
    if (ou && ou.lado === T.lado && ou.zona !== undefined) { // lance de ouro: o canto escolhido pesa, mas não garante o gol
      const q = criarRng(hash(cfg.seed, 'ouro', eventos.length + 1, ou.zona, ou.forca)), z = ou.zona % 3, alta = ou.zona < 3, forte = ou.forca > 75, gk = q.int(3);
      const pFora = clamp(.12 + (alta ? .10 : 0) + (forte ? .07 : 0) - at / 900, .03, .35);
      const pg = clamp(pGol * (z === gk ? .6 : 1.75) * (alta ? 1.18 : 1) * (forte ? 1.12 : 1) * (z === 1 ? .85 : 1), .03, .9);
      v = 34 + [-2.8, 0, 2.8][z]; altOuro = alta ? 1.9 : .3;
      if (q() < pFora) { res = 'FORA'; fim = [106, 34 + [-5.2, 0, 5.2][z]]; if (z === 1 || alta) altOuro = 3.3; }
      else if (q() < pg) { res = 'GOL'; fim = [106.3, v]; } else { res = 'DEFENDIDO'; fim = [103.6, v]; }
    }
    const alt = altOuro !== null ? altOuro : res === 'FORA' ? rng.entre(.3, 4) : res === 'TRAVE' ? rng.entre(.5, 2.4) : rng.entre(.1, 2.1);
    const rel = res === 'TRAVE' || (res === 'FORA' && xg >= .2) ? 30 + xg * 40 : 10 + xg * 40;
    ev('FINALIZACAO', T, p, { para: abs(T, fim[0], fim[1]), dur: 3 + d * 0.09, pausa: 0, resultado: res, xg, rel, assistencia: o.assist, extra: { cabeca: !!o.cabeca, alt: r1(alt), falta: !!o.falta, ouro: altOuro !== null } });
    T.mom = clamp(T.mom + .04, -1, 1);
    resolver(T, p, g, res, fim, xg, o.assist);
  }
  function resolver(T, p, g, res, fim, xg, assist, penalti) {
    const D = outro(T);
    bola(T, fim[0], fim[1]);
    if (res === 'GOL' && usaVar && !penalti && S.t < 46 && rng.chance(PAR.varGol)) {
      const chute = eventos[eventos.length - 1], motivo = rng() < .7 ? 'impedimento' : 'falta no começo da jogada';
      ev('VAR', T, p, { resultado: 'REVISAO', rel: 20, dur: 8, pausa: 1, extra: { lance: 'GOL' } });
      if (rng() < .5) {
        chute.resultado = 'ANULADO'; chute.relevancia = 10;
        ev('VAR', T, p, { resultado: 'ANULADO', rel: 75, pausa: 4, extra: { lance: 'GOL', motivo } });
        S.posse = D.lado; S.dono = g.j.id; S.pend = { tipo: 'TIRO_META', T: D }; T.mom = clamp(T.mom - .1, -1, 1); return;
      }
      ev('VAR', T, p, { resultado: 'CONFIRMADO', rel: 20, pausa: 1, extra: { lance: 'GOL' } });
    }
    if (res === 'GOL') {
      S.placar[T.lado]++;
      const dif = S.placar[T.lado] - S.placar[D.lado];
      S.perdeuPor[D.lado] = Math.max(S.perdeuPor[D.lado], dif);
      const virou = dif === 1 && S.perdeuPor[T.lado] > 0;
      const rel = 80 + (virou ? 10 : 0) + (S.min.acrescimo > 0 ? 15 : 0) + (regras.decisivo ? 10 : 0);
      ev('GOL', T, p, { assistencia: assist, xg, rel, pausa: 9, resultado: 'GOL', extra: { virou, empatou: dif === 0, penalti: !!penalti, placar: [S.placar.CASA, S.placar.FORA] } });
      T.mom = clamp(T.mom + .35, -1, 1); D.mom = clamp(D.mom - .3, -1, 1);
      T.campo.forEach(x => x.moral = clamp(x.moral + 2, 0, 100));
      D.campo.forEach(x => x.moral = clamp(x.moral - (x.j.pers === 'Frio' ? 1 : x.j.pers === 'Nervoso' ? 5 : 3), 0, 100));
      S.pend = { tipo: 'SAIDA', T: D }; S.posse = D.lado; S.dono = null;
    } else if (res === 'DEFENDIDO') {
      const dificil = penalti || xg >= 0.10;
      ev('DEFESA', D, g, { alvo: p.j.id, xg, rel: dificil ? 40 + xg * 60 : 12 + xg * 60, resultado: dificil ? 'DIFICIL' : 'SIMPLES', dur: 1, pausa: 3, extra: { penalti: !!penalti } });
      if (rng.chance(0.42)) S.pend = { tipo: 'ESCANTEIO', T };
      S.posse = D.lado; S.dono = g.j.id;
    } else if (res === 'BLOQUEADO') {
      if (rng.chance(0.46)) S.pend = { tipo: 'ESCANTEIO', T };
      S.posse = D.lado; S.dono = maisPerto(D, true).j.id;
    } else { S.posse = D.lado; S.dono = g.j.id; S.pend = { tipo: 'TIRO_META', T: D }; }
  }
  function localChute(cabeca) { // posição de onde sai o chute
    if (cabeca) return [105 - rng.entre(5, 13), 34 + rng.entre(-7, 7)];
    const d = rng() < .56 ? rng.entre(7, 17) : rng.entre(17, 29);
    return [105 - d, 34 + rng.entre(-1, 1) * (8 + d * .35)];
  }
  function bolaNaArea(T, cobr, pChute) { // cruzamento na área com disputa
    const D = outro(T), alvo = sorteia(T, PCAB, p => p.j.attr.cab * p.j.attr.cab, cobr), q = localChute(true);
    S.posse = T.lado; S.dono = cobr.j.id;
    passe(T, alvo, 'CRUZAMENTO', q[0], q[1]);
    if (rng.chance(pChute * T.f.ata / D.f.def)) return finalizar(T, alvo, { cabeca: rng.chance(.75), assist: cobr.j.id });
    if (rng.chance(.2)) {
      const g = goleiro(D); S.posse = D.lado; S.dono = g.j.id;
      ev('CORTE', D, g, { resultado: 'GOLEIRO', rel: 5, dur: 1 }); return;
    }
    const z = sorteia(D, { ZAG: 5, LAT: 2, MEI: 1 }, p => p.j.attr.cab), b = paraT(T), canto = rng.chance(.2);
    const para = canto ? [105, b[1] + (b[1] > 34 ? 8 : -8)] : [b[0] - rng.entre(12, 24), clamp(b[1] + rng.entre(-16, 16), 4, 64)];
    ev('CORTE', D, z, { para: abs(T, para[0], para[1]), dur: 4, rel: 5, resultado: 'ZAGA' });
    bola(T, para[0], para[1]);
    if (canto) S.pend = { tipo: 'ESCANTEIO', T }; else { S.posse = D.lado; S.dono = null; donoAtual(D); }
  }

  function bolaParada() {
    const P = S.pend, T = P.T; S.pend = null;
    if (P.tipo === 'SAIDA') {
      S.x = 52.5; S.y = 34; S.posse = T.lado; S.dono = sorteia(T, { ATA: 8, MEI: 1 }).j.id;
      ev('SAIDA', T, donoAtual(T), { dur: 1, pausa: 3 });
    } else if (P.tipo === 'TIRO_META') {
      const g = goleiro(T); bola(T, 6, 34); S.posse = T.lado; S.dono = g.j.id;
      ev('TIRO_META', T, g, { dur: 1, pausa: 2, rel: 1 });
    } else if (P.tipo === 'ESCANTEIO') {
      const c = cobrador(T, 'escanteio', a => a.cru); bola(T, 104.7, rng() < .5 ? .3 : 67.7);
      S.posse = T.lado; S.dono = c.j.id;
      ev('ESCANTEIO', T, c, { dur: 2, pausa: 5, rel: 10 });
      bolaNaArea(T, c, .36 + (c.j.attr.cru - 70) * .002);
    } else if (P.tipo === 'FALTA') {
      const c = cobrador(T, 'falta', a => a.fin + a.cru + a.vis); S.posse = T.lado; S.dono = c.j.id;
      ev('COBRANCA_FALTA', T, c, { dur: 2, pausa: 4, rel: 10 });
      if (rng.chance(.42)) finalizar(T, c, { falta: true }); else bolaNaArea(T, c, .34);
    } else if (P.tipo === 'PENALTI') {
      const D = outro(T), c = cobrador(T, 'penalti', a => a.fin + a.fri), g = goleiro(D);
      bola(T, 94, 34); S.posse = T.lado; S.dono = c.j.id; S.t += 6;
      const decisivo = Math.abs(S.placar.CASA - S.placar.FORA) <= 1 && S.min.minuto >= 80;
      const ou = OURO[eventos.length + 1] || {}; let esc = escolhaCobradorIA(rng, c.j), def = escolhaGoleiroIA(rng, c.j);
      if (ou.zona !== undefined) esc = { zona: ou.zona, forca: ou.forca || 65, timing: null }; if (ou.def !== undefined) def = { lado: ou.def, esperar: false };
      const r = cobrarPenalti(rng, c, g, esc, def, decisivo ? .8 : .3);
      const lat = [-2.7, 0, 2.7][r.zona % 3], s = lat < 0 ? -1 : 1;
      const v = 34 + (r.resultado === 'FORA' ? s * 4.8 : r.resultado === 'TRAVE' ? s * 3.66 : lat);
      const fim = [r.resultado === 'GOL' ? 106.3 : r.resultado === 'DEFENDIDO' ? 104 : 105.2, v];
      ev('PENALTI', T, c, { alvo: g.j.id, para: abs(T, fim[0], fim[1]), dur: 4, pausa: 0, resultado: r.resultado, xg: .76, rel: 70 + (decisivo ? 15 : 0), extra: { nervo: c.j.nervo || 0, zona: r.zona, ladoGoleiro: r.lado, alt: r.zona < 3 ? 1.9 : .3 } });
      resolver(T, c, g, r.resultado, fim, .76, null, true);
    }
  }

  function trocaPasses(T, ate) {
    while (S.t < ate) {
      const de = donoAtual(T), b = paraT(T);
      passe(T, sorteia(T, b[0] < 30 ? { ZAG: 4, LAT: 4, MEI: 3, ATA: .4 } : b[0] > 66 ? { MEI: 5, LAT: 2, ATA: 2, ZAG: 1 } : PPASSE, p => p.j.attr.pas, de));
    }
  }

  function acaoOfensiva(T) {
    const D = outro(T), chuva = { chuva: 1, neve: 1, vento: .7 }[cfg.clima] || 0;
    tomarBola(T);
    const arm = sorteia(T, { MEI: 6, LAT: 1.5, ATA: 1 }, p => p.j.attr.vis * p.j.attr.pas * papel(p, 'pas'), donoAtual(T));
    passe(T, arm, 'PASSE', rng.entre(paraT(T)[0] < 45 ? 50 : 58, 72), 34 + rng.entre(-20, 20));
    const perda = PAR.perda * (1 + .12 * chuva + .03 * (3 - gramado) + .06 * T.tat.ritmo) * 2 * D.f.def / (T.f.ata + D.f.def) * (1 - .035 * est(arm.j, 'pas'));
    let r = rng();
    if (r < perda) {
      if (rng.chance(.4)) ev('DRIBLE', T, arm, { resultado: 'PERDEU', dur: 3, pausa: 0, rel: 3 });
      tomarBola(D); return trocaPasses(D, 48);
    } r -= perda;
    const fAt = PAR.faltaAtaque * mFalta;
    if (r < fAt) {
      const inf = sorteia(D, PDEF, p => p.j.attr.agr), b = paraT(T);
      bola(T, clamp(b[0] + rng.entre(4, 16), 60, 87), b[1]);
      S.pend = { tipo: 'FALTA', T }; return falta(T, arm, inf, true);
    } r -= fAt;
    const pPen = PAR.penalti * mPen * (regras.classico ? 1.1 : 1);
    if (r < pPen) {
      const at = sorteia(T, PCHUTE, null, arm), inf = sorteia(D, PDEF, p => p.j.attr.agr);
      passe(T, at, 'PASSE', rng.entre(91, 99), 34 + rng.entre(-13, 13));
      S.pend = { tipo: 'PENALTI', T }; falta(T, at, inf, true, true);
      if (usaVar && S.t < 46 && rng.chance(PAR.varPenalti)) {
        ev('VAR', T, at, { resultado: 'REVISAO', rel: 20, dur: 8, pausa: 1, extra: { lance: 'PENALTI' } });
        const anula = rng() < .35;
        ev('VAR', T, at, { resultado: anula ? 'ANULADO' : 'CONFIRMADO', rel: anula ? 60 : 20, pausa: 2, extra: { lance: 'PENALTI', motivo: 'não houve falta' } });
        if (anula) { S.pend = null; S.posse = D.lado; S.dono = null; donoAtual(D); }
      }
      return;
    } r -= pPen;
    const imp = PAR.impedimento * (1 + .5 * D.tat.linha);
    if (r < imp) {
      const at = sorteia(T, { ATA: 6, MEI: 1 }, null, arm);
      passe(T, at, 'PASSE', rng.entre(82, 92), 34 + rng.entre(-15, 15)).resultado = 'IMPEDIDO';
      ev('IMPEDIMENTO', T, at, { rel: 6, pausa: 3 });
      S.posse = D.lado; S.dono = null; donoAtual(D); return trocaPasses(D, 45);
    } r -= imp;
    if (r < PAR.cruzamento) {
      const al = sorteia(T, { LAT: 4, MEI: 2.5, ATA: 2 }, p => p.j.attr.cru * (Math.abs(p.slot[2] - 34) > 14 ? 3 : .5) * papel(p, 'cru'), arm);
      passe(T, al, 'PASSE', rng.entre(84, 97), al.slot[2] > 34 ? rng.entre(56, 65) : rng.entre(3, 12));
      return bolaNaArea(T, al, .40 + (al.j.attr.cru - 70) * .003 + .012 * est(al.j, 'cru'));
    }
    // jogada por dentro e finalização
    const fin = sorteia(T, PCHUTE, p => p.j.attr.fin * p.j.attr.fin), q = localChute(false);
    let assist = null;
    if (fin !== arm) {
      passe(T, fin, 'PASSE', clamp(q[0] - rng.entre(0, 5), 60, 99), clamp(q[1] + rng.entre(-3, 3), 5, 63));
      if (rng.chance(.82)) assist = arm.j.id;
    }
    const st = api.finta ? api.finta(fin.j) : 3; if (rng.chance(.18 + fin.j.attr.dri / 500 + (st - 3) * .035 + .03 * est(fin.j, 'dri') - .06 * chuva))
      ev('DRIBLE', T, fin, { alvo: sorteia(D, PDEF).j.id, para: abs(T, q[0], q[1]), dur: 3.5, pausa: .5, resultado: 'CERTO', rel: 5 + st * 1.6, extra: api.tipoFinta ? { finta: api.tipoFinta(fin.j, S.eventos ? S.eventos.length : 0) } : undefined });
    bola(T, q[0], q[1]);
    finalizar(T, fin, { assist });
  }

  function minutoNormal() {
    const ctrl = T => cubo(T.f.meio * (1 + .03 * T.tat.pressao + .015 * T.tat.linha) * (1 + .05 * T.mom));
    const c = ctrl(CASA), f = ctrl(FORA), T = rng.chance(c / (c + f)) ? CASA : FORA, D = outro(T);
    const pos = { CASA: 0, FORA: 0 };
    pos[T.lado] = Math.round(rng.entre(30, 46)); pos[D.lado] = 60 - pos[T.lado]; S.min.posse = pos;
    const a2 = T.f.ata * T.f.ata, d2 = D.f.def * D.f.def;
    const tat = (1 + .10 * T.tat.mentalidade) * (1 + .11 * D.tat.mentalidade) * (1 + .05 * T.tat.ritmo) * (1 + .03 * D.tat.linha);
    if (S.t < 22 && rng.chance(PAR.acao * (a2 / (a2 + d2)) * tat * (1 + .15 * T.mom))) return acaoOfensiva(T);
    if (S.t < 40) {
      tomarBola(T); trocaPasses(T, rng.entre(18, 30));
      if (rng.chance(PAR.faltaMeio * mFalta * (1 + .15 * D.tat.pressao) * (regras.classico ? 1.12 : 1)))
        falta(T, donoAtual(T), sorteia(D, PDEF, x => x.j.attr.agr), false);
      else if (rng.chance(.3)) tomarBola(D);
      trocaPasses(S.posse === 'CASA' ? CASA : FORA, 46);
    }
  }

  // ----- comandos do jogador, IA e auxiliar -----
  function aplicar(c) {
    const T = c.lado === 'CASA' ? CASA : FORA;
    if (c.tipo === 'SUB') {
      const sai = T.campo.find(p => p.j.id === c.sai), entra = T.banco.find(j => j.id === c.entra);
      if (sai && entra && T.subs < T.maxSubs) trocar(T, sai, entra, 'técnico');
    } else if (c.tipo === 'TATICA') {
      const d = Object.assign({}, c.dados), mudou = {};
      if (d.formacao && FORMACOES[d.formacao] && d.formacao !== T.formacao) {
        T.formacao = d.formacao; mudou.formacao = d.formacao;
        const v = distribuir(T.campo.map(p => p.j), d.formacao);
        FORMACOES[d.formacao].forEach((s, i) => { if (v[i]) T.campo.find(p => p.j === v[i]).slot = naFuncao(s); });
        quadro();
      }
      for (const k in TATICA_PADRAO) if (k in d && T.tat[k] !== d[k]) { T.tat[k] = d[k]; mudou[k] = d[k]; }
      if (Object.keys(mudou).length) ev('TATICA', T, null, { rel: 3, pausa: .5, extra: { mudou, texto: 'muda a tática' } });
    } else if (c.tipo === 'POSICAO') { // troca dois jogadores de lugar sem mudar a formação
      const a = T.campo.find(p => p.j.id === c.a), b = T.campo.find(p => p.j.id === c.b);
      if (a && b && a !== b) { const s = a.slot; a.slot = b.slot; b.slot = s; quadro(); ev('TATICA', T, null, { rel: 2, pausa: .3, extra: { texto: 'troca dois jogadores de posição' } }); }
    } else if (c.tipo === 'CONVERSA') {
      const s = S.placar[T.lado] - S.placar[outro(T).lado];
      for (const p of T.campo) {
        let m = 0; const x = p.j.pers;
        if (c.opcao === 'elogiar') m = s >= 0 ? (p.moral < 65 ? 7 : 4) : (x === 'Nervoso' ? 3 : -2);
        if (c.opcao === 'cobrar') m = s < 0 ? (x === 'Nervoso' ? -5 : x === 'Líder' || x === 'Decisivo' ? 9 : 6) : s === 0 ? (x === 'Nervoso' ? -3 : 3) : (x === 'Briguento' ? -4 : -1);
        if (c.opcao === 'acalmar') m = x === 'Nervoso' ? 8 : x === 'Briguento' ? 4 : 2;
        p.moral = clamp(p.moral + m, 0, 100);
      }
      T.calma = c.opcao === 'acalmar' ? .7 : c.opcao === 'cobrar' ? 1.15 : 1;
      ev('CONVERSA', T, null, { rel: 2, pausa: .5, resultado: c.opcao });
    }
  }
  function ia(T) {
    const m = S.min.minuto, s = S.placar[T.lado] - S.placar[outro(T).lado];
    if (T.ia && m >= 60) {
      const quer = s < 0 ? 1 : (s > 0 && m >= 76) || T.campo.length < 11 ? -1 : 0;
      if (quer !== T.tat.mentalidade) aplicar({ lado: T.lado, tipo: 'TATICA', dados: { mentalidade: quer } });
    }
    if ((T.ia || T.tat.auxiliar) && m >= 56 && T.subs < T.maxSubs && rng.chance(.13)) {
      const v = linhaDe(T).filter(p => p.cond < 80 && T.banco.some(j => j.pos === p.j.pos)).sort((a, b) => a.cond - b.cond)[0];
      if (v) trocar(T, v, T.banco.filter(j => j.pos === v.j.pos).sort((a, b) => geral(b) - geral(a))[0], 'cansaço');
    }
  }
  function desgaste(T) {
    const k = (1 + .22 * T.tat.pressao) * (1 + .12 * T.tat.ritmo) * ({ chuva: 1.08, neve: 1.1, calor: 1.15 }[cfg.clima] || 1);
    for (const p of T.campo) p.cond = Math.max(20, p.cond - (p.slot[0] === 'GOL' ? .07 : .46 - p.j.attr.res * .0026) * k * (1 - .1 * est(p.j, 'res')));
    T.mom *= .93;
  }
  function lesoes() {
    if (!rng.chance(PAR.lesao * (1.3 - .1 * gramado) * (cfg.clima === 'chuva' || cfg.clima === 'neve' ? 1.3 : 1))) return;
    const T = rng() < .5 ? CASA : FORA, p = rng.peso(linhaDe(T), x => 130 - x.cond), r = rng();
    let jogos = r < .4 ? 0 : r < .8 ? 1 + rng.int(2) : 3 + rng.int(4);
    if (cfg.semSurpresas) jogos = Math.min(1, jogos);
    ev('LESAO', T, p, { rel: jogos >= 3 ? 25 : 16, resultado: jogos >= 3 ? 'GRAVE' : 'LEVE', pausa: 4, extra: { jogos } });
    const nota = j => compat(j, p.slot[0]) * geral(j), r2 = T.banco.slice().sort((a, b) => nota(b) - nota(a))[0];
    if (r2 && T.subs < T.maxSubs) trocar(T, p, r2, 'lesão'); else { sair(T, p); quadro(); }
  }

  // ----- linha do tempo -----
  function jogarMinuto(periodo, minuto, acrescimo, inicio) {
    S.idx++; S.t = rng.entre(1, 3);
    S.min = { periodo, minuto, acrescimo, posse: { CASA: 30, FORA: 30 } };
    minutos.push(S.min);
    if (inicio) ev('PERIODO', null, null, { resultado: 'INICIO', pausa: 0 });
    for (const c of cmds) if (c.m === S.idx) aplicar(c);
    ia(CASA); ia(FORA); forcas(CASA); forcas(FORA);
    if (S.pend) bolaParada();
    if (!S.pend) minutoNormal();
    lesoes(); desgaste(CASA); desgaste(FORA);
    S.min.mom = Math.round((CASA.mom - FORA.mom) * 100) / 100;
    S.min.cond = {}; for (const T of [CASA, FORA]) for (const p of T.campo) S.min.cond[p.j.id] = Math.round(p.cond);
  }
  function periodo(n, de, ate, quem) {
    S.pend = { tipo: 'SAIDA', T: quem };
    const antes = eventos.length;
    for (let m = de; m <= ate; m++) jogarMinuto(n, m, 0, m === de);
    const paradas = eventos.slice(antes).filter(e => ['GOL', 'CARTAO', 'LESAO', 'SUBSTITUICAO'].includes(e.tipo)).length;
    const ac = n <= 2 ? clamp(Math.round((n === 1 ? .6 : 2) + paradas * .35 + rng()), 1, 8) : clamp(Math.round(paradas * .3 + rng()), 0, 3);
    const perigo = () => S.pend && S.pend.tipo !== 'SAIDA' && S.pend.tipo !== 'TIRO_META'; // não acaba com falta/pênalti para cobrar
    for (let a = 1; a <= ac || (perigo() && a <= ac + 4); a++) jogarMinuto(n, ate, a);
    S.t = 59.5;
  }
  function vencedor() { // considera agregado e gol fora, se houver
    const a = regras.agregado || { CASA: 0, FORA: 0 }, c = S.placar.CASA + a.CASA, f = S.placar.FORA + a.FORA;
    if (c !== f) return c > f ? 'CASA' : 'FORA';
    if (regras.golFora && regras.agregado && a.CASA !== S.placar.FORA) return a.CASA > S.placar.FORA ? 'CASA' : 'FORA';
    return null;
  }
  const marca = r => ev('PERIODO', null, null, { resultado: r, pausa: 0 });

  quadro();
  periodo(1, 1, 45, CASA); marca('INTERVALO');
  periodo(2, 46, 90, FORA);
  let precisaPenaltis = false, prorrogacao = false;
  if (regras.desempate && !vencedor()) {
    if (regras.prorrogacao) {
      prorrogacao = true; CASA.maxSubs++; FORA.maxSubs++;
      marca('FIM90'); periodo(3, 91, 105, CASA); marca('INTERVALO'); periodo(4, 106, 120, FORA);
    }
    precisaPenaltis = !vencedor() && regras.penaltis !== false;
  }
  marca('FIM');
  // bônus de defesa que evitou a derrota: só se sabe no fim do jogo
  for (const e of eventos) if (e.tipo === 'DEFESA' && e.resultado === 'DIFICIL' && e.minuto >= 75) {
    const s = S.placar[e.time] - S.placar[e.time === 'CASA' ? 'FORA' : 'CASA'];
    if (s === 0 || s === 1) { e.relevancia += 10; e.evitouDerrota = true; }
  }
  const estado = {};
  for (const T of [CASA, FORA]) for (const p of T.campo.concat(Object.values(T.foraDeCampo))) estado[p.j.id] = { cond: Math.round(p.cond), moral: Math.round(p.moral) };
  return {
    cfg, comandos: cmds, eventos, minutos, quadros, duracao: (S.idx + 1) * 60, placar: { CASA: S.placar.CASA, FORA: S.placar.FORA },
    precisaPenaltis, prorrogacao, vencedor: vencedor(), estado, jogou, subs: { CASA: CASA.subs, FORA: FORA.subs },
    emCampoFim: { CASA: CASA.campo.map(p => p.j.id), FORA: FORA.campo.map(p => p.j.id) }, maxSubs: CASA.maxSubs
  };
}

// ---------- Leitura do log: placar, estatísticas e notas até um instante ----------
function resumo(partida, ate) {
  if (ate === undefined) ate = Infinity;
  const novo = () => ({ gols: 0, finalizacoes: 0, noAlvo: 0, xg: 0, escanteios: 0, faltas: 0, impedimentos: 0, amarelos: 0, vermelhos: 0, passes: 0, desarmes: 0, defesas: 0, subs: 0, posse: 50 });
  const R = { CASA: novo(), FORA: novo(), gols: [], cartoes: [], jogadores: {} };
  const J = (id, lado) => R.jogadores[id] || (R.jogadores[id] = { id, time: lado, nota: 6, gols: 0, assist: 0, chutes: 0, xg: 0, amarelo: 0, vermelho: 0, defesas: 0, desarmes: 0, passes: 0 });
  for (const L of ['CASA', 'FORA']) partida.quadros[0][L].forEach(p => J(p.id, L));
  const golDe = {}; let q = 0;
  for (const e of partida.eventos) {
    if (e.tl > ate) break;
    while (q < partida.quadros.length && partida.quadros[q].tl <= e.tl) {
      const Q = partida.quadros[q++];
      for (const L of ['CASA', 'FORA']) { const g = Q[L].find(p => p.slot[0] === 'GOL'); golDe[L] = g && g.id; }
    }
    if (!e.time) continue;
    const t = R[e.time], rival = e.time === 'CASA' ? 'FORA' : 'CASA', j = e.autor ? J(e.autor, e.time) : null;
    switch (e.tipo) {
      case 'PASSE': case 'CRUZAMENTO': t.passes++; j.passes++; j.nota += .008; break;
      case 'DESARME': t.desarmes++; j.desarmes++; j.nota += .06; break;
      case 'CORTE': j.nota += .05; break;
      case 'DRIBLE': j.nota += e.resultado === 'CERTO' ? .08 : -.04; break;
      case 'PENALTI': case 'FINALIZACAO':
        if (e.resultado === 'ANULADO') break; // gol anulado não conta como finalização
        t.finalizacoes++; t.xg += e.xg; j.chutes++; j.xg += e.xg;
        if (e.resultado === 'GOL' || e.resultado === 'DEFENDIDO') { t.noAlvo++; j.nota += .12; } else j.nota -= .05;
        if (e.tipo === 'PENALTI' && e.resultado !== 'GOL') j.nota -= .9;
        break;
      case 'GOL':
        t.gols++; j.gols++; j.nota += 1.1; R.gols.push(e);
        if (e.assistencia) { const a = J(e.assistencia, e.time); a.assist++; a.nota += .6; }
        if (golDe[rival]) J(golDe[rival], rival).nota -= .35;
        break;
      case 'DEFESA': t.defesas++; j.defesas++; j.nota += .12 + e.xg * .9; break;
      case 'ESCANTEIO': t.escanteios++; break;
      case 'FALTA': t.faltas++; j.nota -= .05; break;
      case 'IMPEDIMENTO': t.impedimentos++; break;
      case 'CARTAO':
        R.cartoes.push(e);
        if (e.resultado === 'AMARELO') { t.amarelos++; j.amarelo++; j.nota -= .25; } else { t.vermelhos++; j.vermelho++; j.nota -= 1.6; }
        break;
      case 'SUBSTITUICAO': t.subs++; J(e.alvo, e.time); break;
    }
  }
  let c = 0, f = 0; const n = Math.min(partida.minutos.length, ate === Infinity ? Infinity : Math.floor(ate / 60) + 1);
  for (let i = 0; i < n; i++) { c += partida.minutos[i].posse.CASA; f += partida.minutos[i].posse.FORA; }
  R.CASA.posse = c + f ? Math.round(100 * c / (c + f)) : 50; R.FORA.posse = 100 - R.CASA.posse;
  const dif = R.CASA.gols - R.FORA.gols, certa = partida.notas || {}; // certa = nota que a pessoa viu subir e descer durante o jogo
  for (const id in R.jogadores) {
    const j = R.jogadores[id], s = j.time === 'CASA' ? dif : -dif;
    j.nota = Math.round(clamp(j.nota + clamp(s, -2, 2) * .15, 0, 10) * 10) / 10; if (id in certa && ate === Infinity) j.nota = certa[id];
  }
  R.melhor = Object.values(R.jogadores).sort((a, b) => b.nota - a.nota || b.gols - a.gols || (a.id < b.id ? -1 : 1))[0] || null;
  R.CASA.xg = Math.round(R.CASA.xg * 100) / 100; R.FORA.xg = Math.round(R.FORA.xg * 100) / 100;
  return R;
}

// ---------- Melhores momentos (seção 4.4) ----------
const DURACOES = { curto: { limite: 38, max: 9 }, medio: { limite: 22, max: 18 }, completo: { limite: 14, max: Infinity } };
const obrigatorio = e => e.tipo === 'GOL' || (e.tipo === 'CARTAO' && e.resultado === 'VERMELHO');
function melhoresMomentos(partida, duracao) {
  const d = DURACOES[duracao] || DURACOES.medio, fixos = partida.eventos.filter(obrigatorio);
  const resto = partida.eventos.filter(e => !obrigatorio(e) && e.resultado !== 'REVISAO' && e.resultado !== 'CONFIRMADO' && e.relevancia >= d.limite && e.resultado !== 'GOL')
    .sort((a, b) => b.relevancia - a.relevancia || a.id - b.id).slice(0, Math.max(0, d.max - fixos.length));
  return fixos.concat(resto).sort((a, b) => a.id - b.id);
}

const api = { PAR, FORMACOES, zona, montarLivre, nomeFormacao, naFuncao, TATICA_PADRAO, COMPAT, criarRng, hash, clamp, geral, forcaTime, escalar, distribuir, completar, improvisa, disponivel, posTatica,
  nervosismo, chancesPenalti, cobrarPenalti, escolhaCobradorIA, escolhaGoleiroIA, simular, resumo, melhoresMomentos };
raiz.WFM = raiz.WFM || {}; raiz.WFM.Motor = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
