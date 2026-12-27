/* JOGO NO CONTROLE (regras, sem tela): partida em tempo real. Mostra aos leitores 2D e 3D o mesmo formato da coreografia
   e, no fim, devolve uma "partida" igual à do motor para a carreira registrar. Não tem dependência de tela. */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor, GK = raiz.WFM.Goleiro, LV = raiz.WFM.LanceVivo, clamp = M.clamp, G = 14.5, OUTRO = { CASA: 'FORA', FORA: 'CASA' };
const NIVEL = { facil: { vel: .93, dec: .5, bote: .7, gol: .96, erro: 1.3, mira: 1, pressa: .55, dupla: 0, corre: .3 }, normal: { vel: .985, dec: .36, bote: 1.05, gol: 1, erro: 1.1, mira: 1.3, pressa: .8, dupla: 0, corre: .5 }, dificil: { vel: 1.03, dec: .24, bote: 1.35, gol: 1.14, erro: .85, mira: 1.55, pressa: 1, dupla: .35, corre: .6 }, craque: { vel: 1.07, dec: .16, bote: 1.6, gol: 1.28, erro: .65, mira: 1.75, pressa: 1.15, dupla: .7, corre: .7 }, lenda: { vel: 1.11, dec: .1, bote: 1.85, gol: 1.4, erro: .5, mira: 1.95, pressa: 1.3, dupla: 1, corre: .8 } }; // pressa: o quanto o computador aperta sem a bola; dupla: chance de mandar dois na pressão; corre: infiltrações nas costas da defesa
const AJUDA = { assistido: { passe: 1, chute: .8 }, semi: { passe: .6, chute: 1 }, manual: { passe: .1, chute: 1.25 } }; // ajuda no passe e no chute, escolhida nas Opções (sem escolha, vale a da dificuldade)
const ENSAIOS = { // jogadas ensaiadas de escanteio, em coordenadas do time (u para o gol rival; cv = lado do escanteio): onde a bola cai, de onde saem e para onde correm os cinco da área
  curto: { nome: 'Cobrança curta' },
  primeiro: { nome: 'Primeiro pau', alvo: [99, 2.5], ini: [[93, 1], [92, -2], [94, -4], [91.5, 3], [84, 0]], vai: [[99.5, 2.5], [98, .5], [97, -3], [95, 1], [86, 0]] },
  segundo: { nome: 'Segundo pau', alvo: [97.5, -3.8], ini: [[97, 3], [96, 1], [95, 4], [94, 0], [84, -3]], vai: [[98.5, -4], [96.5, -2], [99.5, -1], [94, -5.5], [86, -2]] },
  rebote: { nome: 'Rebote na entrada da área', alvo: [86.5, -1.5], baixo: true, ini: [[99.6, 3], [98.6, -4], [94, .5], [96.4, -1.2], [83, -2]], vai: [[99.8, 2], [99, -3], [96, 1.5], [97, -2], [86.5, -1.2]] }
};
const NULO = { x: 0, y: 0, correr: false, passe: false, chute: false, lanca: false, enfia: false, drible: false }, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), difAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const ladoDe = k => k.slice(0, 4); // 'CASA', 'CASA2', 'FORA3'... cada pessoa tem a sua chave; as quatro primeiras letras dizem o time
class Arcade {
  constructor(cfg, o) {
    o = o || {}; this.cfg = cfg; this.hum = o.humanos || {}; this.niv = NIVEL[o.dificuldade] || NIVEL.normal; this.aj = AJUDA[o.ajuda] ? AJUDA[o.ajuda].passe : { facil: 1, normal: .6, dificil: .35, craque: .2, lenda: .1 }[o.dificuldade] ?? .6; /* quanto o jogo ajuda o passe da pessoa */ this.ajChute = AJUDA[o.ajuda] ? AJUDA[o.ajuda].chute : 1; this.vel = clamp(+o.velocidade || 1, .7, 1.3); /* velocidade do jogo: o relógio da partida dura o mesmo */ this.autoDef = o.autoDef === undefined || o.autoDef === null ? 1 : clamp(Math.round(+o.autoDef) || 0, 0, 2); /* 0: você marca sozinho; 1: o jogo ajuda; 2: o jogo marca por você */ this.ritmo = 45 / ((o.minutos || 3) * 60) / this.vel; this.feitos = {}; this.calmo = {}; this.cmdVisto = {}; this.rng = M.criarRng(M.hash(cfg.seed, 'arcade'));
    this.P = new Map(); this.T = {}; this.placar = { CASA: 0, FORA: 0 }; this.eventos = []; this.minutos = []; this.quadros = []; this.periodo = 1; this.min = 0; this.relogio = 0; this.jogou = {}; this.estado = {}; this.fitas = []; this.tFita = 0;
    this.bola = { x: 52.5, y: 34, z: 0, vx: 0, vy: 0, vz: 0 }; this.com = null; this.posse = 'CASA'; this.evento = { tipo: 'SAIDA', time: 'CASA' }; this.torcida = { CASA: .3, FORA: .3 }; this.tPosse = { CASA: 0, FORA: 0 }; this.ctl = {}; this.ctr = {}; this.vez = {}; this.pil = { CASA: [], FORA: [] }; for (const k of Object.keys(this.hum)) if (this.hum[k]) this.pil[ladoDe(k)].push(k); for (const L of ['CASA', 'FORA']) { this.pil[L].sort(); if (!this.pil[L].length) this.pil[L].push(L); else this.hum[L] = this.hum[L] || true; } this.todos = [...this.pil.CASA, ...this.pil.FORA]; const cada = f => Object.fromEntries([...new Set(['CASA', 'FORA', ...this.todos])].map(k => [k, f()])); this.ant = cada(() => ({})); this.carga = cada(() => 0); this.guarda = cada(() => null); this.nt = null;
    this.modo(o.modo || (o.simples ? 'simples' : 'completo')); this.var = cfg.var !== false && !cfg.semSurpresas; this.gr = LV.grama(cfg.clima); this.zona = LV.janela(o.dificuldade); this.emb = new LV.Embalo(); this.ac = null; this.ultimoLance = null; this.duvida = null; this.ultimo = {}; this.ultChute = null; this.aoEvento = o.aoEvento || (() => {}); this.aoSom = o.aoSom || (() => {});
    for (const L of ['CASA', 'FORA']) {
      const c = cfg[L.toLowerCase()], J = id => c.time.jogadores.find(j => j.id === id), f = M.FORMACOES[c.formacao] ? c.formacao : '4-3-3', tit = c.titulares ? M.completar(c.time, c.titulares, f) : M.escalar(c.time, f);
      const T = this.T[L] = { lado: L, time: c.time, formacao: f, tatica: { ...M.TATICA_PADRAO, ...(c.tatica || {}) }, campo: [], subs: 0, maxSubs: (cfg.regras || {}).maxSubs || 5 };
      M.FORMACOES[f].forEach((s, i) => { const j = J(tit[i]); if (j) T.campo.push(this.criar(j, L, M.naFuncao(s))); }); T.banco = c.time.jogadores.filter(j => M.disponivel(j) && !tit.includes(j.id));
    }
    this.travas = {}; for (const x of cfg.eus || []) this.travas[x.id] = this.novaTrava(x.L, x.id, x.s === 'banco' ? 30 : 0); if (o.trava) this.travar(o.trava.L, o.trava.id); for (const k in o.travas || {}) this.travar(ladoDe(k), o.travas[k], k); this.quadro(); this.marcaTempo('INICIO'); this.parar('SAIDA', 'CASA', 52.5, 34, true);
  }
  travar(L, id, k) { // carreira de jogador: a pessoa controla sempre o mesmo boneco
    const so = !k; k = k || L; const T = this.travas[id] = this.travas[id] || this.novaTrava(L, id, 0), eu = this; if (so) T.entra = 0; T.k = k; if (!this.trava) { this.trava = T; this.nt = T.nt; } Object.defineProperty(this.ctl, k, { configurable: true, enumerable: true, get: () => eu.P.get(id) || null, set: () => {} });
  }
  novaTrava(L, id, entra) { return { L, id, k: null, entra, pedeu: 0, nt: { v: 6, n: {}, lances: [] } }; } // k = controle de quem joga com ele; sem k, o computador joga
  soltar(k) { for (const id in this.travas) if (this.travas[id].k === k) { this.travas[id].k = null; delete this.ctl[k]; this.ctl[k] = null; } }
  get presos() { return Object.values(this.travas); }
  meu(a) { return !!a && this.hum[a.lado] && (!this.trava || !!(this.travas[a.id] && this.travas[a.id].k)); }
  chamar(m) { for (const T of this.presos) if (T.entra && m >= T.entra && !this.P.has(T.id)) { T.entra = 0; this.porEmCampo(T); } } // com amigos, quem começa no banco entra cedo
  pedirTroca(id) { // carreira de jogador: a pessoa pede para sair; entra o melhor do banco, de preferência da mesma posição
    const X = this.travas[id]; if (!X) return null; const T = this.T[X.L], a = T.campo.find(x => x.id === id); if (!a) return null; const c = T.banco.filter(j => !this.travas[j.id]).sort((x, y) => (y.pos === a.j.pos) - (x.pos === a.j.pos) || M.geral(y) - M.geral(x))[0]; if (!c) return null;
    (this.pediuSair = this.pediuSair || {})[id] = Math.round(a.cond); T.maxSubs = Math.max(T.maxSubs, T.subs + 1); if (X.k) this.soltar(X.k); this.trocar(X.L, id, c.id, 'pedido'); return c;
  }
  porEmCampo(X) {
    const T = this.T[X.L], c = T.banco.find(j => j.id === X.id), v = T.campo.filter(a => a.slot[0] !== 'GOL' && a !== this.com && !this.travas[a.id]); if (!c || !v.length) return null;
    const sai = v.filter(a => a.slot[0] === c.pos).sort((a, b) => a.cond - b.cond)[0] || v.sort((a, b) => a.cond - b.cond)[0]; T.maxSubs = Math.max(T.maxSubs, T.subs + 1); this.trocar(X.L, sai.id, c.id, 'técnico'); return sai;
  }
  adiantar(ate, entra) { // joga sozinho até a hora de a pessoa entrar em campo
    const h = this.hum, fala = this.aoEvento, som = this.aoSom; this.hum = {}; this.aoEvento = this.aoSom = () => {}; for (let i = 0; i < 60000 && this.fase !== 'fim' && !((this.periodo - 1) * 45 + this.min >= ate && this.fase === 'jogo'); i++) { if (this.fase === 'intervalo') this.segundoTempo(); this.atualizar(.05, {}); }
    const sai = entra ? this.porEmCampo(this.trava) : null;
    this.hum = h; this.aoEvento = fala; this.aoSom = som; return sai ? sai.j : null;
  }
  modo(m) { this.simples = m !== 'completo'; this.dls = m === 'dls' || m === 'pes'; this.pesM = m === 'pes'; this.seg = { CASA: {}, FORA: {} }; for (const k of this.todos || []) this.seg[k] = {}; }
  chaves(L) { return this.hum[L] ? this.pil[L] : []; }
  piloto(a) { return this.pil[a.lado].find(k => this.ctl[k] === a) || this.pil[a.lado][0]; } // quem controla este jogador
  pegar(k, a) { const o = this.pil[ladoDe(k)].find(x => x !== k && this.ctl[x] === a); if (o) this.ctl[o] = this.ctl[k] === a ? null : this.ctl[k]; this.ctl[k] = a; this.vez[ladoDe(k)] = k; }
  donoDaVez(L) { const k = this.vez[L]; return k && this.pil[L].includes(k) ? k : this.pil[L][0]; } // dls = três botões; simples = dois; completo = seis
  get foco() { return this.fase === 'gol' ? this.autorGol : null; } // a câmera acompanha quem fez o gol
  get dono() { return this.com ? this.com.id : null; }
  criar(j, L, slot) { const a = { id: j.id, lado: L, j, at: M.atributosEmCampo ? M.atributosEmCampo(j) : j.attr, slot, x: 52.5, y: 34, vx: 0, vy: 0, vel: 0, dir: L === 'CASA' ? 0 : Math.PI, passo: this.P.size, acao: null, ta: 0, lado_m: 1, cond: j.cond === undefined ? 100 : j.cond, moral: j.moral === undefined ? 70 : j.moral, sem: 0, cd: 0, queda: 0, dec: .5, corrida: 0, am: 0, marca: 0, finta: 0, cdFinta: 0 }; this.P.set(j.id, a); this.jogou[j.id] = true; return a; }
  // coordenadas do ponto de vista do time: u cresce na direção do gol adversário
  u(L, x) { return L === 'CASA' ? x : 105 - x; } v(L, y) { return L === 'CASA' ? y : 68 - y; }
  gol(L) { return { x: L === 'CASA' ? 105 : 0, y: 34 }; } // gol que o time ataca
  goleiro(L) { return this.T[L].campo.find(a => a.slot[0] === 'GOL') || null; }
  humano(a) { return !!a && !!this.hum[a.lado] && this.pil[a.lado].some(k => this.ctl[k] === a); }
  get tl() { return (this.periodo - 1) * 3300 + this.min * 60; }
  // ---------- registro ----------
  ev(tipo, time, autor, x) {
    const m = Math.floor(this.min), base = (this.periodo - 1) * 45, e = { id: this.eventos.length, minuto: base + Math.min(45, m + 1), acrescimo: m >= 45 ? m - 44 : 0, segundo: Math.floor(this.min % 1 * 60), periodo: this.periodo, tl: this.tl, tipo, time, autor: autor ? autor.id || autor : null, assistencia: null, alvo: null, pos_inicio: [this.bola.x, this.bola.y], pos_fim: [this.bola.x, this.bola.y], dur: 1, resultado: null, xg: 0, relevancia: 0, ...x };
    this.eventos.push(e); if (this.emb) this.emb.evento(e, m + base >= 75 && time && this.placar[time] < this.placar[OUTRO[time]] ? time : null); for (const id in this.travas) this.avaliar(e, this.travas[id]); this.aoEvento(e); return e;
  }
  marcaTempo(r) { this.ev('PERIODO', null, null, { resultado: r }); }
  quadro() { const q = { tl: this.tl }; for (const L of ['CASA', 'FORA']) q[L] = this.T[L].campo.map(a => ({ id: a.id, slot: a.slot })); this.quadros.push(q); }
  // ---------- bola parada ----------
  parar(tipo, time, x, y, salto) {
    this.duvida = this.defPen = null;     this.com = null; this.passe = this.chute = null; this.posse = time; Object.assign(this.bola, { x, y, z: 0, vx: 0, vy: 0, vz: 0 }); const T = this.T[time], g = this.goleiro(time); let q;
    const perto = v => v.slice().sort((a, b) => dist(a, this.bola) - dist(b, this.bola))[0], linha = T.campo.filter(a => a !== g), pref = k => T.campo.find(a => a.id === T.tatica[k]);
    if (tipo === 'TIRO_META') q = g || perto(linha); else if (tipo === 'PENALTI') q = pref('penalti') || linha.slice().sort((a, b) => b.at.pen + b.at.fin - a.at.pen - a.at.fin)[0]; else if (tipo === 'SAIDA') q = linha.slice().sort((a, b) => b.slot[1] - a.slot[1])[0];
    else if (tipo === 'ESCANTEIO') q = pref('escanteio') || linha.filter(a => a.slot[0] !== 'ZAG').sort((a, b) => b.at.cru - a.at.cru)[0] || linha[0]; else if (tipo === 'FALTA' && this.u(time, x) > 72) q = pref('falta') || linha.slice().sort((a, b) => b.at.fin + b.at.pas - a.at.fin - a.at.pas)[0]; else q = perto(linha);
    for (const a of this.P.values()) { a.salto = null; a.acao = null; a.queda = 0; a.corrida = 0; }
    this.fase = 'parada'; this.pd = { tipo, time, quem: q, t: 0, pronto: { SAIDA: .75, ESCANTEIO: 1.2, PENALTI: 1.6, FALTA: .9 }[tipo] || .5, mira: { y: 0, z: .7 } }; this.evento = { tipo: tipo === 'FALTA' ? 'COBRANCA_FALTA' : tipo, time }; if (this.hum[time]) this.pegar(this.pil[time].find(k => this.ctl[k] === q) || this.donoDaVez(time), q);
    this.prepararParada(this.pd); this.pd.alvos = new Map(); for (const a of this.P.values()) this.pd.alvos.set(a, this.lugar(a, tipo, time)); if (salto) for (const [a, p] of this.pd.alvos) { a.x = p[0]; a.y = p[1]; a.vx = a.vy = a.vel = 0; }
  }
  lugar(a, tipo, time) { // onde cada um fica na cobrança
    const L = a.lado, B = this.bola, at = L === time, i = this.T[L].campo.indexOf(a), s = a.slot, ida = (u, v) => [L === 'CASA' ? u : 105 - u, L === 'CASA' ? v : 68 - v];
    if (this.pd && a === this.pd.quem) { const g = this.gol(L), d = tipo === 'LATERAL' ? [0, B.y < 34 ? 1 : -1] : [(g.x - B.x) / Math.max(1, Math.hypot(g.x - B.x, 34 - B.y)), (34 - B.y) / Math.max(1, Math.hypot(g.x - B.x, 34 - B.y))]; const r = tipo === 'LATERAL' ? .3 : .9; return [B.x - d[0] * r, B.y - d[1] * r]; } // no lateral ele fica em cima da linha, com a bola nas mãos
    if (tipo === 'SAIDA') return s[0] === 'GOL' ? ida(4, 34) : ida(Math.min(at ? 51 : 42.5, s[1] * .72 + 2), s[2]);
    if (s[0] === 'GOL') { if (tipo === 'PENALTI' && !at) return ida(.5, 34); if (at && this.pd && this.pd.modo === 'cruza' && this.tudoOuNada(L)) return ida(95.5, 34 + (this.v(L, B.y) < 34 ? 1.6 : -1.6)); /* última bola e perdendo por um: até o goleiro vai para a área */ if (!at && this.pd && this.pd.modo === 'direta') { const g = this.gol(time); return [g.x + (time === 'CASA' ? -.9 : .9), 34 - (Math.sign(B.y - 34) || 1) * .9]; } return ida(...M.posTatica(s, this.u(L, B.x), this.v(L, B.y), at)); } // na falta perto da área, o goleiro cobre o lado que a barreira não fecha
    if (tipo === 'PENALTI') return ida(at ? Math.min(86, s[1] + 18) : Math.max(19, s[1] - 10), s[2]);
    const z = this.lugarParada(a, tipo, time, at, ida, i); if (z) return z;
    let [u, v] = M.posTatica(s, this.u(L, B.x), this.v(L, B.y), at); if (at && u > 52) u = Math.min(u, this.linha(L) - .8); let [x, y] = ida(u, v);
    const d = Math.hypot(x - B.x, y - B.y), lim = tipo === 'LATERAL' ? 3.5 : 9.15; if (!at && d < lim) { const k = lim / Math.max(.5, d); x = B.x + (x - B.x) * k; y = B.y + (y - B.y) * k; } if (tipo === 'TIRO_META' && !at && this.u(time, x) < 17.5) x = time === 'CASA' ? 17.5 : 87.5; return [clamp(x, 1, 104), clamp(y, 1, 67)];
  }
  lugarParada(a, tipo, time, at, ida, i) { // escanteio, barreira, lateral e tiro de meta: cada um no seu lugar, como na TV
    const D = this.pd, L = a.lado, B = this.bola, s = a.slot, sL = L === 'CASA' ? 1 : -1; if (!D) return null;
    if (D.muro && D.muro.includes(a)) { const k = D.muro.indexOf(a), n = D.muro.length, g = this.gol(time), sg = Math.sign(B.y - 34) || 1, tx = D.modo === 'direta' ? g.x : D.alvo.x, ty = D.modo === 'direta' ? 34 + sg * 1.4 : D.alvo.y, dd = Math.hypot(tx - B.x, ty - B.y) || 1, nx = (tx - B.x) / dd, ny = (ty - B.y) / dd, o = (k - (n - 1) / 2) * .72; return [clamp(B.x + nx * 9.15 - ny * o, 1, 104), clamp(B.y + ny * 9.15 + nx * o, 1, 67)]; } // barreira a 9,15 m, fechando o canto do lado da bola
    if (tipo === 'ESCANTEIO') { const cv = this.v(time, B.y) < 34 ? -1 : 1;
      if (at) { const E = ENSAIOS[D.ensaio]; if (a === D.curto) return D.ensaio === 'curto' ? ida(101, 34 + cv * 29) : ida(98.5, 34 + cv * 28); const k = (D.area || []).indexOf(a); if (k >= 0 && E && E.ini) return ida(E.ini[k][0], 34 + cv * E.ini[k][1]); if (k >= 0) return ida(...[[99.6, 34 + cv * 3], [98.6, 34 - cv * 4], [94, 34 + cv * .5], [96.4, 34 - cv * 1.2], [84, 34 - cv * 2.5]][k]); return s[0] === 'ZAG' || s[0] === 'LAT' ? ida(56 + i % 2 * 5, 34 + (i % 2 ? 10 : -10)) : null; } // primeiro pau, segundo pau, marca do pênalti, entre eles e o rebote na meia-lua
      const t = D.marca && D.marca.get(a); if (t) { const p = this.lugar(t, tipo, time), g = this.gol(time); return [p[0] + Math.sign(g.x - p[0]) * .9, p[1] + (34 - p[1]) * .04]; } // marcação individual: entre o atacante e o gol
      if (a === D.poste) { const g = this.gol(time); return [g.x + (time === 'CASA' ? -.6 : .6), 34 + (Math.sign(B.y - 34) || 1) * 3.2]; }
      return s[0] === 'ATA' ? ida(47, 34 + (i % 2 ? 6 : -6)) : ida(16.5, 26 + i % 3 * 8); }
    if (tipo === 'LATERAL' && at) { const k = (D.perto || []).indexOf(a), sy = B.y < 34 ? 1 : -1; if (k >= 0) { const o = [[6, 3.5], [1, 10], [-7, 4]][k]; return [clamp(B.x + sL * o[0], 2, 103), clamp(B.y + sy * o[1], 2, 66)]; } } // os mais perto se aproximam para receber
    if (tipo === 'TIRO_META' && at) { if (s[0] === 'ZAG') return ida(7.5, s[2] < 34 ? 14 : 54); if (s[0] === 'LAT') return ida(26, s[2] < 34 ? 5 : 63); } // zagueiros abrem nos cantos da área para a saída curta
    return null;
  }
  linha(L) { const v = this.T[OUTRO[L]].campo.map(a => this.u(L, a.x)).sort((a, b) => b - a); return Math.max(52.5, v[1] === undefined ? 105 : v[1], this.u(L, this.bola.x)); } // linha de impedimento
  tudoOuNada(L) { return this.periodo === 2 && this.ac !== null && this.min >= 45 + this.ac - 1.2 && this.placar[OUTRO[L]] - this.placar[L] === 1; }
  golVazio(L) { const g = this.goleiro(OUTRO[L]); return !g || this.u(g.lado, g.x) > 24; } // o goleiro rival está longe do gol que o time L ataca
  // ---------- toques na bola ----------
  solta(a, vx, vy, vz, sem) { this.ultimo[a.lado] = { a, t: this.relogio }; Object.assign(this.bola, { vx, vy, vz: vz || 0, ef: 0 }); a.protege = 0; const mao = this.fase === 'parada' && this.pd && this.pd.tipo === 'LATERAL'; this.bola.z = Math.max(this.bola.z, mao ? 1.95 : .05); this.com = null; this.toque = a.lado; a.sem = sem || .4; a.acao = mao ? 'arremessa' : 'chuta'; a.ta = 0; a.forca = clamp((Math.hypot(vx, vy) - 7) / 16, .25, 1); a.dir = Math.atan2(vy, vx); if (this.fase === 'parada') this.fase = 'jogo'; if (!mao) this.aoSom('chute'); }
  passar(a, alvo, alto, dir, mt, dd, forte) { // mt: tempo de voo da bola alta (menor = mais forte e mais baixa); dd: distância do passe no espaço; forte: rasteiro mais firme, para passar perto de um marcador
    this.mosca = false; mt = mt || 1; const eu = this.humano(a), B = this.bola, e = this.humano(a) ? (this.simples ? .22 : .7) * (1.25 - .65 * this.aj) : this.hum[a.lado] ? 1 : this.niv.erro, gk = this.fase === 'parada' && this.pd.tipo; let tx, ty, d; if (alvo) { d = dist(a, alvo); const T = alto ? (.85 + d * .026) * mt : d / (this.hum[a.lado] ? 17 : 16); tx = alvo.x + alvo.vx * T * .75; ty = alvo.y + alvo.vy * T * .75; } else { const q = dd || (alto ? 34 : 16); tx = a.x + Math.cos(dir) * q; ty = a.y + Math.sin(dir) * q; }
    tx = clamp(tx, 1.5, 103.5); ty = clamp(ty, 1.5, 66.5); d = Math.max(2, Math.hypot(tx - B.x, ty - B.y)); const er = this.rng.entre(-1, 1) * (1.15 - a.at[alto ? 'cru' : 'pas'] * .0095) * .13 * e * (1 + (a.j.nervo || 0) * .6) / this.imp(a, 'passe'), an = Math.atan2(ty - B.y, tx - B.x) + er;
    const imp = alvo && !['LATERAL', 'TIRO_META', 'ESCANTEIO'].includes(gk) && this.impedido(a, alvo); this.passe = { de: a, para: alvo, imp, x: B.x, y: B.y, alto }; this.evento = { tipo: alto ? 'CRUZAMENTO' : 'PASSE', time: a.lado, autor: a.id };
    if (gk === 'LATERAL') { const T = alto ? (.85 + d * .026) * mt : .3 + d * .035, v = d / T; this.solta(a, Math.cos(an) * v, Math.sin(an) * v, G * T / 2 - (this.bola.z < 1.95 ? 1.7 : this.bola.z - .25) / T); } // com as mãos: sai do alto da cabeça e cai no pé do colega
    else if (alto) { const T = (.85 + d * .026) * mt, v = d / T; this.solta(a, Math.cos(an) * v, Math.sin(an) * v, G * T / 2); this.bola.ef = -1; } else { const v = Math.min(31, d * this.gr.atr + (this.hum[a.lado] ? 10.5 : d > 20 ? 10 : 8.6) + (forte ? 3.5 : 0)); this.solta(a, Math.cos(an) * v, Math.sin(an) * v, 0); }
    if (alvo && this.hum[a.lado]) this.seguir(a, alvo); if (eu) this.feito(alto ? (this.u(a.lado, a.x) > 70 && Math.abs(a.y - 34) > 12 ? 'cruza' : 'lanca') : 'passe');
  }
  impedido(a, b) { // o bandeira marca o claro; no lance apertado a jogada segue e, se sair gol, o VAR decide
    const L = a.lado, u = this.u(L, b.x), m = u - this.linha(L); if (u <= 52.5) return false; if (!this.var) return m > .35; if (m > .9) return true; if (m > -.55 && !(this.duvida && this.duvida.m > .1)) this.duvida = { time: L, m, quem: b.id, u, t: this.relogio }; return false;
  }
  enfiar(a, alvo, dir) { // passe em profundidade: a bola vai no espaço, à frente de quem corre
    const L = a.lado, s = L === 'CASA' ? 1 : -1; if (this.humano(a)) this.feito('enfia'); if (!alvo) return this.passar(a, null, false, dir); const d = dist(a, alvo), g = this.gol(L), dx = g.x - alvo.x, dy = (34 - alvo.y) * .5, q = Math.hypot(dx, dy) || 1, f = clamp(6 + d * .22, 7, 13), k = { x: clamp(alvo.x + dx / q * f, 3, 102), y: clamp(alvo.y + dy / q * f, 3, 65), vx: 0, vy: 0, lado: L };
    const alto = this.perto(a).d < 12 && this.T[OUTRO[L]].campo.some(r => { const t = clamp(((r.x - a.x) * (k.x - a.x) + (r.y - a.y) * (k.y - a.y)) / Math.max(1, (k.x - a.x) ** 2 + (k.y - a.y) ** 2), 0, 1); return t > .15 && t < .8 && Math.hypot(a.x + (k.x - a.x) * t - r.x, a.y + (k.y - a.y) * t - r.y) < 1.1; }) && d > 14;
    const imp = this.impedido(a, alvo); alvo.corrida = Math.max(alvo.corrida, 2.2); this.passar(a, Object.assign(Object.create(alvo), k), alto); this.passe.para = alvo; this.passe.imp = imp && !(this.pd && this.fase === 'parada'); if (this.hum[L]) this.seguir(a, alvo); return s;
  }
  seguir(a, alvo) { const v = this.pil[a.lado]; if (v.length > 1 && v.some(k => this.ctl[k] === alvo)) return; this.pegar(v.length > 1 ? this.piloto(a) : v[0], alvo); } // quem passou vai junto com a bola, a não ser que um amigo já seja o dono de quem recebe
  driblar(a, dir) { // finta: as estrelas dizem quais movimentos o jogador sabe e o quanto ele engana o marcador
    if (a.cdFinta > 0 || a.queda > 0) return; const st = M.finta ? M.finta(a.j) : 3, R = this.perto(a), p = R ? Math.atan2(R.a.y - a.y, R.a.x - a.x) : a.dir, g = difAng(dir, a.dir), antes = a.dir; a.estrelas = st;
    if (R && R.d < 2.6 && this.rng() < (st <= 1 ? .3 : st === 2 ? .12 : 0)) { a.sem = .45; a.cdFinta = 1.6; this.com = null; this.toque = a.lado; Object.assign(this.bola, { vx: Math.cos(dir) * 6.5, vy: Math.sin(dir) * 6.5, vz: 0 }); return; } // pouca habilidade: a bola escapa
    const op = ['corte']; if (st >= 3) op.push('pedalada'); if (st >= 3 && g > 1.2) op.push('roleta', 'roleta'); if (st >= 4) op.push('elastico'); if (st >= 5 && R && R.d < 2 && difAng(p, dir) < .5) op.push('caneta', 'caneta'); const t = op[this.rng.int(op.length)];
    a.ginga = t; a.tg = 0; a.gs = Math.sin(dir - antes) >= 0 ? 1 : -1; a.finta = { corte: .36, pedalada: .5, roleta: .55, elastico: .46, caneta: .4 }[t] + st * .025; a.cdFinta = 2 - st * .16; a.dir = dir; if (this.humano(a)) this.feito('drible'); const v = this.vmax(a, true) * ({ pedalada: 1.02, roleta: .98 }[t] || 1.1) * (.97 + st * .02); a.vx = Math.cos(dir) * v; a.vy = Math.sin(dir) * v; a.cond = Math.max(35, a.cond - .35);
    if (R && R.d < 2.8 && this.rng() < (.12 + st * .13) * this.imp(a, 'drible')) { R.a.cd = Math.max(R.a.cd, .35 + st * .07); R.a.vx *= .25; R.a.vy *= .25; if (st >= 4 && this.rng() < .3) R.a.queda = .45; this.ev('DRIBLE', a.lado, a, { alvo: R.a.id, resultado: 'CERTO', finta: t === 'corte' ? 'corte seco' : t === 'elastico' ? 'elástico' : t }); } // o marcador comprou a finta
  }
  pe(a, g) { // chutou com a perna boa? depende do lado para onde o corpo está virado
    if (!M.canhoto) return 1; const alvo = Math.atan2(34 - a.y, g.x - a.x), vira = Math.sin(alvo - a.dir); if (Math.abs(vira) < .22) return 1; const usaEsq = vira < 0, c = a.canh === undefined ? a.canh = M.canhoto(a.j, a.slot[2] < 26 ? 'esq' : a.slot[2] > 42 ? 'dir' : '') : a.canh; return usaEsq === c ? 1 : 1 + (5 - M.pernaRuim(a.j)) * .13;
  }
  xg(a) { const g = this.gol(a.lado), d = Math.hypot(g.x - a.x, 34 - a.y), an = Math.abs(Math.atan2(a.y - 34, Math.max(.1, Math.abs(g.x - a.x)))); return clamp(.66 * Math.exp(-d * .1) * (1.1 - an * .55), .01, .6); }
  idealChute(a) { return LV.idealChute(Math.hypot(this.gol(a.lado).x - a.x, 34 - a.y)); } // carga certa do botão para a distância
  noPonto(a, f) { this.mosca = !!a && this.humano(a) && Math.abs(f - this.idealChute(a)) <= this.zona; } // soltou no verde: o próximo chute sai limpo
  chutar(a, forca, mira, cabeca, alto) { // mira de -1 a 1 (lado do gol), força de 0 a 1
    const B = this.bola, g = this.gol(a.lado), L = a.lado, pen = this.fase === 'parada' && this.pd.tipo === 'PENALTI', d = Math.max(2, Math.hypot(g.x - B.x, 34 - B.y)), R = this.perto(a), mosca = this.mosca && !pen && !this.naFalta && this.humano(a), k = (mosca ? .85 : 1) * (this.humano(a) ? (this.simples ? .8 : .85) * this.niv.mira * (this.ajChute || 1) : this.hum[L] ? 1 : this.niv.erro) * (1.2 - a.at[cabeca ? 'cab' : pen ? 'pen' : 'fin'] * .0085) * (.6 + d / 19) * (R && R.d < 1.8 && !pen ? 1.35 : 1) * (cabeca ? 1.25 : 1) * (1 + (a.j.nervo || 0) * (pen ? 1.1 : .45)) * (pen || cabeca ? 1 : this.pe(a, g)) / this.imp(a, 'chute');
    const ep = (pen || this.naFalta) && alto !== undefined, yg = ep ? 34 + mira * 3.66 + (this.rng() + this.rng() - 1) * .75 * k : 34 + clamp(mira, -1, 1) * 3 + (this.rng() + this.rng() - 1) * 2.6 * k, zg = ep ? Math.max(.1, alto + (this.rng() + this.rng() - 1) * .45 * k) : Math.max(.05, .15 + forca * forca * 2 + (forca > .9 ? (forca - .9) * 12 : 0) + (this.rng() + this.rng() - .9) * 1.5 * k), v = cabeca ? 17 : this.cavar ? 10.5 : this.naFalta ? 14 + forca * 14 : (19 + forca * 15) * (mosca ? 1.03 : 1) * (1 + (this.imp(a, 'chute') - 1) * .4), T = d / v, xg = pen ? .76 : this.xg(a);
    const an = Math.atan2(yg - B.y, g.x - B.x), vh = Math.hypot(g.x - B.x, yg - B.y) / T, gk = this.goleiro(OUTRO[L]), z0 = B.z; this.passeAntes = this.passe && this.passe.de.lado === L && this.passe.de !== a ? this.passe.de : this.ultPasse && this.ultPasse.para === a ? this.ultPasse.de : null; this.passe = null;
    const c = this.chute = this.ultChute = { autor: a, time: L, quando: this.relogio, pen, yg, zg, xg, cabeca, t: 0, T, ini: [B.x, B.y], alvo: Math.abs(yg - 34) < 3.66 && zg < 2.44, mosca }; this.mosca = false; this.evento = { tipo: pen ? 'PENALTI' : 'FINALIZACAO', time: L, autor: a.id };
    this.solta(a, Math.cos(an) * vh, Math.sin(an) * vh, (zg - z0) / T + G * T / 2, .9); this.bola.ef = 1; if (mosca) this.ev('TEMPO', L, a, { resultado: cabeca ? 'CABECA' : 'CHUTE' }); if (cabeca) this.subir(a); if (cabeca && this.hum[L]) this.feito('cabeca'); else if (!cabeca && !pen && !this.naFalta && this.humano(a)) { this.feito('chute'); if (forca >= .6) this.feito('chuteForte'); }
    if (gk) gk.salto = null; if (gk && c.alvo && this.u(gk.lado, gk.x) < this.u(gk.lado, B.x)) { // o goleiro decide pelo tempo que tem, pela distância e pelos reflexos
      const at = gk.at, f = this.hum[gk.lado] ? 1 : this.niv.gol; let p; c.tg = Math.max(.05, Math.abs(gk.x - B.x) / Math.max(1, Math.abs(this.bola.vx))); c.yk = B.y + this.bola.vy * c.tg;
      let lado; if (pen) { const pd = this.defPen, l = lado = this.hum[gk.lado] && pd !== null && pd !== undefined ? pd : this.rng.int(3) - 1, q = yg < 33 ? -1 : yg > 35 ? 1 : 0, fp = this.fracoPen || 0; p = this.cavar ? (l === 0 ? .92 : .03) : l === q ? Math.min(.95, (zg > 1.6 ? .3 : .62) + fp * .35) : .02 + fp * (Math.abs(yg - 34) < 2.4 ? .45 : .12); } /* chute fraco o goleiro alcança; cavadinha só pega se ele ficar no meio */ else { const alc = .9 + Math.max(0, c.tg - .17 - (100 - at.ref) * .0022) * (6 + at.ref * .022), m = Math.min(alc, 3 + at.aer * .006) - Math.abs(c.yk - gk.y); p = clamp(.5 + m * .55, .03, .95) * (zg > 1.8 ? .85 : 1); }
      const canto = pen || !this.humano(a) ? 0 : clamp((Math.abs(yg - 34) - 1.2) / 2, 0, 1) * clamp(forca, 0, 1) * .5; c.p = clamp(p * f, .02, .96) * (1 - canto) * (this.humano(a) && !pen && (this.dls || this.simples) ? 1.1 : 1); /* chute da pessoa, forte e no canto: o goleiro alcança menos */ c.defende = this.rng() < c.p; c.zk = Math.max(.1, z0 + this.bola.vz * c.tg - G * c.tg * c.tg / 2);
      gk.salto = GK.plano(gk.y, c.yk, c.zk, c.defende, c.defende ? undefined : lado); gk.salto.v = 1 / clamp(c.tg * .7, .12, .3) * (gk.salto.tarde ? .72 : 1);
    }
  }
  cobrarFalta(a, f, M2, curva) { // força ideal perto de 0,7; força demais leva a bola por cima
    const B = this.bola, g = this.gol(a.lado), d = Math.hypot(g.x - B.x, 34 - B.y), ideal = clamp(.48 + d / 110, .55, .85), sobra = Math.max(0, f - ideal - .12), falta = Math.max(0, ideal - .2 - f), fri = a.at.fri || 60, er = (1.25 - fri * .0095) * (this.humano(a) ? .8 : 1);
    const muro = this.T[OUTRO[a.lado]].campo.filter(x => Math.abs(Math.hypot(x.x - B.x, x.y - B.y) - 9.2) < 1.3 && x.slot[0] !== 'GOL').map(x => x.id);
    if (this.humano(a)) this.feito('falta'); this.naFalta = true; try { this.chutar(a, clamp(f, .2, 1), M2.y + (this.rng() - .5) * .25 * er, false, Math.max(.15, M2.z + sobra * 9 - falta * 2.5 + (this.rng() - .5) * .5 * er)); } finally { this.naFalta = false; }
    const c = this.chute; if (!c) return; c.falta = 1; c.muro = muro; c.ini = [B.x, B.y]; for (const id of muro) { const w = this.P.get(id); if (w) { w.acao = 'cabeceia'; w.ta = 0; } } /* a barreira pula */ if (curva) { const off = curva * clamp(d * .11, 1.2, 3.4); this.bola.vy -= off / c.T; c.cy = 2 * off / (c.T * c.T); c.curva = curva; }
  }
  fimChute(r, x) { const c = this.chute; if (!c) return; this.chute = null; this.ev(c.pen ? 'PENALTI' : 'FINALIZACAO', c.time, c.autor, { resultado: r, xg: c.xg, pos_inicio: c.ini, pos_fim: [this.bola.x, this.bola.y], cabeca: c.cabeca, relevancia: r === 'GOL' || r === 'DEFENDIDO' ? 0 : 30 + c.xg * 60, ...x }); }
  tomar(a) {
    const p = this.passe, zb = this.bola.z; this.passe = null; a.queda = 0; a.pede = null; // quem recebeu já não está pedindo
    if (p && p.para === a && p.imp) { this.ev('IMPEDIMENTO', a.lado, a); this.aoSom('apito'); return this.morta(.7, () => this.parar('FALTA', OUTRO[a.lado], clamp(a.x, 2, 103), clamp(a.y, 2, 66))); }
    if (p && this.travas[p.de.id] && p.de.lado !== a.lado && !p.alto) this.ponto(-.09, 'Passe errado', this.travas[p.de.id]);
    if (p && p.de !== a) { if (p.de.lado === a.lado) { this.ev(p.alto ? 'CRUZAMENTO' : 'PASSE', a.lado, p.de, { alvo: a.id, pos_inicio: [p.x, p.y], pos_fim: [a.x, a.y] }); this.ultPasse = { de: p.de, para: a }; } else { this.ultPasse = null; this.ev('PASSE_ERRADO', p.de.lado, p.de, { alvo: a.id, alto: !!p.alto, corte: !p.alto && p.de.lado !== a.lado && a.slot[0] !== 'GOL' && zb < 1.2 && dist(a, p) > 3, pos_inicio: [p.x, p.y], pos_fim: [a.x, a.y], resultado: 'ERRADO' }); } } // passe errado vira evento: as metas do técnico contam a % de passes certos
    if (this.duvida && this.duvida.time !== a.lado) this.duvida = null; if (this.chute) this.fimChute('BLOQUEADO'); this.com = a; a.tDom = this.relogio; this.maos = a.slot[0] === 'GOL' && this.area(a) ? a : null; this.ultimo[a.lado] = { a, t: this.relogio }; this.posse = this.toque = a.lado; a.dec = this.hum[a.lado] ? .25 : this.niv.dec * this.rng.entre(.5, 1.1); a.zDom = a.slot[0] === 'GOL' ? 0 : zb; this.bola.z = zb; this.bola.vx = this.bola.vy = this.bola.vz = 0; this.evento = { tipo: 'CONDUCAO', time: a.lado, autor: a.id }; if (this.hum[a.lado]) { this.pegar(this.pil[a.lado].find(k => this.ctl[k] === a) || this.donoDaVez(a.lado), a); this.dePrimeira(a); if (this.com === a) this.dominio(a, zb); }
  }
  dominio(a, zb) { // primeiro toque orientado: a bola já sai para o lado da alavanca, sem o jogador parar para virar
    const k = this.piloto(a), c = this.ctr[k] || NULO, m = Math.hypot(c.x, c.y); if (a.slot[0] === 'GOL' || m < .5 || zb > 1.1 || this.ctl[k] !== a) return; const dir = Math.atan2(c.y, c.x), g = Math.atan2(Math.sin(dir - a.dir), Math.cos(dir - a.dir)), q = .42 + a.at.dri * .004, v = Math.min(6.2, Math.max(3.6, Math.hypot(a.vx, a.vy) * .9));
    a.dir += g * q; a.vx += (Math.cos(dir) * v - a.vx) * q; a.vy += (Math.sin(dir) * v - a.vy) * q; a.passo = Math.PI * 1.5; // o pé acabou de tocar: a bola sai colada
  }
  proteger(a, dt) { // soltou a direção com o marcador por perto: põe o corpo entre ele e a bola; vale por uns instantes, até o árbitro mandar jogar
    const R = this.perto(a); if (!R || R.d > 2.6 || a.vel > 3.2 || a.slot[0] === 'GOL') { a.protege = 0; a.tProt = Math.max(0, (a.tProt || 0) - dt); return false; }
    a.tProt = (a.tProt || 0) + dt; if (a.tProt > 3) { a.protege = 0; return false; } a.protege = 1; const al = Math.atan2(a.y - R.a.y, a.x - R.a.x), g = Math.atan2(Math.sin(al - a.dir), Math.cos(al - a.dir)); a.dir += clamp(g, -dt * 9, dt * 9); return true;
  }
  subir(a) { // cabeceio: o salto tem o ponto mais alto em ta = .22; se ele já subiu antes (antecipar), não pula de novo
    if (a.acao === 'cabeceia' && a.ta < .34) return; a.acao = 'cabeceia'; a.ta = .2; a.pulo = clamp((this.bola.z - 1.45) / .9, .25, 1);
  }
  antecipar() { // bola alta chegando: quem vai cabecear sai do chão antes, para estar no alto quando ela chegar
    const B = this.bola; if (this.com || B.z < .9 || this.fase !== 'jogo') return; const v2 = B.vx * B.vx + B.vy * B.vy; if (v2 < 4) return;
    for (const a of this.P.values()) { if (a.acao || a.sem > 0 || a.queda > 0 || a.slot[0] === 'GOL' && this.area(a)) continue; const dx = a.x - B.x, dy = a.y - B.y; if (dx * dx + dy * dy > 36) continue; const tc = (dx * B.vx + dy * B.vy) / v2; if (tc < .04 || tc > .26) continue;
      const px = B.x + B.vx * tc - a.x, py = B.y + B.vy * tc - a.y, zc = B.z + B.vz * tc - G * tc * tc / 2; if (px * px + py * py > 1.1 || zc < 1.55 || zc > 2.7) continue; a.acao = 'cabeceia'; a.ta = Math.max(0, .22 - tc); a.pulo = clamp((zc - 1.45) / .9, .25, 1); a.dir = Math.atan2(-dy, -dx); }
  }
  lerPasse(a, v) { // chance de o marcador cortar o passe rasteiro que chega perto dele: bom desarme e bola devagar ajudam; o computador mais difícil lê melhor o jogo
    return clamp(.46 + (a.at.des - 50) * .006 - Math.max(0, v - 11) * .02 - (dist(a, this.bola) > .7 ? .1 : 0) + (this.humano(a) ? .12 : this.hum[a.lado] ? 0 : (this.niv.bote - 1.05) * .12), .12, .92);
  }
  socar(a) { // goleiro no meio da confusão: soca a bola para longe do gol
    const B = this.bola, s = a.lado === 'CASA' ? 1 : -1; a.acao = 'soca'; a.ta = 0; a.sem = .6; a.zPega = B.z; this.passe = null; this.toque = a.lado; this.ultPasse = null; this.ev('CORTE', a.lado, a);
    Object.assign(B, { vx: s * this.rng.entre(9, 14), vy: Math.sign(B.y - 34 || 1) * this.rng.entre(2, 8), vz: this.rng.entre(4, 7) }); this.aoSom('chute');
  }
  dePrimeira(a) { // botão apertado com a bola a caminho: passe ou chute sem dominar
    const L = a.lado, k = this.piloto(a), b = this.guarda[k], c = this.ctr[k] || NULO; this.guarda[k] = null; if (!b || this.relogio - b.t > .55 || a.slot[0] === 'GOL' || this.fase !== 'jogo') return; const m = Math.hypot(c.x, c.y), dir = m > .25 ? Math.atan2(c.y, c.x) : a.dir;
    if (b.tipo === 'chute') { if (this.u(L, a.x) > 62) { this.carga[k] = 0; this.ant[k].solto = true; this.mosca = this.relogio - b.t <= .1 + this.zona * .6; this.chutePessoa(a, c, .6, dir); } } else if (b.tipo === 'enfia') this.enfiar(a, this.alvoPasse(a, dir, true), dir); else if (this.simples) this.passeFacil(a, dir); else this.passar(a, this.alvoPasse(a, dir, false), false, dir);
  }
  morta(t, fn) { this.fase = 'morta'; this.tm = t; this.depois = fn; this.com = null; }
  perto(a, lado) { let m = null; for (const b of this.T[lado || OUTRO[a.lado]].campo) { const d = dist(a, b); if (b !== a && (!m || d < m.d)) m = { a: b, d }; } return m; }
  // ---------- disputa ----------
  bote(a, carrinho) {
    const c = this.com; if (a.cd > 0 || a.queda > 0) return; if (this.humano(a)) this.feito(carrinho ? 'carrinho' : 'bote'); a.cd = carrinho ? 1.5 : .8; if (carrinho) { a.acao = 'carrinho'; a.ta = 0; a.queda = .75; a.vx *= 1.25; a.vy *= 1.25; }
    if (!c || c === this.maos || c.lado === a.lado || c.slot[0] === 'GOL' && this.area(c) || dist(a, this.bola) > (carrinho ? 2.4 : 1.7)) return;
    const atras = difAng(Math.atan2(c.y - a.y, c.x - a.x), c.dir) < .8, f = this.hum[a.lado] ? (this.humano(a) ? (this.simples ? .95 : 1.15) : .8) : this.niv.bote, p = (.44 + (a.at.des - c.at.dri) * .006 + (carrinho ? .12 : 0) - (atras ? .17 : 0)) * f * (c.finta > 0 ? .5 - (c.estrelas || 3) * .075 : 1) * (this.relogio - (c.tDom || -9) < .55 ? .55 : 1) * (c.protege ? clamp(.66 - (c.at.for - a.at.for) * .005, .45, .85) : 1) * this.imp(a, 'defesa') / this.imp(c, 'drible'); // no domínio a bola fica protegida pelo corpo
    if (c.finta > 0) a.cd += .5;
    if (this.rng() < p) { c.sem = .7; c.cd = .4; this.ev('DESARME', a.lado, a, { alvo: c.id }); if (this.humano(a)) this.feito('desarme'); this.toque = a.lado; this.ultPasse = null; if (this.rng() < .65 && !carrinho) return this.tomar(a); const an = this.rng() * 6.28; this.com = null; Object.assign(this.bola, { vx: Math.cos(an) * 6, vy: Math.sin(an) * 6, vz: 0 }); return; }
    const pf = (this.area(a) && this.u(a.lado, c.x) < 16.5 ? .45 : 1.3) * (.05 + a.at.agr * .0008 + (atras ? .14 : 0) + (carrinho ? .2 : 0)); if (this.rng() < pf) return this.falta(a, c, carrinho); if (!carrinho) a.queda = this.humano(a) ? (c.finta > 0 ? .5 : .15) : c.finta > 0 ? .8 : .4; /* o seu jogador só tropeça de leve: a alavanca não fica sem resposta */ if (this.rng() < .4) this.ev('DRIBLE', c.lado, c, { alvo: a.id, resultado: 'CERTO' });
  }
  area(a) { const u = this.u(a.lado, a.x); return u < 16.5 && Math.abs(a.y - 34) < 20.16; }
  falta(a, c, carrinho, tatica) { // tatica: falta de propósito para parar o contra-ataque; o árbitro costuma dar amarelo
    const u = this.u(a.lado, c.x), pen = u < 16.5 && Math.abs(c.y - 34) < 20.16, rig = this.cfg.arbitro ? this.cfg.arbitro.rigor : .5; c.acao = 'caido'; c.ta = 0; c.queda = 1.2; this.ev('FALTA', a.lado, a, { alvo: c.id, resultado: pen ? 'PENALTI' : u < 32 ? 'PERIGOSA' : null, relevancia: pen ? 60 : 10, ...(tatica ? { tatica: true } : {}) }); this.aoSom('apito'); const r = this.rng(), x = clamp(c.x, 1, 104), y = clamp(c.y, 1, 67);
    if (r < (tatica ? .42 + rig * .4 : (.08 + rig * .22) * (carrinho ? 2 : 1) + (pen ? .2 : 0))) { const verm = r < (carrinho ? .03 : .004); if (verm || ++a.am === 2) { if (!verm) this.ev('CARTAO', a.lado, a, { resultado: 'AMARELO' }); this.ev('CARTAO', a.lado, a, { resultado: 'VERMELHO', segundoAmarelo: !verm, relevancia: 70 }); this.expulsar(a); } else this.ev('CARTAO', a.lado, a, { resultado: 'AMARELO', relevancia: 20 }); }
    if (!pen && !this.brigou && this.rng() < (this.cfg.quente || 0) * (carrinho ? .16 : .07)) return this.brigar(a, c, x, y);
    const bate = () => this.parar('PENALTI', c.lado, c.lado === 'CASA' ? 94 : 11, 34); if (!pen) return this.morta(1.5, () => this.parar('FALTA', c.lado, x, y));
    this.morta(1.5, () => this.var && this.rng() < .3 ? this.revisar('PENALTI', c.lado, c, this.rng() < .66, 'não houve falta', bate, () => this.parar('FALTA', a.lado, x, y)) : bate());
  }
  brigar(a, c, x, y) { // confusão em jogo quente: empurra-empurra, cartão para os dois e a falta segue
    this.brigou = true; const junto = L => this.T[L].campo.filter(b => b !== a && b !== c && b.slot[0] !== 'GOL').sort((p, q) => dist(p, c) - dist(q, c)).slice(0, 3); this.roda = [c, a, ...junto('CASA'), ...junto('FORA')].filter(b => this.P.has(b.id)); this.fase = 'briga'; this.com = null; this.tm = 5; this.evento = { tipo: 'CONFUSAO', time: a.lado }; c.queda = 0; c.acao = null;
    this.ev('CONFUSAO', a.lado, a, { alvo: c.id, quem: this.roda.slice(2).map(b => b.id), dur: 5, relevancia: 58, pos_inicio: [x, y] }); this.depois = () => { for (const b of [a, c]) { if (!this.P.has(b.id) || this.rng() > .7) continue; this.ev('CARTAO', b.lado, b, { resultado: 'AMARELO', relevancia: 20 }); if (++b.am === 2) { this.ev('CARTAO', b.lado, b, { resultado: 'VERMELHO', segundoAmarelo: true, relevancia: 70 }); this.expulsar(b); } } this.parar('FALTA', c.lado, x, y); }; this.lugarBriga = [x, y];
  }
  brigando(dt) { const [x, y] = this.lugarBriga; for (const b of this.P.values()) { const i = this.roda.indexOf(b); if (i < 0) { this.ir(b, 0, 0, 0, dt); continue; } const an = i * 2.4, r = i < 2 ? .45 : 1.25 + i * .1, tx = x + Math.cos(an) * r, ty = y + Math.sin(an) * r; this.ate(b, tx, ty, dt, i > 1, .25); if (Math.hypot(tx - b.x, ty - b.y) < .9) { if (b.acao !== 'empurra') { b.acao = 'empurra'; b.ta = 0; } b.dir = Math.atan2(y - b.y, x - b.x); } } if ((this.tm -= dt) <= 0) { for (const b of this.P.values()) if (b.acao === 'empurra') b.acao = null; const f = this.depois; this.depois = null; f(); } }
  guardar(a) { this.estado[a.id] = { cond: Math.round(a.cond), moral: Math.round(a.moral) }; }
  expulsar(a) { const T = this.T[a.lado]; this.guardar(a); T.campo = T.campo.filter(b => b !== a); this.P.delete(a.id); for (const k of this.pil[a.lado]) if (this.ctl[k] === a) this.ctl[k] = null; this.quadro(); }
  trocar(L, sai, entra, motivo) { // substituição: quem entra assume o lugar e a função de quem sai
    const T = this.T[L], a = T.campo.find(x => x.id === sai), j = T.banco.find(x => x.id === entra); if (!a || !j || T.subs >= T.maxSubs) return false; T.subs++; this.guardar(a); const b = this.criar(j, L, a.slot); Object.assign(b, { x: a.x, y: a.y, dir: a.dir }); T.campo[T.campo.indexOf(a)] = b; T.banco = T.banco.filter(x => x !== j); this.P.delete(a.id);
    if (this.com === a) this.com = b; for (const k of this.pil[L]) if (this.ctl[k] === a) this.ctl[k] = b; if (this.passe && this.passe.para === a) this.passe.para = b; if (this.pd) { if (this.pd.quem === a) this.pd.quem = b; this.pd.alvos.set(b, this.pd.alvos.get(a) || [b.x, b.y]); this.pd.alvos.delete(a); } this.ev('SUBSTITUICAO', L, a.id, { alvo: j.id, motivo: motivo || 'técnico' }); this.quadro(); return true;
  }
  trocarPos(L, a, b) { const T = this.T[L], x = T.campo.find(p => p.id === a), y = T.campo.find(p => p.id === b); if (!x || !y || x === y) return false; const s = x.slot; x.slot = y.slot; y.slot = s; this.quadro(); return true; }
  auxiliar(L, auto) { // o auxiliar olha o jogo e mexe: trocas de quem está cansado ou pendurado e a postura do time
    const A = raiz.WFM.AuxJogo, T = this.T[L]; if (!A || this.fase === 'fim') return null; const min = (this.periodo - 1) * 45 + this.min, travado = id => !!this.travas[id];
    const r = A.plano({ campo: T.campo.filter(a => !travado(a.id) && a !== this.com).map(a => ({ id: a.id, nome: a.j.nome, pos: a.slot[0], cond: a.cond, am: a.am, geral: M.geral(a.j) })), banco: T.banco.filter(j => !travado(j.id)).map(j => ({ id: j.id, nome: j.nome, pos: j.pos, geral: M.geral(j) })), gols: this.placar[L], sofri: this.placar[OUTRO[L]], min, subsLivres: T.maxSubs - T.subs, mentalidade: T.tatica.mentalidade || 0, auto });
    for (const s of r.subs) this.trocar(L, s.sai, s.entra, 'auxiliar'); if (r.mentalidade !== null) this.formar(L, null, { mentalidade: r.mentalidade }); return r;
  }
  formar(L, f, tatica) { const T = this.T[L]; Object.assign(T.tatica, tatica || {}); if (!f || f === T.formacao || !M.FORMACOES[f]) return; const v = M.distribuir(T.campo.map(a => a.j), f), S = M.FORMACOES[f], livres = S.filter((s, i) => !v[i]); T.formacao = f; T.campo.forEach(a => { const i = v.indexOf(a.j); a.slot = i >= 0 ? M.naFuncao(S[i]) : livres.shift() || a.slot; }); this.quadro(); }
  // ---------- passo do jogo ----------
  atualizar(dt, controles) {
    if (this.fase === 'intervalo' || this.fase === 'fim') return; dt *= this.vel || 1; this.relogio += dt; if (this.fase === 'jogo') { const E = this.emb.passo(dt); if (E) this.ev('EMBALO', E, null); } if (this.auxAuto && this.fase === 'jogo' && (this.tAux = (this.tAux || 0) + dt) > 40) { this.tAux = 0; for (const L in this.auxAuto) if (this.auxAuto[L]) { const r = this.auxiliar(L, true); if (r && (r.subs.length || r.mentalidade !== null) && this.aoAux) this.aoAux(L, r); } } for (const a of this.P.values()) { a.sem -= dt; a.cd -= dt; a.queda -= dt; a.ta += dt; a.finta -= dt; a.cdFinta -= dt; if (a.ginga) { a.tg += dt; if (a.finta <= 0) a.ginga = null; } if (a.acao === 'mergulha' && a.ta > 1.05 && a.slot[0] === 'GOL') { a.acao = 'levanta'; a.ta = 0; } if (a.acao && a.ta > ({ levanta: .85, chuta: .5, cabeceia: .6, pegaAlto: .75, soca: .6, mergulha: 1.15, defende: .8, caido: 1.2, arremessa: .5, carrinho: .95 }[a.acao] || 1e9)) a.acao = null; a.marca = 0; }
    if (controles) for (const k in controles) if (controles[k] && controles[k].pes) controles[k] = this.pesC(controles[k], ladoDe(k)); this.ctr = controles || {}; const cor = { CASA: 1, FORA: this.hum.CASA ? 2 : 1 }; let outro = 4; for (const L of ['CASA', 'FORA']) for (const k of this.chaves(L)) { this.escolher(L, (controles && controles[k]) || NULO, k); this.gesto(L, (controles && controles[k]) || NULO, k); if (this.ctl[k] && this.fase !== 'gol') this.ctl[k].marca = k === this.pil[L][0] ? cor[L] : Math.min(8, outro++); if (this.com && this.com === this.ctl[k] && this.fase === 'jogo') { const c = this.ctr[k] || NULO, al = this.alvoPasse(this.com, Math.hypot(c.x, c.y) > .25 ? Math.atan2(c.y, c.x) : this.com.dir, false); if (al && !al.marca) al.marca = 3; } } // 3 = quem recebe se apertar passe agora
    if (this.trava && this.fase === 'jogo') for (const X of this.presos) { if (!X.k || !this.hum[X.L]) continue; const L = X.L, c = this.ctr[X.k] || NULO, eu = this.ctl[X.k], q = this.com, an = this.ant[X.k] || {}; X.pedeu -= dt; if (eu && q && q !== eu && q.lado === L && (c.passe && !an.passe || c.lanca && !an.lanca) && X.pedeu <= 0 && !this.humano(q)) { X.pedeu = .9; const d = dist(q, eu), livre = this.perto(eu).d > 1.6; if (d < 45 && (livre || this.rng() < .35)) { if (c.lanca) this.passar(q, eu, true); else if (eu.corrida > 0 || eu.vel > 5 && this.u(L, eu.x) > this.u(L, q.x)) this.enfiar(q, eu, 0); else this.passar(q, eu, d > 30); } } } // pedir a bola
    for (const k in this.ctr) { const c = this.ctr[k]; if (c && c.imp) this.usarImpulso(k, c.imp); if (c && c.cmd) this.comando(k, c.cmd); } this.pedidos(dt); // impulsos pedidos neste quadro e companheiros pedindo a bola
    if (this.fase === 'briga') { this.brigando(dt); return this.filmar(dt); } if (this.fase === 'var') { this.revisando(dt); return this.filmar(dt); } if (this.fase === 'gol') { this.tm -= dt; this.naRede(dt); this.festa(dt); if (this.tm <= 0) this.parar('SAIDA', OUTRO[this.golDe], 52.5, 34, true); return this.filmar(dt); }
    this.correrTempo(dt); if (this.fase === 'intervalo' || this.fase === 'fim') return;
    if (this.fase === 'parada') this.cobrar(dt, controles || {}); else { this.mover(dt, controles || {}); this.fisica(dt); if (this.fase === 'morta' && (this.tm -= dt) <= 0) { const f = this.depois; this.depois = null; f(); } }
    this.filmar(dt);
  }
  correrTempo(dt) {
    const antes = Math.floor(this.min); this.min += dt * this.ritmo; if (this.com || this.passe) this.tPosse[this.posse] += dt; const agora = Math.floor(this.min);
    if (agora > antes) { const t = this.tPosse.CASA + this.tPosse.FORA || 1; this.minutos.push({ posse: { CASA: this.tPosse.CASA / t, FORA: this.tPosse.FORA / t }, cond: {}, mom: Math.round(this.emb.v.CASA - this.emb.v.FORA) / 100, periodo: this.periodo }); this.tPosse = { CASA: 0, FORA: 0 }; this.chamar((this.periodo - 1) * 45 + agora); if (this.periodo === 2) this.trocasIA(agora); }
    if (this.min >= 45 && this.ac === null) { this.ac = LV.acrescimos(this.eventos, this.periodo, this.rng()); this.ev('ACRESCIMO', null, null, { resultado: this.ac }); } const ac = this.ac || 0, u = this.bola.x; if (this.periodo === 2 && this.min >= 45 + ac && !this.ultimoLance && this.fase === 'jogo' && this.com && this.u(this.com.lado, u) > 70) { this.ultimoLance = this.com.lado; this.ev('ULTIMO', this.com.lado, null); } if (this.min >= 45 + ac && this.fase !== 'gol' && this.fase !== 'var' && !this.chute && !(this.fase === 'parada' && this.pd.tipo === 'PENALTI') && (u > 25 && u < 80 && !(this.fase === 'parada' && this.pd.modo === 'direta') || this.min >= 48 + ac)) { if (this.periodo === 1) { this.marcaTempo('INTERVALO'); this.fase = 'intervalo'; this.com = null; } else this.acabar(); }
  }
  segundoTempo() { if (this.fase !== 'intervalo') return; this.periodo = 2; this.min = 0; this.ac = this.ultimoLance = null; for (const a of this.P.values()) a.cond = Math.min(100, a.cond + 4); this.marcaTempo('INICIO'); this.parar('SAIDA', 'FORA', 52.5, 34, true); }
  trocasIA(m) { if (m !== 15 && m !== 25 && m !== 35) return; for (const L of ['CASA', 'FORA']) if (!this.hum[L] || this.trava) { const T = this.T[L]; for (let k = 0; k < (m === 15 ? 1 : 2); k++) { const a = T.campo.filter(x => x.slot[0] !== 'GOL' && x !== this.com && !this.travas[x.id]).sort((x, y) => x.cond - y.cond)[0], j = a && T.banco.filter(x => x.pos === a.j.pos && !this.travas[x.id]).sort((x, y) => M.geral(y) - M.geral(x))[0]; if (j && a.cond < 82) this.trocar(L, a.id, j.id); } } }
  escolher(L, c, k) { // quem a pessoa controla
    if (this.trava) return;
    const T = this.T[L]; const so = this.pil[L].length < 2, dele = x => !so && this.pil[L].some(q => q !== k && this.ctl[q] === x); let a = this.ctl[k]; if (a && !this.P.has(a.id)) a = this.ctl[k] = null; if (this.fase === 'parada' && a) return; const tem = this.com && this.com.lado === L; if (tem && (so || !dele(this.com) && this.donoDaVez(L) === k)) { this.ctl[k] = this.com; return; } if (this.passe && this.passe.de.lado === L && this.passe.para && !this.com && (so || !dele(this.passe.para) && this.donoDaVez(L) === k)) { this.ctl[k] = this.passe.para; return; }
    const v = T.campo.filter(x => x.slot[0] !== 'GOL' && !dele(x)).sort((x, y) => dist(x, this.bola) + (x.queda > 0 ? 6 : 0) - dist(y, this.bola) - (y.queda > 0 ? 6 : 0)), an = this.ant[k]; if (!v.length) return; if (!a || a.slot[0] === 'GOL') { this.ctl[k] = v[0]; return; } if (tem && !so) return; // o amigo está com a bola: você segue com o seu jogador
    const bt = this.dls || c.pes ? 'lanca' : 'passe'; if (c[bt] && !an[bt]) { // troca para quem está melhor colocado: perto da bola, entre ela e o gol, e do lado para onde a pessoa aponta
      const m = Math.hypot(c.x, c.y), B = this.bola, nota = x => dist(x, B) - (this.u(L, x.x) < this.u(L, B.x) ? 4 : 0) + (x.queda > 0 ? 8 : 0) + (m > .3 ? difAng(Math.atan2(x.y - a.y, x.x - a.x), Math.atan2(c.y, c.x)) * 3 : 0); this.ctl[k] = v.filter(x => x !== a).sort((x, y) => nota(x) - nota(y))[0] || a; an[bt] = true; this.seg[k].tt = this.relogio;
    } else { // troca sozinha: para quem o time já mandou na bola, só se a vantagem durar um instante; nunca tira o controle de quem está indo na bola
      const S = this.seg[k], vai = T.ia && T.ia !== a && T.ia.slot[0] !== 'GOL' && !dele(T.ia) && T.ia.queda <= 0 ? T.ia : v[0], db = dist(a, this.bola), mexe = Math.hypot(c.x, c.y) > .3, segura = mexe && db < (this.simples ? 12 : 22), troca = vai && vai !== a && T.ia !== a && !segura && db > dist(vai, this.bola) + (mexe ? Math.max(7, db * .4) : this.simples ? 2.5 : 5); // com a alavanca apertada, só troca se o outro estiver muito mais perto: o jogador não some do seu dedo
      if (!troca) S.cand = null; else { if (S.cand !== vai) { S.cand = vai; S.desde = this.relogio; } if (this.relogio - S.desde > (mexe ? .45 : .28) && this.relogio - (S.tt || 0) > (mexe ? 1.5 : this.simples ? .8 : 1)) { this.ctl[k] = vai; S.tt = this.relogio; S.cand = null; } } }
  }
  vmax(a, corre) { return (5.5 + a.at.vel * .028) * (.85 + .15 * a.cond / 100) * (corre ? 1.27 : 1) * (this.com === a ? (this.hum[a.lado] ? .9 : .86) + a.at.dri * .0009 : 1) * (this.hum[a.lado] ? 1 : this.niv.vel) * (a.finta > 0 ? 1.18 : 1) * this.imp(a, 'vel'); }
  ir(a, dx, dy, v, dt) { // acelera na direção pedida
    if (a.queda > 0) { dx = dy = 0; } const h = this.humano(a), ax = dx * v - a.vx, ay = dy * v - a.vy, m = Math.hypot(ax, ay), k = a.queda > 0 ? Math.min(1, 14 * dt / Math.max(.001, m)) : Math.min(1 - Math.exp(-dt * (h ? 11 : 7.5)), (h ? 42 : 32) * dt / Math.max(.001, m)); a.vx += ax * k; a.vy += ay * k; /* chega na velocidade em curva, sem arranque seco */ const s = Math.hypot(a.vx, a.vy); a.x = clamp(a.x + a.vx * dt, -2, 107); a.y = clamp(a.y + a.vy * dt, -2, 70); a.vel = s; a.passo += s * dt * 1.5;
    a.vira = s > (a.vira ? .7 : 1.5); const al = a.vira ? Math.atan2(a.vy, a.vx) : Math.atan2(this.bola.y - a.y, this.bola.x - a.x); let d = al - a.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!(a.acao === 'chuta' || a.acao === 'mergulha')) a.dir += clamp(d * (1 - Math.exp(-dt * (h ? 15 : 7.5))), -dt * (h ? 14 : 9), dt * (h ? 14 : 9)); a.cond = Math.max(35, a.cond - dt * this.ritmo * (.1 + (s / 8) * (s / 8) * .3) * (1.45 - a.at.res * .006) / this.imp(a, 'folego'));
  }
  ate(a, x, y, dt, corre, folga) { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d < (folga || .25)) return this.ir(a, 0, 0, 0, dt); const v = this.vmax(a, corre) * (this.fase === 'parada' ? 1.22 : 1); this.ir(a, dx / d, dy / d, Math.min(v, d * 3.4), dt); }
  encontro(a, zm) { const B = this.bola, v = this.vmax(a, true); zm = zm || 2; for (let t = 0; t <= 3; t += .12) { const k = B.z > .1 ? t : (1 - Math.exp(-this.gr.atr * t)) / this.gr.atr, x = B.x + B.vx * k, y = B.y + B.vy * k; if (Math.hypot(x - a.x, y - a.y) <= v * t + .6) { const z = B.z > .1 ? B.z + B.vz * t - G * t * t / 2 : 0; if (z < zm) return { x, y, t }; } } const k = 1 / this.gr.atr; return { x: B.x + B.vx * k * .85, y: B.y + B.vy * k * .85, t: 3 + dist(a, B) / v }; }
  mover(dt, ctr) {
    const B = this.bola, com = this.com, dono = com ? com.lado : this.passe ? this.passe.de.lado : this.posse;
    for (const L of ['CASA', 'FORA']) {
      const T = this.T[L], s = L === 'CASA' ? 1 : -1, tem = dono === L, bu = this.u(L, B.x), bv = this.v(L, B.y), lim = this.linha(L), deQuem = new Map(this.chaves(L).filter(k => this.ctl[k]).map(k => [this.ctl[k], k])), meus = [...deQuem.keys()], gk = this.goleiro(L), rivais = this.T[OUTRO[L]].campo;
      let pega = null, cobre = null, dupla = null, corta = null; const livre = a => a !== gk && a !== com && !meus.includes(a) && a.queda <= 0;
      if (!com) { const v = T.campo.filter(a => a !== gk && a.queda <= 0 && a.sem <= .1).map(a => ({ a, e: this.encontro(a) })).map(x => ({ ...x, q: x.e.t - (T.ia === x.a ? .25 : 0) })).sort((x, y) => x.q - y.q); if (this.passe && this.passe.para && this.passe.para.lado === L) pega = v.find(x => x.a === this.passe.para) || v[0]; else { pega = v[0]; const P = this.passe; if (P && !P.alto && P.de.lado !== L && v[1] && v[1].e.t < 1.1 && v[1].e.t < pega.e.t + .5 && !meus.includes(v[1].a)) corta = v[1]; } }
      else if (!tem) { const lg = x => dist(x, com) - (T.ia === x ? 1.6 : T.ib === x ? .8 : 0), v = T.campo.filter(livre).sort((x, y) => lg(x) - lg(y)), ajuda = (this.ajuda || {})[L] > this.relogio || this.autoDef === 2 && this.hum[L] && !this.trava; if (!meus.some(m => dist(m, com) <= 7) || ajuda) { pega = v[0] && { a: v[0] }; cobre = T.tatica.pressao >= 0 ? v[1] : null; } else cobre = v[0];
        const uc = this.u(L, com.x), nd = this.niv.dupla; if (cobre && (T.tatica.pressao > 0 && uc > 40 && dist(cobre, com) < 14 || !this.hum[L] && nd > 0 && uc > 60 - nd * 22 && dist(cobre, com) < 5 + nd * 6)) dupla = cobre; } // pressão alta (ou computador difícil): o segundo também vai apertar
      if (this.calmo[L] && !tem) { pega = null; cobre = dupla = corta = null; } // treino: o adversário só guarda posição
      T.ia = pega && pega.a; T.ib = cobre; T.ic = dupla; // quem já vai na bola continua indo: evita o vai e vem
      const F = this.postura(T, tem, bu, bv, dt); if (this.relogio - (T.tMov || 0) > .2) { for (const a of T.campo) a.alvo = null; T.tPlano = 0; } T.tMov = this.relogio; // depois de uma parada, cada um recomeça do lugar onde está
      if ((T.tPlano = (T.tPlano || 0) - dt) <= 0) { T.tPlano = .4; this.planoIA(T, L, F, pega, cobre, gk, meus, lim); } // marcação, apoio e infiltração mudam no tempo de reação, não a cada quadro
      for (const a of T.campo) {
        if (a === gk && !this.chute && (a.acao === 'mergulha' || a.acao === 'levanta' || a.acao === 'defende' && a.ta < .7)) { a.vx = a.vy = a.vel = 0; if (a.acao === 'levanta' && a.salto) a.y += a.salto.s * dt * 1.15; continue; } // no chão ou encaixando: primeiro levanta
        if (this.fase === 'jogo' && deQuem.has(a)) { const k = deQuem.get(a); this.guiar(a, ctr[k] || NULO, dt, pega, k); a.alvo = null; if (com && com.lado !== L && dist(a, com) < 2.3) this.feito('pressao', dt); continue; } if (a === com) { this.pensar(a, dt); continue; } if (a === gk) { this.agarrar(a, dt); continue; }
        if (a.acao === 'arremessa' && a.ta < .4) { a.vx = a.vy = a.vel = 0; continue; } // acabou de cobrar o lateral: os pés ficam no lugar
        if (corta && corta.a === a) { this.ate(a, corta.e.x, corta.e.y, dt, true, .15); a.alvo = null; continue; } // fecha a linha do passe
        if (pega && pega.a === a) { if (pega.e) this.ate(a, pega.e.x, pega.e.y, dt, true, .15); else this.apertar(a, com, T, L, dt); a.alvo = null; continue; }
        if (a.ensaio) { if (a.ensaio.ate > this.relogio && this.fase === 'jogo') { this.ate(a, a.ensaio.x, a.ensaio.y, dt, true, .3); a.alvo = null; continue; } a.ensaio = null; } // jogada ensaiada: corre para o pau combinado
        if (dupla === a && com) { this.apertar(a, com, T, L, dt); a.alvo = null; continue; }
        const [u, v] = this.lugarIA(a, T, L, F, lim, cobre, dt), x = s > 0 ? u : 105 - u, y = s > 0 ? v : 68 - v; this.irAlvo(a, clamp(x, 1, 104), clamp(y, 1, 67), dt);
      }
    }
    const v = [...this.P.values()]; for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) { const a = v[i], b = v[k], dx = b.x - a.x, dy = b.y - a.y, d = dx * dx + dy * dy; if (d < .72 && d > .0001) { const q = Math.sqrt(d), f = (.85 - q) / q, w = clamp(.5 + (b.at.for - a.at.for) * .007 + (b.protege ? .12 : 0) - (a.protege ? .12 : 0), .25, .75), fr = this.fase === 'jogo' && (a === com || b === com) && a.lado !== b.lado ? (w - .5) * dt * 9 : 0; a.x -= dx * f * w; a.y -= dy * f * w; b.x += dx * f * (1 - w); b.y += dy * f * (1 - w); if (fr > 0) { a.vx *= 1 - fr; a.vy *= 1 - fr; } else if (fr < 0) { b.vx *= 1 + fr; b.vy *= 1 + fr; } } } // ninguém atravessa ninguém; no ombro a ombro o mais forte ganha o espaço e o mais fraco perde o passo
  }
  // ---------- inteligência sem a bola: bloco por fase, marcação, cobertura, apoio e infiltração ----------
  postura(T, agora, bu, bv, dt) { // o time só muda de postura depois de um instante com (ou sem) a bola; a bola de referência anda suave, e ninguém dança junto com cada toque
    const F = T.F || (T.F = { tem: agora, w: agora ? 1 : 0, t: 0, u: bu, v: bv }); if (agora !== F.tem) { if ((F.t += dt) > (agora ? .3 : .18)) { F.tem = agora; F.t = 0; } } else F.t = 0;
    F.w += clamp((F.tem ? 1 : 0) - F.w, -dt * 2.4, dt * 2.4); const k = 1 - Math.exp(-dt * 1.7); F.u += (bu - F.u) * k; F.v += (bv - F.v) * k; return F;
  }
  lugarIA(a, T, L, F, lim, cobre, dt) { // onde ficar, em coordenadas do time (u para o gol rival): duas linhas compactas sem a bola, campo largo e profundo com ela
    const s = a.slot, w = F.w, ru = F.u, rv = F.v, tt = T.tatica, ment = tt.mentalidade || 0, ext = T.rapida === 'retranca' && ment < 0 ? -5 : T.rapida === 'ataque' && ment > 0 ? 5 : 0, ia = this.hum[L] ? 0 : (this.niv.pressa - .85) * 7, lD = clamp(ru - 27 + (tt.linha || 0) * 4 + ment * 2.5 + ext + ia, 11, 46), lA = clamp(ru - 33 + ment * 3 + ext * 1.2, 15, 60); // tática rápida (retranca ou ataque total) e o computador difícil marcando mais alto
    let u = (lD + (s[1] - 19) * .56) * (1 - w) + (lA + (s[1] - 19) * .82) * w, v = (34 + (s[2] - 34) * .7 + (rv - 34) * .42) * (1 - w) + (34 + (s[2] - 34) * 1.12 + (rv - 34) * .2) * w;
    if (a === cobre) { u = Math.max(4, Math.min(u, this.u(L, this.bola.x) - 6)); v = rv + (34 - rv) * .3; return [u, clamp(v, 2.5, 65.5)]; } // cobertura: atrás de quem aperta, fechando o meio
    if (w > .02) { // com a bola: laterais sobem pelo lado da bola, atacantes prendem a última linha, alguém infiltra
      let ua = u, va = v; if (s[0] === 'LAT' && (s[2] - 34) * (rv - 34) > 0 && ru > 48) ua += 11; if (s[0] === 'ATA' && ru > 40) ua = Math.max(ua, lim - 2.5); if (ru > 78 && s[0] === 'ATA') va = 34 + (va - 34) * .5;
      const ap = T.apo && T.apo.get(a); if (ap) { ua += (ap[0] - ua) * .85; va += (ap[1] - va) * .85; }
      if (a.corrida > 0) { a.corrida -= dt; ua = Math.max(ua + 14, lim - .6); va = 34 + (va - 34) * .6; } ua = Math.min(ua, a.corrida > 0 ? lim - .6 : lim - .7, 101);
      u += (ua - u) * w; v += (va - v) * w;
    }
    const r = w < .98 && T.mar && T.mar.get(a); if (r && this.P.has(r.id)) { // marcação: entre o atacante e o gol, sem quebrar a linha de trás
      const mu0 = this.u(L, r.x), mv0 = this.v(L, r.y), k = (mu0 < 62 ? .82 : .45) * (1 - w); let mu = mu0 - 1.7 - Math.min(2, Math.hypot(r.vx, r.vy) * .25); const mv = mv0 + (34 - mv0) * .12; if (s[0] === 'ZAG' || s[0] === 'LAT') mu = Math.min(mu, lD + 3.5); u += (mu - u) * k; v += (mv - v) * k;
    }
    return [clamp(u, 3, 101), clamp(v, 2.5, 65.5)];
  }
  irAlvo(a, x, y, dt) { // o alvo anda suave (sem tremer) e quem está perto só se ajeita andando
    const A = a.alvo || (a.alvo = { x: a.x, y: a.y }), dx = x - A.x, dy = y - A.y; if (dx * dx + dy * dy > .36) { const k = 1 - Math.exp(-dt * 2.6); A.x += dx * k; A.y += dy * k; }
    const d = Math.hypot(A.x - a.x, A.y - a.y); if (a.firme) { if (d > 2.6 || a.corrida > 0) a.firme = false; } else if (d < .7) a.firme = true; if (a.firme) return this.ir(a, 0, 0, 0, dt); // chegou: segura a posição até o lugar mudar de verdade
    a.trota = d > (a.trota ? 3.5 : 7) || a.corrida > 0; this.ate(a, A.x, A.y, dt, a.trota, .5);
  }
  planoIA(T, L, F, pega, cobre, gk, meus, lim) { // decisões com tempo de reação: quem marca quem, quem dá apoio e quem infiltra
    const R = OUTRO[L], riv = this.T[R].campo, com = this.com, pg = pega && pega.a, livres = T.campo.filter(a => a !== gk && a !== com && a !== pg && a !== cobre && !meus.includes(a));
    const mar = T.mar || new Map(); T.mar = new Map();
    if (!F.tem) { // os rivais mais perigosos ganham um marcador; quem já marcava continua no mesmo
      const perigo = r => this.u(L, r.x) + Math.abs(r.y - 34) * .35 - (r.corrida > 0 ? 8 : 0), alvos = riv.filter(r => r !== com && r.slot[0] !== 'GOL' && this.u(L, r.x) < F.u + 12).sort((p, q) => perigo(p) - perigo(q)).slice(0, 6), usados = new Set();
      for (const r of alvos) { let m = null; for (const a of livres) { if (usados.has(a)) continue; const c = dist(a, r) - (mar.get(a) === r ? 5 : 0) + (a.slot[0] === 'ATA' ? 12 : a.slot[0] === 'MEI' && this.u(L, r.x) < 20 ? 3 : 0); if (c < 15 && (!m || c < m.c)) m = { a, c }; } if (m) { usados.add(m.a); T.mar.set(m.a, r); } }
    }
    const ap = T.apo || new Map(); T.apo = new Map();
    if (com && com.lado === L) { // apoio: os dois mais perto oferecem linha de passe livre, um de cada lado
      const cu = this.u(L, com.x), cv = this.v(L, com.y), viz = livres.filter(a => a.corrida <= 0).sort((p, q) => dist(p, com) - dist(q, com)).slice(0, 2), tomados = [];
      for (const a of viz) { const au = this.u(L, a.x), av = this.v(L, a.y), velho = ap.get(a); let m = null;
        for (const k of [-2.4, -1.5, -.75, 0, .75, 1.5, 2.4]) for (const r0 of [9, 14]) { const pu = cu + Math.cos(k) * r0, pv = cv + Math.sin(k) * r0; if (pv < 3 || pv > 65 || pu < 6 || pu > lim - .8) continue; if (tomados.some(t => Math.hypot(t[0] - pu, t[1] - pv) < 7)) continue;
          const px = L === 'CASA' ? pu : 105 - pu, py = L === 'CASA' ? pv : 68 - pv; let livre = 7, fecha = 0; for (const r of riv) { livre = Math.min(livre, Math.hypot(r.x - px, r.y - py)); const dx = px - com.x, dy = py - com.y, q = dx * dx + dy * dy || 1, t = ((r.x - com.x) * dx + (r.y - com.y) * dy) / q; if (t > .1 && t < .95) fecha = Math.max(fecha, clamp(1 - (Math.hypot(com.x + dx * t - r.x, com.y + dy * t - r.y) - .7) / 1.8, 0, 1)); }
          const n = livre * .5 + (1 - fecha) * 2.2 + (pu - cu) * .05 - Math.hypot(pu - au, pv - av) * .07 + (velho && Math.hypot(velho[0] - pu, velho[1] - pv) < 3 ? .8 : 0); if (!m || n > m.n) m = { n, p: [pu, pv] }; }
        if (m) { T.apo.set(a, m.p); tomados.push(m.p); } }
      if ((T.cdCorrida = (T.cdCorrida || 0) - .4) <= 0 && cu > 32 && (this.perto(com) || { d: 9 }).d > 2.4 && !T.campo.some(a => a.corrida > 0)) { // infiltração: um só corre nas costas da defesa, quando quem tem a bola pode levantar a cabeça
        const c = livres.filter(a => (a.slot[0] === 'ATA' || a.slot[0] === 'MEI' && a.slot[1] > 44 || a.slot[0] === 'LAT' && cu > 58) && this.u(L, a.x) > cu - 8 && lim - this.u(L, a.x) < 14).sort((p, q) => this.perto(q).d - this.perto(p).d)[0]; if (c && this.rng() < (this.hum[L] ? .5 : this.niv.corre) * (T.rapida === 'retranca' ? .4 : 1)) { c.corrida = 2.4; T.cdCorrida = T.rapida === 'ataque' ? 1.6 : T.rapida === 'retranca' ? 6 : 3; } } // ataque total: mais gente correndo nas costas da defesa
    }
  }
  apertar(a, c, T, L, dt) { // quem aperta: fica entre o rival e o gol, acompanha e escolhe a hora do bote; carrinho quando ele escapa e falta tática no contra-ataque
    const og = { x: L === 'CASA' ? 0 : 105, y: 34 }, d = dist(a, c), dg = Math.hypot(og.x - c.x, og.y - c.y) || 1, longe = d > 5 ? .5 : this.hum[L] ? 1.5 : 1.2; this.ate(a, c.x + (og.x - c.x) / dg * longe + c.vx * .3, c.y + (og.y - c.y) / dg * longe + c.vy * .3, dt, d > 2.5 || T.tatica.pressao > 0, .1);
    if ((a.tBote = (a.tBote || 0) - dt) > 0 || a.cd > 0 || a.queda > 0 || c.slot[0] === 'GOL') return; a.tBote = .22 + this.rng() * .12; // decide uns quatro vezes por segundo, não a cada quadro
    const batido = this.u(L, a.x) > this.u(L, c.x) + .3, corre = Math.hypot(c.vx, c.vy), uc = this.u(c.lado, c.x), area = this.u(L, c.x) < 17.5 && Math.abs(c.y - 34) < 21, f = this.hum[L] ? .75 : this.niv.bote;
    if (batido && d < 2.1 && corre > 4.2 && uc > 28 && uc < 80 && !area && (T.cdFalta || 0) < this.relogio) { // contra-ataque perigoso e o marcador ficou para trás: falta para parar o lance
      const atras = T.campo.filter(b => b.slot[0] !== 'GOL' && b !== a && this.u(L, b.x) < this.u(L, c.x) - 1).length; if (atras <= 2 && this.rng() < (a.am ? .08 : .45) * (this.hum[L] ? .7 : 1)) { T.cdFalta = this.relogio + 30; return this.falta(a, c, false, true); } }
    if (d > 1.3 && d < 2.3 && corre > 4 && !area && this.rng() < (.03 + a.at.des * .0006) * (batido ? 1.4 : .7) * f) return this.bote(a, true); // carrinho em quem está escapando
    if (d < 1.6) { const costas = difAng(c.dir, Math.atan2(og.y - c.y, og.x - c.x)) > 1.6, p = .42 + (costas ? .15 : 0) - (this.relogio - (c.tDom || -9) < .5 ? .25 : 0); if (this.rng() < p * f) this.bote(a, false); } // bote quando ele está de costas ou a bola se afasta do pé
  }
  // ---------- impulsos: itens que melhoram o time (ou só o seu jogador, na carreira de jogador) por um tempo ----------
  imp(a, k) { const v = this.impulsos; if (!a) return 1; let f = this.emb ? this.emb.fator(a.lado, k) : 1; if (!v || !v.length) return f; for (const x of v) if (x.L === a.lado && (!x.id || x.id === a.id) && x.fim > this.relogio) f *= x.mods[k] || 1; return f; }
  usarImpulso(k, it) { // chega pelos comandos (c.imp), do próprio aparelho ou do amigo na sala; cada pedido vale uma vez só
    if (!it || !it.n || !this.hum[ladoDe(k)]) return null; const V = this.impVisto = this.impVisto || {}; if (V[k] === it.n) return null; V[k] = it.n;
    const mods = {}; for (const m of ['vel', 'chute', 'passe', 'drible', 'folego', 'defesa']) mods[m] = clamp(+(it.mods || {})[m] || 1, 1, 1.3);
    const L = ladoDe(k), X = this.trava ? this.presos.find(p => p.k === k) : null, dur = clamp(+it.dur || 60, 5, 600), x = { n: it.n, k, L, id: X ? X.id : null, nome: String(it.nome || 'Impulso').slice(0, 40), icone: String(it.icone || '⚡').slice(0, 4), dur, fim: this.relogio + dur, mods };
    this.impulsos = (this.impulsos || []).filter(y => y.fim > this.relogio).concat(x); return x;
  }
  ativos(L) { return (this.impulsos || []).filter(x => x.fim > this.relogio && (!L || x.L === L)); }
  // ---------- comandos de um toque só (tática rápida e jogada ensaiada): chegam junto com os botões, do aparelho ou do amigo na sala; cada um vale uma vez ----------
  comando(k, x) { if (!x || !x.n || this.cmdVisto[k] === x.n) return null; this.cmdVisto[k] = x.n; const L = ladoDe(k); if (!this.hum[L]) return null; if (x.t === 'tat') return this.trava ? null : this.taticaRapida(L, x.v); if (x.t === 'ens') return this.ensaio(L, x.v); return null; }
  feito(k, n) { this.feitos[k] = (this.feitos[k] || 0) + (n === undefined ? 1 : n); } // o que a pessoa já fez (o treino confere os passos por aqui)
  taticaRapida(L, k) { // sem pausar: postura, pressão alta e linha de impedimento mexem na hora no jeito de o time jogar
    const T = this.T[L]; if (!T) return null; const t = T.tatica; let txt;
    if (k === 'retranca') { t.mentalidade = -1; T.rapida = k; txt = 'fecha a casinha: retranca'; } else if (k === 'equilibrado') { t.mentalidade = 0; T.rapida = null; txt = 'volta ao equilíbrio'; } else if (k === 'ataque') { t.mentalidade = 1; T.rapida = k; txt = 'vai para o ataque total'; }
    else if (k === 'pressao') { t.pressao = t.pressao > 0 ? 0 : 1; txt = t.pressao > 0 ? 'sobe a pressão no campo todo' : 'tira a pressão alta'; } else if (k === 'linha') { t.linha = t.linha > 0 ? 0 : 1; txt = t.linha > 0 ? 'adianta a linha para deixar o rival impedido' : 'recua a linha de defesa'; } else return null;
    this.ultTatica = { L, k, txt, t: this.relogio, pressao: t.pressao > 0, linha: t.linha > 0, postura: T.rapida || 'equilibrado' }; this.ev('TATICA', L, null, { texto: txt, tatica: k, mudou: { mentalidade: t.mentalidade, pressao: t.pressao, linha: t.linha }, relevancia: 5 }); return this.ultTatica;
  }
  ensaio(L, tipo) { // jogada ensaiada de escanteio, escolhida antes da cobrança: muda onde a bola vai cair e de onde os atacantes saem
    const D = this.pd, E = ENSAIOS[tipo]; if (this.fase !== 'parada' || !D || D.tipo !== 'ESCANTEIO' || D.time !== L || D.carga || !E) return false; D.ensaio = tipo; D.tEns = D.t;
    if (E.alvo) { const B = this.bola, cv = this.v(L, B.y) < 34 ? -1 : 1, v = 34 + cv * E.alvo[1]; D.alvo = { x: L === 'CASA' ? E.alvo[0] : 105 - E.alvo[0], y: L === 'CASA' ? v : 68 - v }; D.baixo = !!E.baixo; D.ideal = this.idealCruz(dist(D.alvo, B), D.baixo); }
    for (const a of this.P.values()) if (D.alvos.has(a)) D.alvos.set(a, this.lugar(a, 'ESCANTEIO', L)); return true; // os marcadores acompanham os atacantes
  }
  correrEnsaio(D) { // na hora do cruzamento, os da área saem correndo para onde a jogada manda
    const E = D && ENSAIOS[D.ensaio]; if (!E || !E.vai || !D.area) return; const L = D.time, cv = this.v(L, this.bola.y) < 34 ? -1 : 1;
    D.area.forEach((a, k) => { const p = E.vai[k]; if (!p || !this.P.has(a.id)) return; const v = 34 + cv * p[1]; a.ensaio = { x: L === 'CASA' ? p[0] : 105 - p[0], y: L === 'CASA' ? v : 68 - v, ate: this.relogio + 1.9 }; });
  }
  // ---------- companheiros pedem a bola: no pé, na frente, lança, cruza ou tabela (no máximo dois balões por vez) ----------
  pedidos(dt) {
    if ((this.tPede = (this.tPede || 0) - dt) > 0) return; this.tPede = .35; const com = this.com, L = com && com.lado, vale = com && this.fase === 'jogo' && this.hum[L] && com.slot[0] !== 'GOL';
    for (const a of this.P.values()) if (a.pede && (!vale || a.lado !== L || a === com || this.relogio > a.pedeAte)) { a.pede = null; }
    if (!vale) return; const u = this.u(L, com.x), lim = this.linha(L), ala = u > 66 && Math.abs(com.y - 34) > 15, vem = this.ultPasse && this.ultPasse.para === com && this.relogio - (com.tDom || -9) < 2.2 ? this.ultPasse.de : null, cand = [];
    for (const a of this.T[L].campo) {
      if (a === com || a.slot[0] === 'GOL' || a.queda > 0 || this.humano(a)) continue; const ua = this.u(L, a.x), d = dist(a, com), livre = this.perto(a).d, s = L === 'CASA' ? 1 : -1, frente = a.vx * s; if (d < 5 || d > 50) continue; let t = null, p = 0;
      if (ala && ua > 86 && Math.abs(a.y - 34) < 11 && livre > 1.6) { t = 'cruza'; p = 3 + livre * .3; }
      else if (vem === a && d < 22 && livre > 2) { t = 'tabela'; p = 2.6; }
      else if ((a.corrida > 0 || frente > 4.5) && ua > u + 5 && ua > lim - 8 && ua < lim + 1.5 && livre > 1.4) { t = 'frente'; p = 2.4 + frente * .1; }
      else if (d > 28 && ua > u + 12 && livre > 5 && this.fechada(com, a) > .3) { t = 'lanca'; p = 1.4 + livre * .1; }
      else if (livre > 3.6 && d < 26 && a.vel < 3.5 && this.fechada(com, a) < .35) { t = 'pe'; p = 1 + livre * .12 + (ua - u) * .03; }
      if (t) cand.push({ a, t, p: p + (a.pede === t ? .8 : 0) }); // quem já pedia continua pedindo: os balões não piscam
    }
    cand.sort((x, y) => y.p - x.p); const v = cand.slice(0, 2); for (const a of this.T[L].campo) if (a.pede && !v.some(x => x.a === a) && this.relogio > a.pedeAte - .9) a.pede = null;
    for (const { a, t } of v) { if (a.pede !== t) { a.pede = t; a.pedeDe = this.relogio; } a.pedeAte = this.relogio + 1.4; }
    const n = this.T[L].campo.filter(a => a.pede); if (n.length > 2) n.sort((x, y) => y.pedeDe - x.pedeDe).slice(2).forEach(a => { a.pede = null; });
  }
  jeitoPedido(a, b, dir) { // o passe assistido sai do jeito que o colega pediu; devolve false para seguir o passe de sempre
    if (!b || !b.pede || b.lado !== a.lado) return false; const d = dist(a, b);
    if (b.pede === 'frente') { this.enfiar(a, b, dir); return true; }
    if ((b.pede === 'lanca' || b.pede === 'cruza') && d > 12) { this.passar(a, b, true, dir); return true; }
    if (b.pede === 'pe' || b.pede === 'tabela') { this.passar(a, b, false, dir, 1, 0, this.fechada(a, b) > .15); return true; } return false;
  }
  pesC(c, L) { // controle no estilo PES: ✕ passe, ○ cruza, ▢ chuta, △ enfia, R1 corre, L1 troca; sem a bola, ✕ pressiona, ○ dá carrinho, ▢ chama um colega e △ faz o goleiro sair
    if (c.pesFeito) return c; // a tela chama atualizar várias vezes por quadro com o mesmo comando: converter de novo trocava L1 por carrinho
    const tem = this.com ? this.com.lado === L : this.fase === 'parada' && this.pd ? this.pd.time === L : !!(this.passe && this.passe.de.lado === L); if (tem) return { ...c, troca: false, pesFeito: true };
    return { ...c, chute: c.lanca, lanca: c.troca, ajuda: c.chute, saida: c.enfia, enfia: false, drible: false, pesFeito: true };
  }
  gesto(L, c, k) { // toques na tela do celular, que chegam junto com os botões: tocar no colega passa, segurar e soltar passa por cima, arrastar para o gol chuta; sem a bola, o toque manda pressionar
    const g = c.gesto, S = this.seg[k] || (this.seg[k] = {}); if (!g || !g.n || S.gn === g.n) return; if (S.gv !== g.n) { S.gv = g.n; S.g0 = this.relogio; } const feito = () => { S.gn = g.n; }; if (this.relogio - S.g0 > .6) return feito(); // toque velho não vale mais
    if (this.fase !== 'jogo' && this.fase !== 'parada') return; const a = this.ctl[k]; if (!a || !this.P.has(a.id)) return;
    const b = g.id !== null && g.id !== undefined ? this.P.get(g.id) || null : null, colega = b && b.lado === L && b !== a ? b : null, pt = Number.isFinite(g.px) && Number.isFinite(g.py) ? { x: clamp(g.px, 1, 104), y: clamp(g.py, 1, 67) } : null;
    if (this.fase === 'parada') { // cobrança: o toque também vale para quem bate
      const D = this.pd, B = this.bola; if (g.t === 'm') return feito(); if (D.quem !== a || D.time !== L || !this.meu(a) || D.carga) return feito(); if (D.t < D.pronto || Math.hypot(a.x - B.x, a.y - B.y) > 1.5) return;
      const gm = Math.hypot(g.dx, g.dy) || 1, gx = g.dx / gm, gy = g.dy / gm, gf = clamp(+g.f || 0, 0, 1);
      if (D.modo === 'pen') { if (g.t !== 'c') return feito(); const yc = Math.abs(gx) > .1 ? B.y + (this.gol(L).x - B.x) * gy / gx : 34; this.baterPen(a, .35 + gf * .5, { y: clamp((yc - 34) / 3.66, -1.08, 1.08), z: .3 + gf * 1.5 }); } // pênalti no toque: arraste para o canto; arrasto longo e rápido sobe a bola
      else if (D.modo === 'cruza') { if (colega && g.t !== 'c' && dist(colega, a) < 16) this.passar(a, colega, false); else { const p = g.t === 'c' ? { x: B.x + gx * (12 + gf * 26), y: B.y + gy * (12 + gf * 26) } : colega || pt; if (!p) return feito(); D.alvo = { x: p.x, y: p.y }; this.prenderAlvo(D); this.cruzar(a, D, this.idealCruz(dist(D.alvo, B), g.t === 'a'), g.t === 'c' ? clamp(+g.e || 0, -1, 1) * .8 : 0, g.t === 'a'); } } // tocar na área cruza para lá; no colega perto, cobrança curta
      else if (g.t === 'c' && D.modo === 'direta') { const gx = this.gol(L).x, m = Math.hypot(g.dx, g.dy) || 1, dx = g.dx / m, dy = g.dy / m, yc = Math.abs(dx) > .1 ? B.y + (gx - B.x) * dy / dx : 34; this.cobrarFalta(a, .5 + clamp(g.f, 0, 1) * .35, { y: clamp((yc - 34) / 3.66, -1.3, 1.3), z: 1.4 }, clamp(g.e || 0, -1, 1) * (L === 'CASA' ? -1 : 1)); }
      else this.tocar(a, g, colega, pt); a.sem = .9; this.posse = L; return feito();
    }
    const tem = this.com === a, vem = !this.com && this.passe && this.passe.de.lado === L && this.passe.para === a;
    if (tem && g.t !== 'm') { this.tocar(a, g, colega, pt); return feito(); }
    if (vem && g.t !== 'm') return; // a bola vem para ele: o toque sai de primeira, assim que ela chegar
    if (!tem) this.pressionar(L, k, a, b, pt); return feito();
  }
  tocar(a, g, colega, pt) { // com a bola: passe rasteiro (toque), por cima (segurar) ou chute (arrastar)
    const L = a.lado, f = clamp(+g.f || 0, 0, 1); if (g.t === 'c') return this.chuteGesto(a, g, f);
    const dir = colega ? Math.atan2(colega.y - a.y, colega.x - a.x) : pt ? Math.atan2(pt.y - a.y, pt.x - a.x) : a.dir, dd = pt ? clamp(Math.hypot(pt.x - a.x, pt.y - a.y), 6, 50) : 0, alto = g.t === 'a';
    this.passar(a, colega, alto, dir, alto ? 1.35 - f * .6 : 1, dd); this.tabela(a);
  }
  chuteGesto(a, g, f) { // arrasto: perto do gol e na direção dele, chute com força do arrasto e efeito da curva; para outro lado, vira passe longo
    const L = a.lado, s = L === 'CASA' ? 1 : -1, gx = this.gol(L).x, m = Math.hypot(g.dx, g.dy) || 1, dx = g.dx / m, dy = g.dy / m, dir = Math.atan2(dy, dx), d = Math.hypot(gx - a.x, 34 - a.y);
    const paraGol = dx * s > .2 && difAng(dir, Math.atan2(34 - a.y, gx - a.x)) < 1 && this.u(L, a.x) >= 50 && a.slot[0] !== 'GOL';
    if (!paraGol) { const alto = f > .45; this.passar(a, this.alvoPasse(a, dir, alto), alto, dir); return this.tabela(a); }
    const yc = a.y + (gx - a.x) * dy / dx; this.noPonto(a, f); this.chutar(a, .36 + f * .58, clamp((yc - 34) / 3, -1, 1));
    const c = this.chute, e = clamp(+g.e || 0, -1, 1); if (c && Math.abs(e) > .05) { const off = -e * s * clamp(d * .11, 1.2, 3.4); this.bola.vy -= off / c.T; c.cy = 2 * off / (c.T * c.T); c.curva = e; } // sai para o lado da curva e volta para o canto
  }
  pressionar(L, k, a, b, pt) { // sem a bola: quem está mais perto do toque vira o seu jogador e vai apertar quem está com ela
    const S = this.seg[k], p = b || pt; if (!p) return; const rival = this.com && this.com.lado !== L ? this.com : null;
    if (!this.trava) { const so = this.pil[L].length < 2, livre = x => so || !this.pil[L].some(q => q !== k && this.ctl[q] === x), v = this.T[L].campo.filter(x => x.slot[0] !== 'GOL' && x.queda <= 0 && livre(x)), n = b && b.lado === L && b.slot[0] !== 'GOL' && livre(b) ? b : v.sort((x, y) => dist(x, p) - dist(y, p))[0]; if (n && n !== a) { this.ctl[k] = n; this.vez[L] = k; S.tt = this.relogio; S.cand = null; } }
    if (rival || !this.com && this.passe && this.passe.de.lado !== L) S.pressa = this.relogio + 1.6;
  }
  perseguir(a, dt) { // sem a bola e com a pressão apertada: corta o passe se der tempo; senão, corre para chegar junto de quem vai receber
    const P = this.passe, B = this.bola, e = this.encontro(a), r = P && P.para && P.para.lado !== a.lado && this.P.has(P.para.id) ? P.para : null, vb = Math.hypot(B.vx, B.vy) || 1;
    if (r && e.t > dist(B, r) / vb + .2) { const g = this.gol(OUTRO[a.lado]), dg = Math.hypot(g.x - r.x, g.y - r.y) || 1; return this.ate(a, r.x + (g.x - r.x) / dg * 1.1, r.y + (g.y - r.y) / dg * 1.1, dt, true, .1); }
    this.ate(a, e.x, e.y, dt, true, .1);
  }
  guiar(a, c, dt, pega, pk) { // comandos da pessoa
    if (this.com === a && !c.passe && !c.chute && Math.hypot(c.x, c.y) <= .25) this.proteger(a, dt); else a.protege = 0;
    const S0 = this.seg[pk]; if (S0 && S0.pressa > this.relogio && (this.com ? this.com.lado !== a.lado : !!this.passe && this.passe.de.lado !== a.lado) && Math.hypot(c.x, c.y) <= .25) c = this.dls || c.pes ? { ...c, passe: true } : this.simples ? c : { ...c, drible: true }; // pressão pedida por toque na tela
    if (this.dls || c.pes) return this.guiarDls(a, c, dt, pega, pk);
    if (this.simples) return this.guiarSimples(a, c, dt, pega, pk);
    const L = a.lado, an = this.ant[pk], m = Math.hypot(c.x, c.y), tem = this.com === a, dir = m > .25 ? Math.atan2(c.y, c.x) : a.dir;
    if (!tem && !this.com && this.passe && this.passe.para === a && this.passe.de.lado === L) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .15); } else if (m > .25) this.ir(a, c.x / Math.max(1, m), c.y / Math.max(1, m), this.vmax(a, c.correr && a.cond > 40), dt); else if (!this.com && pega && pega.a === a) this.ate(a, pega.e.x, pega.e.y, dt, true, .15); else if (!tem && !this.com && this.passe && this.passe.para === a) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .15); } else if (!tem && !this.com && c.drible && this.passe && this.passe.de.lado !== L) this.perseguir(a, dt); else if (this.autoDef === 2 && this.com && this.com.lado !== L) { const k = this.com, g = this.gol(OUTRO[L]), d = Math.hypot(g.x - k.x, g.y - k.y) || 1; this.ate(a, k.x + (g.x - k.x) / d * 1.2, k.y + (g.y - k.y) / d * 1.2, dt, true, .1); } else this.ir(a, 0, 0, 0, dt);
    if (tem) {
      if (an.solto && !c.chute) an.solto = false; if (c.chute && !an.solto) { this.carga[pk] = Math.min(1, this.carga[pk] + dt * 1.25); } else if (this.carga[pk] > 0) { const f = this.carga[pk]; this.carga[pk] = 0; this.noPonto(a, f); this.chutePessoa(a, c, f, dir); } else if (c.passe && !an.passe) { const b = this.alvoPasse(a, dir, false); if (!this.jeitoPedido(a, b, dir)) this.passar(a, b, false, dir); } else if (c.enfia && !an.enfia) this.enfiar(a, this.alvoPasse(a, dir, true), dir); else if (c.drible && !an.drible) this.driblar(a, dir); else if (c.lanca && !an.lanca) this.passar(a, this.alvoPasse(a, dir, true), true, dir); else if (a.slot[0] === 'GOL' && (a.dec -= dt) < -4) this.pensar(a, dt, true);
    } else {
      this.carga[pk] = 0; const vem = !this.com && this.passe && this.passe.de.lado === L; if (vem) { for (const k of ['passe', 'chute', 'enfia']) if (c[k] && !an[k]) this.guarda[pk] = { tipo: k, t: this.relogio }; } else { if (c.chute && a.cd <= 0) this.bote(a, false); if (c.lanca && !an.lanca) this.bote(a, true); }
      if (c.drible && this.com && this.com.lado !== L && m <= .25) { const g = { x: L === 'CASA' ? 0 : 105, y: 34 }, d = Math.hypot(g.x - this.com.x, g.y - this.com.y) || 1; this.ate(a, this.com.x + (g.x - this.com.x) / d * 2.1, this.com.y + (g.y - this.com.y) / d * 2.1, dt, true, .1); } // cercar: fica entre o rival e o gol
    }
    for (const k of ['passe', 'lanca', 'enfia', 'drible', 'chute']) an[k] = c[k];
  }
  guiarDls(a, c, dt, pega, pk) { // três botões. Com a bola: J passa (segurar enfia), K chuta (segurar dá força), L cruza ou lança. Sem a bola: J pressiona, K dá carrinho, L troca
    const L = a.lado, an = this.ant[pk], S = this.seg[pk], m = Math.min(1, Math.hypot(c.x, c.y)), tem = this.com === a, dir = m > .2 ? Math.atan2(c.y, c.x) : a.dir, A = c.passe && !an.passe, Bb = c.chute && !an.chute, Cc = c.lanca && !an.lanca, rival = this.com && this.com.lado !== L ? this.com : null;
    const livre = v => this.ir(a, Math.cos(dir), Math.sin(dir), v, dt), sp = c.pes ? !!c.correr && m > .2 : m > .75 || !!c.correr && m > .2, corre = this.vmax(a, sp && a.cond > 36) * (sp || c.pes && m > .75 ? 1 : .35 + m * .75);
    if (c.ajuda) (this.ajuda = this.ajuda || {})[L] = this.relogio + .3; if (c.saida) (this.saida = this.saida || {})[L] = this.relogio + .4;
    if (tem) { // conduz: a curva fechada perde um pouco de velocidade, como no corpo de verdade
      if (m > .2) livre(corre * (a.vel > 4 ? 1 - .2 * difAng(dir, a.dir) / Math.PI : 1) * (S.carga ? .82 : 1)); else this.ir(a, 0, 0, 0, dt);
    } else if (rival) { // marca: com J corre atrás sozinho; só com a direção, o jogo ajuda a fechar em cima de quem está com a bola
      const g = this.gol(OUTRO[L]), d = dist(a, rival), dg = Math.hypot(g.x - rival.x, g.y - rival.y) || 1, t = clamp(d / 9, .1, .7), fx = rival.x + rival.vx * t + (g.x - rival.x) / dg * .7, fy = rival.y + rival.vy * t + (g.y - rival.y) / dg * .7, af = Math.atan2(fy - a.y, fx - a.x);
      if (c.enfia) (this.ajuda = this.ajuda || {})[L] = this.relogio + .3; // dupla: o companheiro mais perto também aperta
      if (c.drible && m <= .2) { const k = Math.min(2.4, d * .5); this.ate(a, rival.x + (g.x - rival.x) / dg * k, rival.y + (g.y - rival.y) / dg * k, dt, true, .1); } // marcar: fica entre o rival e o gol, sem dar o bote
      else if (c.passe || m <= .2 && d < [0, 10, 40][this.autoDef] || m > .2 && d < 9 && difAng(dir, af) < .95) this.ate(a, fx, fy, dt, true, .05); else if (m > .2) livre(corre); else this.ir(a, 0, 0, 0, dt);
    } else if (!this.com && (c.passe || c.drible && m <= .2) && (this.passe ? this.passe.de.lado !== L : !(pega && pega.a === a))) { this.perseguir(a, dt); // pressão segurada com o rival tocando a bola (ou ela solta): não para no meio do caminho
    } else if (!this.com && this.passe && this.passe.para === a) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .1); // o passe é para ele: vai buscar, sem fugir da bola
    } else if (!this.com && pega && (pega.a === a || pega.e && m > .2 && difAng(dir, Math.atan2(this.bola.y - a.y, this.bola.x - a.x)) < 1.2)) { const e = this.encontro(a); if (m > .2 && difAng(dir, Math.atan2(e.y - a.y, e.x - a.x)) > 2.2) livre(corre); else this.ate(a, e.x, e.y, dt, true, .1); // bola solta
    } else if (m > .2) livre(corre); else this.ir(a, 0, 0, 0, dt);
    if (tem) {
      const R = this.perto(a), gol = a.slot[0] === 'GOL'; if (an.solto && !c.chute) an.solto = false; if (A) S.a = this.relogio;
      if (S.a !== undefined && c.passe && this.relogio - S.a > .3) { /* segurar o J enfia; um toque normal no celular (até 0,3 s) é passe no pé */ S.a = undefined; const b = this.alvoPasse(a, dir, true); if (b) { this.enfiar(a, b, dir); } else this.passeFacil(a, dir); this.tabela(a); }
      else if (S.a !== undefined && !c.passe) { S.a = undefined; this.passeFacil(a, dir); this.tabela(a); }
      else if (c.enfia && !an.enfia && !gol) { const b = this.alvoPasse(a, dir, true); if (b) this.enfiar(a, b, dir); else this.passeFacil(a, dir); this.tabela(a); }
      else if (Cc) { if (gol) this.lancarFacil(a, dir); else this.passar(a, this.alvoPasse(a, dir, true), true, dir); this.tabela(a); }
      else if (c.chute && !an.solto) { S.carga = true; this.carga[pk] = Math.min(1, this.carga[pk] + dt * 1.6); if (this.carga[pk] >= 1) { S.carga = false; an.solto = true; this.carga[pk] = 0; this.soltarDls(a, c, 1, dir); } }
      else if (S.carga) { const f = this.carga[pk]; S.carga = false; this.carga[pk] = 0; this.noPonto(a, f); this.soltarDls(a, c, f, dir); }
      else if (c.drible && !an.drible) this.driblar(a, dir); else if (gol && (a.dec -= dt) < -3) this.pensar(a, dt, true);
      else if (m > .6 && R && R.d < 2.1 && a.cdFinta <= 0 && this.rng() < dt * 3) { const p = Math.atan2(R.a.y - a.y, R.a.x - a.x); if (difAng(p, dir) < 1.1) this.driblar(a, dir + (difAng(p, dir + .5) > difAng(p, dir - .5) ? .5 : -.5)); }
    } else {
      S.a = undefined; S.carga = false; this.carga[pk] = 0; const vem = !this.com && this.passe && this.passe.de.lado === L; if (vem) { if (Bb) this.guarda[pk] = { tipo: 'chute', t: this.relogio }; else if (A) this.guarda[pk] = { tipo: 'passe', t: this.relogio }; }
      else if (rival) { const d = dist(a, rival); if (Bb) this.bote(a, true); else if (d < 1.55 && a.cd <= 0 && !c.drible && (this.autoDef > 0 || c.passe)) { this.bote(a, false); a.cd = Math.max(a.cd, c.passe ? .75 : 1.15); } }
    }
    for (const k of ['passe', 'lanca', 'enfia', 'drible', 'chute']) an[k] = c[k];
  }
  tabela(a) { if (a.slot[0] !== 'GOL' && a.slot[0] !== 'ZAG') a.corrida = Math.max(a.corrida, 1.8); } // quem passou sai correndo para receber de volta
  longeDemais(a, u) { const v = this.u(a.lado, a.x); return v < (this.golVazio(a.lado) ? 34 : u) || a.slot[0] === 'GOL' && v < 70; } // de tão longe o chute vira lançamento, a não ser com o gol vazio
  soltarDls(a, c, f, dir) { // chute com força e canto escolhidos; longe do gol, vira lançamento
    const L = a.lado, g = this.goleiro(OUTRO[L]); if (this.longeDemais(a, 62)) return this.lancarFacil(a, dir); const mira = Math.abs(c.y) > .3 ? Math.sign(c.y) * .88 : g ? (g.y > 34 ? -.84 : .84) : 0; this.chutar(a, .42 + Math.min(.95, f + .12) * .46, mira);
  }
  guiarSimples(a, c, dt, pega, pk) { // só mover, passe e chute: corrida, drible, força, canto e desarme saem sozinhos
    const L = a.lado, an = this.ant[pk], s = L === 'CASA' ? 1 : -1, m = Math.hypot(c.x, c.y), tem = this.com === a, dir = m > .25 ? Math.atan2(c.y, c.x) : tem ? (s > 0 ? 0 : Math.PI) : a.dir, passe = c.passe && !an.passe, chute = c.chute && !an.chute; this.carga[pk] = 0;
    if (!tem && !this.com && this.passe && this.passe.para === a) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .15); } /* o passe é para ele: vai ao encontro da bola, mesmo com a alavanca para outro lado */ else if (m > .25) this.ir(a, c.x / Math.max(1, m), c.y / Math.max(1, m), this.vmax(a, a.cond > 38) * (tem ? .95 : 1), dt); else if (!tem && this.com && this.com.lado !== L && this.autoDef > 0) { const k = this.com, g = { x: s > 0 ? 0 : 105, y: 34 }, d = Math.hypot(g.x - k.x, g.y - k.y) || 1; this.ate(a, k.x + (g.x - k.x) / d * .9 + k.vx * .2, k.y + (g.y - k.y) / d * .9 + k.vy * .2, dt, true, .1); } else if (!tem && !this.com && pega && pega.a === a) this.ate(a, pega.e.x, pega.e.y, dt, true, .15); else if (!tem && !this.com && this.passe && this.passe.para === a) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .15); } else if (!tem && !this.com && this.passe && this.passe.de.lado !== L) this.perseguir(a, dt); else this.ir(a, 0, 0, 0, dt);
    if (tem) {
      const u = this.u(L, a.x), R = this.perto(a); if (an.solto && !c.chute) an.solto = false;
      if (chute && !an.solto) { if (this.longeDemais(a, 68)) this.lancarFacil(a, dir); else this.chuteFacil(a, c); } else if (passe) this.passeFacil(a, dir); else if (a.slot[0] === 'GOL' && (a.dec -= dt) < -2.5) this.pensar(a, dt, true);
      else if (m > .25 && R && R.d < 2 && a.cdFinta <= 0 && this.rng() < dt * 2.2 && difAng(Math.atan2(R.a.y - a.y, R.a.x - a.x), dir) < 1.1) this.driblar(a, dir + (difAng(Math.atan2(R.a.y - a.y, R.a.x - a.x), dir + .5) > difAng(Math.atan2(R.a.y - a.y, R.a.x - a.x), dir - .5) ? .55 : -.55));
    } else { const vem = !this.com && this.passe && this.passe.de.lado === L; if (vem) { if (chute) this.guarda[pk] = { tipo: 'chute', t: this.relogio }; else if (passe) this.guarda[pk] = { tipo: 'passe', t: this.relogio }; } else if (this.com && this.com.lado !== L) { const d = dist(a, this.com); if (chute) this.bote(a, d > 1.7); else if (d < 1.6 && a.cd <= 0 && this.autoDef > 0) { this.bote(a, false); a.cd = Math.max(a.cd, 1.5); } } }
    for (const k of ['passe', 'lanca', 'enfia', 'drible', 'chute']) an[k] = c[k];
  }
  chuteFacil(a, c) { // canto mais longe do goleiro, ou o que a pessoa apontar; força certa para a distância
    const g = this.goleiro(OUTRO[a.lado]), d = Math.hypot(this.gol(a.lado).x - a.x, 34 - a.y), mira = Math.abs(c.y) > .35 ? Math.sign(c.y) : g ? (g.y > 34 ? -1 : 1) : a.y > 34 ? -1 : 1; this.chutar(a, clamp(.52 + d * .009, .55, .78), mira * .86);
  }
  passeFacil(a, dir) { // na ponta, cruza; com alguém correndo na frente, enfia; senão, toca no mais livre para o lado apontado
    const L = a.lado, u = this.u(L, a.x); if (u > 84 && Math.abs(a.y - 34) > 13) { const b = this.alvoPasse(a, dir, true); if (b && this.u(L, b.x) > 84) return this.passar(a, b, true); }
    const b = this.alvoPasse(a, dir, false) || (this.melhorPasse(a) || {}).b; if (!b) return this.passar(a, null, false, dir); if (this.jeitoPedido(a, b, dir)) return; let corta = false; const d = dist(a, b); for (const r of this.T[OUTRO[L]].campo) { const t = clamp(((r.x - a.x) * (b.x - a.x) + (r.y - a.y) * (b.y - a.y)) / (d * d || 1), 0, 1); if (t > .15 && t < .88 && Math.hypot(a.x + (b.x - a.x) * t - r.x, a.y + (b.y - a.y) * t - r.y) < 1.2) corta = true; }
    if (b.corrida > 0 && this.u(L, b.x) > u + 6 && !corta) return this.enfiar(a, b, dir); const alto = corta && d > 13 || d > 34; this.passar(a, b, alto, dir, 1, 0, !alto && (corta || this.fechada(a, b) > .2)); // linha apertada: o rasteiro sai mais firme
  }
  lancarFacil(a, dir) { const L = a.lado, v = this.T[L].campo.filter(b => b !== a && b.slot[0] !== 'GOL' && this.u(L, b.x) > this.u(L, a.x) + 14 && this.u(L, b.x) < this.linha(L)).sort((x, y) => this.perto(y).d - this.perto(x).d)[0]; this.passar(a, v || this.alvoPasse(a, dir, true), true, dir); }
  chutePessoa(a, c, f, dir) { if (this.dls) return this.soltarDls(a, c, f, dir); if (this.simples) return this.chuteFacil(a, c); const g = this.gol(a.lado); let mira; if (Math.abs(c.y) > .25) mira = clamp(c.y * 1.15, -1, 1) * .93; else { const y = a.y + Math.tan(clamp(a.lado === 'CASA' ? dir : Math.PI - dir, -1.2, 1.2)) * Math.abs(g.x - a.x); mira = clamp((y - 34) / 3, -.9, .9); } if (this.longeDemais(a, 55)) return this.passar(a, null, true, dir); this.chutar(a, .2 + f * .78, mira); }
  alvoPasse(a, dir, alto) {
    const L = a.lado, u = this.u(L, a.x), lim = this.linha(L), h = this.humano(a); let m = null; if (alto && u > 80 && Math.abs(a.y - 34) > 11) { const b = this.T[L].campo.filter(b => b !== a && this.u(L, b.x) > 86 && Math.abs(b.y - 34) < 14).sort((x, y) => Math.abs(this.u(L, x.x) - 96) + Math.abs(x.y - 34) * .4 - Math.abs(this.u(L, y.x) - 96) - Math.abs(y.y - 34) * .4)[0]; if (b) return b; }
    for (const b of this.T[L].campo) { if (b === a) continue; const px = h ? b.x + b.vx * .35 : b.x, py = h ? b.y + b.vy * .35 : b.y, d = Math.hypot(px - a.x, py - a.y), an = difAng(Math.atan2(py - a.y, px - a.x), dir); /* para a pessoa, mira onde o colega vai estar */ if (d < 2.5 || d > (alto ? 62 : 46) || an > (h ? 1.15 + .25 * this.aj : 1.15)) continue; const s = (alto ? Math.abs(d - 30) * .5 : Math.max(0, d - 12) * .55 + Math.max(0, 6 - d) + (h ? Math.max(0, d - 22) * 1.1 * this.aj : 0)) + an * (h ? 24 - 8 * this.aj : 24) + (alto ? 0 : this.fechada(a, b) * (h ? 10 + 18 * this.aj : this.simples ? 11 : 0)) + (h ? Math.max(0, 1.8 - this.perto(b).d) * 6 * this.aj : 0) + (this.u(L, b.x) > lim + .3 ? 14 : 0) + (b.slot[0] === 'GOL' ? 8 : 0) - (a.mira === b ? 2.5 : 0) - (h && b.pede ? (b.pede === 'lanca' || b.pede === 'cruza') === !!alto ? 11 : 4 : 0); /* quem pediu a bola leva vantagem */ if (!m || s < m.s) m = { b, s }; } if (!alto) a.mira = m && m.b; return m && m.b;
  }
  fechada(a, b) { // quanto a linha do passe está fechada, de 0 a 1
    let f = 0; const dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy || 1; for (const r of this.T[OUTRO[a.lado]].campo) { const t = ((r.x - a.x) * dx + (r.y - a.y) * dy) / q; if (t > .1 && t < .95) f = Math.max(f, clamp(1 - (Math.hypot(a.x + dx * t - r.x, a.y + dy * t - r.y) - .7) / 1.8, 0, 1)); } return f;
  }
  afastar(g, dt) { // os rivais saem de perto do goleiro que segura a bola
    for (const b of this.T[OUTRO[g.lado]].campo) { if (b.slot[0] === 'GOL') continue; const dx = b.x - g.x, dy = b.y - g.y, d = Math.hypot(dx, dy) || .1; if (d >= 9) continue; const k = Math.min(9 - d, dt * 14 + (d < 7 ? 9 - d : 0)); b.x = clamp(b.x + dx / d * k, 0, 105); b.y = clamp(b.y + dy / d * k, 0, 68); }
  }
  saidaGoleiro(a) { // o goleiro só entrega para quem está livre; sem ninguém livre perto, chuta longe para o mais livre lá na frente
    const L = a.lado, riv = this.T[OUTRO[L]].campo; let m = null, longe = null;
    for (const b of this.T[L].campo) { if (b === a || b.queda > 0) continue; const d = dist(a, b); if (d < 8 || d > 62) continue; let faixa = 9, livre = 9; for (const r of riv) { livre = Math.min(livre, dist(r, b)); const t = clamp(((r.x - a.x) * (b.x - a.x) + (r.y - a.y) * (b.y - a.y)) / (d * d), 0, 1); if (t > .05) faixa = Math.min(faixa, Math.hypot(a.x + (b.x - a.x) * t - r.x, a.y + (b.y - a.y) * t - r.y)); }
      const alto = d > 28 || faixa < 3.5, s = livre * .6 + (alto ? 0 : 2.2) + this.u(L, b.x) * .02 + this.rng.entre(-.3, .3); if (livre > (alto ? 5.5 : 4.5) && (alto || faixa > 3.5) && (!m || s > m.s)) m = { b, alto, s }; if (d > 28 && (!longe || livre > longe.l)) longe = { b, alto: true, l: livre }; }
    return m || longe || { b: null, alto: true };
  }
  melhorPasse(a) { // escolha do computador
    const L = a.lado, lim = this.linha(L), ua = this.u(L, a.x), riv = this.T[OUTRO[L]].campo; let m = null;
    for (const b of this.T[L].campo) { if (b === a || b.queda > 0) continue; const d = dist(a, b); if (d < 4 || d > 48) continue; const ub = this.u(L, b.x); if (ub > lim + .2 && ub > 52.5) continue; let faixa = 9, livre = 9; for (const r of riv) { livre = Math.min(livre, dist(r, b)); const t = clamp(((r.x - a.x) * (b.x - a.x) + (r.y - a.y) * (b.y - a.y)) / (d * d), 0, 1); if (t > .05) faixa = Math.min(faixa, Math.hypot(a.x + (b.x - a.x) * t - r.x, a.y + (b.y - a.y) * t - r.y) / (.6 + t * .6)); }
      const alto = d > 24 && faixa < 2.2, s = (alto ? .55 : clamp((faixa - .7) / 2.6, 0, 1) * 1.15) + clamp(livre / 8, 0, 1) * .5 + (ub - ua) / 30 * .85 - d * .009 + (b.corrida > 0 ? .25 : 0) - (b.slot[0] === 'GOL' ? .45 : 0) + this.rng.entre(-.12, .12) * this.niv.erro; const bo = this.travas[b.id] && this.travas[b.id].k ? .16 : 0; if (!m || s + bo > m.s) m = { b, s: s + bo, alto }; } return m;
  }
  pensar(a, dt, ja) { // computador com a bola
    const L = a.lado, u = this.u(L, a.x), s = L === 'CASA' ? 1 : -1, R = this.perto(a), aperto = R ? clamp((4.5 - R.d) / 4.5, 0, 1) : 0, gk = a.slot[0] === 'GOL'; a.dec -= dt;
    if (gk) { this.ir(a, 0, 0, 0, dt); if (a.dec > -1 && !ja) return; const m = this.saidaGoleiro(a); return this.passar(a, m.b, m.alto, s > 0 ? 0 : Math.PI); }
    if (a.dec <= 0) {
      a.dec = (this.hum[L] ? .35 : this.niv.dec) * this.rng.entre(.6, 1.3); const xg = this.xg(a), d = Math.hypot(this.gol(L).x - a.x, 34 - a.y), g = this.goleiro(OUTRO[L]); let bl = 0; for (const r of this.T[OUTRO[L]].campo) if (r !== g && dist(r, a) < 5 && difAng(Math.atan2(r.y - a.y, r.x - a.x), Math.atan2(34 - a.y, this.gol(L).x - a.x)) < .3) bl++;
      const m = this.melhorPasse(a), ag = Math.atan2(34 - a.y, this.gol(L).x - a.x), dri = a.at.dri || 60, pc = (xg > .24 ? .9 : xg > .1 ? xg * 3.2 : xg * 1.7) * (d < 17 ? 1.4 : 1); // chuta quando a chance é boa; de longe, só às vezes
      if (d < 62 && this.golVazio(L) && this.rng() < .7) return this.chutar(a, .8, this.rng.entre(-.4, .4)); // goleiro lá na frente: arrisca de longe
      if (d < 31 && this.rng() < pc * (bl ? .45 : 1) * (m && m.s > 1.5 && xg < .14 ? .5 : 1)) { const l = g ? (g.y > 34.15 ? -1 : g.y < 33.85 ? 1 : this.rng() < .5 ? 1 : -1) : 1; return this.chutar(a, this.rng.entre(.5, .84), (this.rng() < .78 ? l : -l) * this.rng.entre(.72, .97)); }
      if (u > 84 && Math.abs(a.y - 34) > 14 && this.rng() < .5) { const b = this.alvoPasse(a, a.dir, true); if (b && this.u(L, b.x) > 84) return this.passar(a, b, true); }
      const frente = R && difAng(Math.atan2(R.a.y - a.y, R.a.x - a.x), ag) < .9, sozinho = frente && R.d < 5 && !this.T[OUTRO[L]].campo.some(r => r !== R.a && r.slot[0] !== 'GOL' && dist(r, a) < 7.5), umContraUm = sozinho && u > 42 && dri >= 55; // um contra um com espaço atrás do marcador: parte para cima
      if (umContraUm && R.d < 2.7 && a.cdFinta <= 0 && this.rng() < .3 + (dri - 55) * .012) { const ld = Math.sin(Math.atan2(R.a.y - a.y, R.a.x - a.x) - ag) > 0 ? -1 : 1; return this.driblar(a, ag + ld * .75); }
      if (m && m.s > 1.28 - aperto * .75 + (u > 75 ? .12 : 0) + (umContraUm ? .3 : 0)) { if (m.b.corrida > 0 && !m.alto && this.u(L, m.b.x) > 45 && this.rng() < .55) return this.enfiar(a, m.b, 0); return this.passar(a, m.b, m.alto); } if (R && R.d < 2.3 && u > 35 && a.cdFinta <= 0 && this.rng() < (dri - 45) * .009 * (this.hum[L] ? 1 : 1.5 - this.niv.dec)) { const ld = Math.sin(Math.atan2(R.a.y - a.y, R.a.x - a.x) - ag) > 0 ? -1 : 1; return this.driblar(a, ag + ld * .8); }
      let bm = null; for (let k = -4; k <= 4; k++) { const an = (s > 0 ? 0 : Math.PI) + k * .32, px = a.x + Math.cos(an) * 6, py = a.y + Math.sin(an) * 6; if (py < 2 || py > 66 || px < 2 || px > 103) continue; let f = 9; for (const r of this.T[OUTRO[L]].campo) f = Math.min(f, Math.hypot(px - r.x, py - r.y), Math.hypot((px + a.x) / 2 - r.x, (py + a.y) / 2 - r.y) * 1.2); const q = f * .28 + Math.cos(k * .32) * .9 - Math.hypot(this.gol(L).x - px, 34 - py) * .05 * (u > 60 ? 1 : .3) + (a.rumo !== undefined && difAng(an, a.rumo) < .35 ? .45 : 0); if (!bm || q > bm.q) bm = { q, an }; } a.rumo = bm ? bm.an : s > 0 ? 0 : Math.PI; // conduz para o espaço livre, sem ficar trocando de rumo
    }
    const r = a.rumo === undefined ? (s > 0 ? 0 : Math.PI) : a.rumo; this.ir(a, Math.cos(r), Math.sin(r), this.vmax(a, aperto < .5 && u > 40) * .95, dt);
  }
  agarrar(a, dt) { // goleiro sem a bola
    const L = a.lado, B = this.bola, u = this.u(L, B.x), gx = L === 'CASA' ? 0 : 105, c = this.chute, s = L === 'CASA' ? 1 : -1; if (this.u(L, a.x) > 24) { /* subiu para a área no fim: disputa a bola perto dele ou volta correndo */ const e = !this.com && a.sem <= 0 && u > 60 && dist(a, B) < 9 ? this.encontro(a, 2.5) : null; return e && e.t < 1.4 ? this.ate(a, e.x, e.y, dt, true, .1) : this.ate(a, gx + s * 4, 34, dt, true, .1); }
    if (c && c.time !== L) { // pula a tempo de as luvas encontrarem a bola; no gol, cai longe dela
      const p = c.alvo && a.salto; if (!p) return this.ate(a, a.x, clamp(B.y, 31, 37), dt, true, .3); const falta = c.tg - c.t; a.vx = a.vy = 0; if (falta > .42 && c.t < .1) return;
      if (!p.saiu) { p.saiu = true; a.acao = p.parado ? 'defende' : 'mergulha'; a.ta = 0; a.lado_m = p.s; p.de = a.y; p.t0 = c.t; a.dir = s > 0 ? 0 : Math.PI; } const q = clamp((c.t - p.t0) / Math.max(.05, Math.min(.42, c.tg - p.t0)), 0, 1); a.y = p.de + (GK.corpo(p).y - p.de) * q; return;
    }
    const com = this.com, d = Math.hypot(B.x - gx, B.y - 34); if (com && com.lado !== L && (this.saida || {})[L] > this.relogio && u < 30) { if (dist(a, com) < 1.5 && a.cd <= 0) { a.cd = 1; if (this.rng() < .5) { this.ev('DESARME', L, a, { alvo: com.id }); com.sem = .8; return this.tomar(a); } a.queda = .5; } return this.ate(a, com.x, com.y, dt, true, .1); } // o goleiro sai em cima do atacante
    if (a.sem <= 0 && !com) { const alto = !!(this.passe && this.passe.alto && this.passe.de.lado !== L && B.z > .5), e = this.encontro(a, alto ? 2.75 : 2); if (d < 22 && Math.abs(B.y - 34) < 18 && u < 15 || alto && this.u(L, e.x) < 15 && Math.abs(e.y - 34) < 17 && e.t < 2.4) { const r = Math.min(...this.T[OUTRO[L]].campo.map(x => this.encontro(x).t)); if (e.t < r + (alto ? .35 : .15)) return this.ate(a, e.x, e.y, dt, true, .1); } } // bola solta ou cruzamento na área: sai do gol se chega antes
    if (com && com.lado !== L && u < 17 && Math.abs(B.y - 34) < 12) { const z = Math.min(...this.T[L].campo.filter(x => x !== a).map(x => dist(x, com))); if (z > 2.6) { if (dist(a, com) < 1.5 && a.cd <= 0) { a.cd = 1; if (this.rng() < .42 * (this.hum[L] ? 1 : this.niv.gol)) { this.ev('DESARME', L, a, { alvo: com.id }); com.sem = .8; return this.tomar(a); } com.sem = 0; a.queda = .5; } return this.ate(a, B.x - s * .6, B.y + (34 - B.y) * .1, dt, false, .1); } }
    const k = clamp(d * .13, .7, 5.5), al = u > 60 ? [gx + s * 9, 34] : [gx + (B.x - gx) / d * k, 34 + (B.y - 34) / d * k]; this.ate(a, al[0], al[1], dt, false, .08);
  }
  fisica(dt) {
    if (this.maos && this.com !== this.maos) this.maos = null; if (this.maos && this.fase === 'jogo') this.afastar(this.maos, dt); // goleiro com a bola nas mãos: ninguém chega perto
    const B = this.bola, com = this.com; if (com) { const k = Math.min(1, dt * 16), r = .5 + (.5 + .5 * Math.sin(com.passo)) * (Math.min(.62, com.vel * .075) + (com.vel > 6.2 ? Math.min(.36, (com.vel - 6.2) * .2) * clamp(1.5 - com.at.dri * .01, .4, 1) : 0)); /* no pique a bola corre um pouco à frente do pé; quem dribla bem leva colada */ if (com.slot[0] === 'GOL' && this.area(com)) { const p = com.salto && (com.acao === 'mergulha' || com.acao === 'levanta') ? com.salto : null, q = !p ? 1 : com.acao === 'levanta' ? Math.min(1, com.ta / .75) : 0, m = (x, y) => x + (y - x) * q; B.x += (com.x + Math.cos(com.dir) * m(.12, .42) - B.x) * k; B.y += ((p ? m(p.y - p.s * .35, com.y) : com.y + Math.sin(com.dir) * .42) - B.y) * (p ? Math.min(1, dt * 11) : k); B.z += (m(.3, 1.42) - B.z) * Math.min(1, dt * 9); this.toque = com.lado; return; } /* nas mãos do goleiro */ const qz = (this.relogio - (com.tDom || -9)) / .42, alto = com.zDom > .3 && qz < 1 ? com.zDom * (1 - qz) * (1 - qz) : 0, rr = alto > .3 ? Math.min(r, .34) : r; B.x += (com.x + Math.cos(com.dir) * rr - B.x) * k; B.y += (com.y + Math.sin(com.dir) * rr - B.y) * k; B.z = alto; /* domínio no peito ou na coxa: a bola desce colada ao corpo */ this.toque = com.lado; return this.limites(com.x, com.y); }
    const x0 = B.x, y0 = B.y, z0 = B.z, c = this.chute, pc = this.passe; if (c && c.cy) B.vy += c.cy * dt; if (pc && pc.cv && B.z > .05) { B.vx += pc.cv[0] * dt; B.vy += pc.cv[1] * dt; } /* cruzamento com efeito */ B.x += B.vx * dt; B.y += B.vy * dt;
    if (c && c.falta && c.muro && !c.passou && Math.hypot(B.x - c.ini[0], B.y - c.ini[1]) > 8.6) { c.passou = 1; const pulo = 2.05, w = c.muro.map(id => this.P.get(id)).filter(Boolean).find(x => Math.abs(x.y - B.y) < .62 && Math.abs(x.x - B.x) < 1.6); if (w && B.z < pulo) { c.cy = 0; B.vx *= -.3; B.vy = (this.rng() - .5) * 7; B.vz = 2.5; this.toque = w.lado; this.fimChute('BLOQUEADO'); } } if (B.z > 0 || B.vz > 0) { B.vz -= G * dt; B.z += B.vz * dt; if (B.z <= 0) { B.z = 0; this.quique(B); } } else { const k = Math.exp(-this.gr.atr * dt); B.vx *= k; B.vy *= k; const s = Math.hypot(B.vx, B.vy); if (s < 2.5 && s > 0) { const q = Math.max(0, 1 - dt * 1.1 / s); B.vx *= q; B.vy *= q; } /* no fim a grama segura e a bola morre */ }
    if (this.fase !== 'jogo') return; this.antecipar(); const v = Math.hypot(B.vx, B.vy);
    if (c) { c.t += dt; if (c.defende && c.t >= c.tg) return this.defesa(c); if (c.t > 3 || v < 3) this.fimChute('FORA'); }
    if (B.x > 1 && B.x < 104) { // quem alcança a bola
      const z = B.z, q = [...this.P.values()].filter(a => a.sem <= 0 && a.queda <= 0 && dist(a, B) < (a.slot[0] === 'GOL' && this.area(a) ? 1.4 : z > 1.1 ? 1.1 : .95) && z < (a.slot[0] === 'GOL' && this.area(a) ? 2.9 : 2.35)).sort((a, b) => dist(a, B) - dist(b, B) - (z > 1.1 ? (a.at.cab - b.at.cab) * .006 : 0));
      const cz = this.passe && this.passe.cruz && z > 1.1 ? this.passe.para : null; if (cz && q.includes(cz) && this.rng() < .62 + (cz.at.cab - 60) * .006) { q.splice(q.indexOf(cz), 1); q.unshift(cz); } // no cruzamento de bola parada, quem foi buscar o alvo costuma subir primeiro
      for (const a of q) {
        const gk = a.slot[0] === 'GOL' && this.area(a);
        if (this.chute) { if (a.lado === this.chute.time || gk || z > 2 || dist(a, B) > .75) continue; a.sem = .5; if (this.rng() < .5) { this.fimChute('BLOQUEADO'); this.toque = a.lado; B.vx *= this.rng.entre(-.3, .35); B.vy = B.vy * .3 + this.rng.entre(-9, 9); B.vz = this.rng.entre(0, 4); return; } if (z < 1.3 && !c.desvio && !c.pen && dist(a, B) > .38 && this.rng() < .4) this.resvalar(c, a); continue; }
        if (gk) { if (z > 1.45 && !this.chute) { const cr = this.passe && this.passe.alto && this.passe.de.lado !== a.lado, aperto = this.T[OUTRO[a.lado]].campo.some(x => x.sem <= 0 && dist(x, B) < 1.7); if (cr && aperto && this.rng() < .5 + (z > 2.2 ? .2 : 0)) return this.socar(a); a.acao = 'pegaAlto'; a.ta = 0; a.zPega = z; } return this.tomar(a); } const amigo = this.passe && this.passe.de.lado === a.lado, g = this.gol(a.lado), dg = Math.hypot(g.x - a.x, 34 - a.y);
        if (z > 1.15) { if (amigo && dg < 14 && Math.abs(a.y - 34) < 11) { const p = this.passe; if (p.imp && p.para === a) return this.tomar(a); this.ultPasse = { de: p.de, para: a }; this.ev('CRUZAMENTO', a.lado, p.de, { alvo: a.id, pos_inicio: [p.x, p.y] }); this.passe = null; const pk = this.hum[a.lado] && this.piloto(a), ct = pk && this.ctr[pk] || NULO, gd = pk && this.guarda[pk], forte = !!(gd && gd.tipo === 'chute' && this.relogio - gd.t < 1.8 && this.humano(a)), l = Math.abs(ct.y) > .25 ? Math.sign(ct.y) : this.rng() < .5 ? -1 : 1; if (forte) { this.mosca = this.relogio - gd.t <= .14 + this.zona; this.guarda[pk] = null; } this.chutar(a, forte ? this.rng.entre(.55, .8) : this.rng.entre(.2, .62), l * (forte ? this.rng.entre(.6, .92) : this.rng.entre(.45, .95)), true); /* chute apertado com a bola no ar: cabeçada firme */ this.ultPasse = null; return; }
          if (!amigo && this.u(a.lado, a.x) < 30 && cz && this.rng() < .4) { this.subir(a); a.sem = .4; continue; } // subiu e não alcançou o cruzamento
          if (!amigo && this.u(a.lado, a.x) < 30) { this.subir(a); a.sem = .5; this.ev('CORTE', a.lado, a); this.passe = null; this.toque = a.lado; const s = a.lado === 'CASA' ? 1 : -1, an = this.rng.entre(-.9, .9); Object.assign(B, { vx: s * Math.cos(an) * 13, vy: Math.sin(an) * 13, vz: 5 }); return; } if (!amigo && this.rng() < .55) { this.subir(a); a.sem = .25; B.vx *= .25; B.vy *= .25; B.vz = -1; this.toque = a.lado; return; } if (amigo && z < 2.25 && (this.passe.para === a || this.rng() < .6)) return this.tomar(a); /* passe alto para o colega: ajeita de cabeça ou no peito, sem a bola atravessar a cabeça */ a.sem = .3; continue; }
        const p = amigo ? (this.passe.para === a ? 1 : .9) : this.passe ? this.lerPasse(a, v) : .97; if (this.rng() < p) return this.tomar(a); a.sem = .3; if (!amigo && this.rng() < .4) { B.vx *= .5; B.vy = B.vy * .5 + this.rng.entre(-3, 3); this.toque = a.lado; this.passe = null; return; }
      }
    }
    this.limites(B.x, B.y, x0, y0, z0);
  }
  quique(B) { // cada gramado devolve a bola de um jeito: molhado ela escorrega, na neve morre, na terra pula torto; bola alta de efeito trava no primeiro quique
    const g = this.gr; if (B.vz >= -2.2) { B.vz = 0; return; } const h = clamp(g.qh + (B.ef < 0 ? -.1 : B.ef > 0 ? .1 : 0), .5, .96); B.ef = 0; B.vz *= -g.qz; B.vx *= h; B.vy *= h; if (g.torto) { const an = this.rng.entre(-.09, .09) * g.torto, c = Math.cos(an), s = Math.sin(an), vx = B.vx; B.vx = vx * c - B.vy * s; B.vy = vx * s + B.vy * c; }
  }
  resvalar(c, a) { // o chute raspa no zagueiro e muda de rumo: pode enganar o goleiro ou ir para escanteio
    const B = this.bola, g = this.gol(c.time), gk = this.goleiro(OUTRO[c.time]), sd = Math.sign((B.y - a.y) * 1 || 1); B.vy += sd * this.rng.entre(1.5, 4.5); B.vx *= .86; B.vz += this.rng.entre(0, 2); c.desvio = 1; c.cy = 0; this.toque = a.lado; if (!(Math.abs(B.vx) > 4)) return;
    const T = Math.abs(g.x - B.x) / Math.abs(B.vx); c.yg = B.y + B.vy * T; c.zg = Math.max(.05, B.z + B.vz * T - G * T * T / 2); c.alvo = Math.abs(c.yg - 34) < 3.66 && c.zg < 2.44; if (!gk || !(this.u(gk.lado, gk.x) < this.u(gk.lado, B.x))) return;
    const tg = Math.max(.05, Math.abs(gk.x - B.x) / Math.abs(B.vx)), yk = B.y + B.vy * tg, dy = Math.abs(yk - gk.y), saiu = gk.salto && gk.salto.saiu; if (!c.alvo) { c.defende = false; return; } c.tg = c.t + tg; c.yk = yk; c.zk = Math.max(.1, B.z + B.vz * tg - G * tg * tg / 2);
    c.p = clamp((saiu ? .3 : .62) - Math.max(0, dy - .7 - tg * 4) * .5, .03, .8); c.defende = this.rng() < c.p; if (!saiu) { gk.salto = GK.plano(gk.y, yk, c.zk, c.defende); gk.salto.v = 1 / clamp(tg * .7, .12, .3); } // pego no contrapé, reage tarde
  }
  defesa(c) { const g = this.goleiro(OUTRO[c.time]), B = this.bola; if (!g) return; this.fimChute('DEFENDIDO'); this.ev('DEFESA', g.lado, g, { resultado: c.p < .6 ? 'DIFICIL' : 'SIMPLES', xg: c.xg, relevancia: 30 + (1 - c.p) * 40 }); this.toque = g.lado; this.evento = { tipo: 'DEFESA', time: g.lado, autor: g.id }; if (!c.pen && this.rng() < clamp(.28 - this.gr.luva + c.p * .62 - Math.max(0, Math.hypot(B.vx, B.vy) - 25) * .03, .1, .9)) { const ac = g.acao, ta = g.ta; this.tomar(g); g.acao = ac; g.ta = ta; g.dec = .6; return; } // encaixou
    const s = g.lado === 'CASA' ? 1 : -1, fora = Math.sign(c.yk - 34 || 1), canto = Math.abs(c.yk - 34) > 2 && this.rng() < .5; g.sem = .9; B.ef = 0; if (!c.pen && !canto && c.p < .5 && Math.abs(c.yk - g.y) > 1.3) { /* ponta dos dedos: a bola só desvia e sai pela linha de fundo */ B.vy = fora * Math.max(this.rng.entre(9, 13), Math.abs(B.vy)); B.vx = -s * Math.min(Math.abs(B.vx) * .6, Math.max(.6, Math.abs(B.x - (s > 0 ? 0 : 105))) * Math.abs(B.vy) / Math.max(.6, 4.2 - fora * (B.y - 34))); B.vz = this.rng.entre(1.5, 4); this.ponta = this.relogio; return; } Object.assign(B, canto ? { vx: -s * 4, vy: fora * this.rng.entre(9, 12), vz: this.rng.entre(1, 3) } : { vx: s * this.rng.entre(4, 10), vy: fora * this.rng.entre(5, 11), vz: this.rng.entre(1, 4) }); } // espalma para escanteio ou para o lado, nunca para dentro
  limites(x, y, x0, y0, z0) {
    const B = this.bola; if (this.fase !== 'jogo') return;
    if (B.x < 0 || B.x > 105) {
      const l = B.x < 0 ? 'CASA' : 'FORA', at = OUTRO[l], gx = B.x < 0 ? 0 : 105, sx = gx ? 1 : -1; if (!this.com && x0 !== undefined && x0 >= 0 && x0 <= 105 && B.x !== x0) { const f = (gx - x0) / (B.x - x0); B.y = y0 + (B.y - y0) * f; B.z = Math.max(0, z0 + (B.z - z0) * f); } /* o ponto exato em que ela cruzou a linha */ const dy = Math.abs(B.y - 34);
      const tv = this.com ? null : LV.trave(B.y - 34, B.z, { vx: B.vx * sx, vy: B.vy, vz: B.vz }); if (tv) { // ferro redondo: por dentro entra, no meio volta forte, por fora sai
        B.vx = tv.vx * sx; B.vy = tv.vy + this.rng.entre(-.8, .8); B.vz = clamp(tv.vz, -14, 8); B.ef = 0; this.aoSom('trave'); this.ultTrave = this.relogio; if (tv.entra) { B.y = 34 + clamp(B.y - 34, -3.5, 3.5); B.z = Math.min(B.z, 2.3); this.naTrave = this.relogio; return this.marcar(at); }
        this.fimChute('TRAVE'); if (!tv.fora) { B.x = gx - sx * .2; return; } }
      if (dy <= 3.66 && B.z <= 2.44) return this.marcar(at); if (!tv) this.fimChute('FORA'); const ult = this.toque; this.com = null; const yy = B.y < 34 ? .4 : 67.6; this.evento = { tipo: 'FORA', time: at };
      return this.morta(.9, () => { if (ult === l) { this.ev('ESCANTEIO', at, null, { autor: null }); this.parar('ESCANTEIO', at, gx ? 104.7 : .3, yy); this.eventos[this.eventos.length - 1].autor = this.pd.quem.id; } else this.parar('TIRO_META', l, gx ? 99.5 : 5.5, yy < 34 ? 28 : 40); });
    }
    if (B.y < 0 || B.y > 68) { const t = OUTRO[this.toque || 'CASA'], px = clamp(B.x, 1, 104), py = B.y < 0 ? .1 : 67.9; this.fimChute('FORA'); this.morta(.6, () => this.parar('LATERAL', t, px, py)); }
  }
  // ---------- VAR ----------
  revisar(lance, time, autor, ok, motivo, seguir, anular) { // para o jogo, mostra a revisão e só depois segue
    this.fase = 'var'; this.com = null; this.tm = 4.2; this.evento = { tipo: 'VAR', time }; this.aoSom('apito'); const x = { lance, medida: this.duvida && lance === 'GOL' ? this.duvida.m : null };
    this.ev('VAR', time, autor, { resultado: 'REVISAO', relevancia: 20, ...x }); this.rev = { t: 0, lance, ok, motivo, x, seguir, anular, time, autor, disse: false };
  }
  revisando(dt) { const r = this.rev; r.t += dt; for (const a of this.P.values()) this.ir(a, 0, 0, 0, dt); if (!r.disse && r.t > 2.9) { r.disse = true; this.ev('VAR', r.time, r.autor, { resultado: r.ok ? 'CONFIRMADO' : 'ANULADO', motivo: r.ok ? undefined : r.motivo, relevancia: 60, ...r.x }); } if (r.t > this.tm) { this.rev = null; this.fase = 'jogo'; (r.ok ? r.seguir : r.anular)(); } }
  donoDoGol(L) { // quem chutou leva o gol mesmo com desvio, trave ou rebote; sem chute, foi o último do time a tocar na bola
    const vale = x => x && this.P.has(x.id) ? x : null, c = this.chute, u = this.ultChute, q = this.ultimo[L]; if (c && c.time === L) return c.autor; if (this.com && this.com.lado === L) return this.com;
    if (u && u.time === L && this.relogio - u.quando < 5 && (!q || q.t <= u.quando + .01)) return u.autor; return q && vale(q.a) || this.T[L].campo.slice().sort((a, b) => dist(a, this.bola) - dist(b, this.bola))[0];
  }
  marcar(L) {
    const dv = this.duvida; if (dv && dv.time === L && !this.revisto && this.relogio - dv.t < 14) { const c = this.chute, ok = dv.m <= .1, A = this.donoDoGol(L), bx = { ...this.bola }; Object.assign(this.bola, { vx: 0, vy: 0, vz: 0, z: 0 }); this.lento = null;
      return this.revisar('GOL', L, A, ok, 'impedimento', () => { this.revisto = true; this.chute = c; Object.assign(this.bola, { x: bx.x, y: bx.y }); this.marcar(L); this.revisto = false; }, () => { this.chute = null; this.parar('FALTA', OUTRO[L], clamp(L === 'CASA' ? dv.u : 105 - dv.u, 2, 103), 34); }); }
    const B = this.bola, c = this.chute, pen = c && c.pen, autor = this.donoDoGol(L), p = !pen && this.ultChute && this.ultChute.autor === autor ? this.passeAntes : null, antes = { ...this.placar }; if (c) this.fimChute('GOL');
    this.placar[L]++; const eu = this.placar[L], ele = this.placar[OUTRO[L]]; this.golDe = L; const e = this.ev('GOL', L, autor, { assistencia: p && p !== autor ? p.id : null, placar: [this.placar.CASA, this.placar.FORA], penalti: !!pen, relevancia: 100, empatou: eu === ele, virou: false, ...(this.naTrave === this.relogio ? { trave: true } : {}), ...(c && c.desvio ? { desvio: true } : {}) }); this.evento = e; this.posse = L; if (antes[L] < antes[OUTRO[L]] && eu > ele) e.virou = true;
    this.fase = 'gol'; this.tm = 3.4; this.com = null; this.autorGol = autor; this.replay = this.fitas.slice(-130); B.vx = clamp(B.vx, -34, 34); B.y = clamp(B.y, 30.4, 37.6); B.ef = 0;
  }
  naRede(dt) { // gol: a bola entra de verdade, estufa a rede, perde força no pano e cai
    const B = this.bola, s = this.golDe === 'CASA' ? 1 : -1, g = s > 0 ? 105 : 0; B.vz -= G * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; const fundo = clamp((4.7 - B.z) / 2.44, .95, 1.9), u = (B.x - g) * s;
    if (u > fundo) { B.x = g + s * fundo; if (B.vx * s > 0) { B.vx *= -.1; B.vy *= .35; B.vz *= .35; } } else if (u < .25) { B.x = g + s * .25; B.vx = Math.abs(B.vx) * s * .3; }
    if (Math.abs(B.y - 34) > 3.5) { B.y = 34 + Math.sign(B.y - 34) * 3.5; B.vy *= -.15; } if (B.z > 2.25) { B.z = 2.25; B.vz = Math.min(0, B.vz); } if (B.z <= 0) { B.z = 0; B.vz = B.vz < -2.2 ? -B.vz * .35 : 0; const k = Math.exp(-dt * 2.2); B.vx *= k; B.vy *= k; }
  }
  festa(dt) { const L = this.golDe, x = L === 'CASA' ? 99 : 6, y = this.bola.y > 34 ? 61 : 7, A = this.autorGol; let k = 0; for (const a of this.P.values()) { a.queda = 0; if (a.lado !== L) { if (a.acao === 'mergulha' && this.tm > 1.5) { a.vel = 0; continue; } if (a.acao !== 'lamenta') { a.acao = 'lamenta'; a.ta = 0; } this.ir(a, 0, 0, 0, dt); continue; } if (a.slot[0] === 'GOL') { this.ir(a, 0, 0, 0, dt); continue; } k++; this.ate(a, a === A ? x : x + (L === 'CASA' ? -1 : 1) * (2 + k % 3 * 1.7), a === A ? y : y + (k - 5) * 1.5, dt, true, .6); if (a.acao !== 'comemora') { a.acao = 'comemora'; a.ta = 0; } } }
  cobrar(dt, ctr) {
    const D = this.pd, q = D.quem, B = this.bola, L = D.time; D.t += dt; const pk = q ? this.piloto(q) : L; if (!q || !this.P.has(q.id)) return this.parar(D.tipo, L, B.x, B.y); for (const a of this.P.values()) { const p = D.alvos.get(a); if (p) { this.ate(a, p[0], p[1], dt, true, .2); if (D.t - (D.tq || 0) > 1.2 && a === q && Math.hypot(p[0] - a.x, p[1] - a.y) > 1) { a.x = p[0]; a.y = p[1]; } } }
    this.defenderParada(D, ctr);
    const chegou = Math.hypot(q.x - B.x, q.y - B.y) < 1.5, lat = D.tipo === 'LATERAL';
    if (lat && chegou) { const p = D.alvos.get(q), k = Math.min(1, dt * 8); D.mao = (D.mao || 0) + dt; q.x += (p[0] - q.x) * k; q.y += (p[1] - q.y) * k; q.vx = q.vy = q.vel = 0; q.dir = B.y < 34 ? Math.PI / 2 : -Math.PI / 2; q.acao = 'lateral'; q.ta = D.mao; if (D.mao > .15) B.z += (2.02 - B.z) * Math.min(1, dt * 10); } // pega a bola e leva para cima da cabeça, com os dois pés no chão
    if (D.t < D.pronto || !chegou || lat && D.mao < .55) { if (this.meu(q)) { const c = ctr[pk] || NULO; Object.assign(this.ant[pk], { passe: c.passe, lanca: c.lanca, drible: c.drible }); } return; } const fim = () => { q.sem = .9; this.posse = L; D.carga = 0; }; q.dir = D.tipo === 'LATERAL' ? (B.y < 34 ? Math.PI / 2 : -Math.PI / 2) : q.dir;
    if (D.tipo === 'PENALTI') return this.penalti(D, q, ctr, pk, dt, fim);
    if (this.meu(q) && (D.t < this.esperaCobrar(D) || D.carga && D.t < this.esperaCobrar(D) + 3)) return this.cobrarPessoa(D, q, { ...NULO, ...(ctr[pk] || {}) }, this.ant[pk], dt, fim);
    if (!this.meu(q) && this.hum[OUTRO[L]] && !this.trava && (D.modo === 'cruza' || D.modo === 'direta') && D.t < D.pronto + 2.4) return; // quem defende tem tempo de escolher o marcador
    this.cobrarIA(D, q); fim();
  }
  esperaCobrar(D) { // quanto a cobrança espera a pessoa; lateral, tiro de meta e falta longe do gol saem sozinhos, sem parar o jogo
    const md = D.modo; if (md === 'pen') return 14; if (md === 'direta') return 25; if (md === 'cruza') return 18; if (!(this.simples || this.dls) || this.trava) return 9; return md === 'lateral' || md === 'meta' ? 3.2 : D.tipo === 'FALTA' ? 3.6 : 3.2;
  }
  // ---------- bolas paradas no estilo dos jogos de videogame ----------
  prepararParada(D) { // tipo da cobrança, alvo inicial, barreira, quem vai para a área e quem marca quem
    const L = D.time, R = OUTRO[L], B = this.bola, u = this.u(L, B.x), w = Math.abs(B.y - 34), g = this.gol(L), d = Math.hypot(g.x - B.x, 34 - B.y), q = D.quem, campo = l => this.T[l].campo.filter(a => a !== q && a.slot[0] !== 'GOL');
    D.modo = D.tipo === 'PENALTI' ? 'pen' : D.tipo === 'ESCANTEIO' ? 'cruza' : D.tipo === 'LATERAL' ? 'lateral' : D.tipo === 'TIRO_META' ? 'meta' : D.tipo === 'FALTA' ? (u > 66 && w < 22 ? 'direta' : u > 60 ? 'cruza' : 'toque') : 'toque';
    D.carga = 0; D.curva = 0; D.espera = this.eventos.length * 37 % 100 / 100; D.muro = []; D.alvo = D.modo === 'cruza' ? { x: L === 'CASA' ? 94 : 11, y: 34 } : null; D.ideal = D.alvo ? this.idealCruz(dist(D.alvo, B), false) : D.modo === 'direta' ? clamp(.48 + d / 110, .55, .85) : .6;
    if (D.tipo === 'FALTA' && (D.modo === 'direta' || D.modo === 'cruza' && u > 70)) { const n = D.modo === 'cruza' ? 2 : d < 18 ? 5 : d < 23 ? 4 : d < 28 ? 3 : d < 33 ? 2 : 1; D.muro = campo(R).sort((a, b) => dist(a, B) + (a.slot[0] === 'ZAG' ? 14 : 0) - dist(b, B) - (b.slot[0] === 'ZAG' ? 14 : 0)).slice(0, n); } // barreira: quanto mais perto do gol, mais gente
    if (D.tipo === 'ESCANTEIO') { const v = campo(L), cab = a => a.at.cab + (a.slot[0] === 'ATA' ? -40 : 0); D.curto = v.filter(a => a.slot[0] === 'LAT' || a.slot[0] === 'MEI').sort((a, b) => dist(a, B) - dist(b, B))[0] || null; D.area = v.filter(a => a !== D.curto && a.slot[0] !== 'LAT').sort((a, b) => b.at.cab - a.at.cab).slice(0, 5);
      const def = campo(R).sort((a, b) => cab(b) - cab(a)); D.marca = new Map(); D.area.forEach((a, k) => { if (def[k]) D.marca.set(def[k], a); }); D.poste = def[D.area.length] || null; }
    if (D.tipo === 'LATERAL') D.perto = campo(L).sort((a, b) => dist(a, B) - dist(b, B)).slice(0, 3);
  }
  base(D) { const L = D.time, B = this.bola, fx = (L === 'CASA' ? 94 : 11) - B.x, fy = 34 - B.y, d = Math.hypot(fx, fy) || 1; return { f: [fx / d, fy / d], r: [-fy / d, fx / d] }; } // câmera atrás de quem cruza: "frente" vai da bola para a área e "direita" é a da tela
  idealCruz(d, baixo) { return clamp((baixo ? .36 : .28) + d / 70, .4, .88); } // força certa para a bola cair no alvo
  prenderAlvo(D) { const L = D.time, A = D.alvo, u = clamp(this.u(L, A.x), 78, 104), v = clamp(this.v(L, A.y), 8, 60); A.x = L === 'CASA' ? u : 105 - u; A.y = L === 'CASA' ? v : 68 - v; }
  receptor(a, dir, md) { const v = this.T[a.lado].campo.filter(x => x !== a && x.slot[0] !== 'GOL' && dist(x, a) < (md === 'meta' ? 42 : 32)), n = x => difAng(Math.atan2(x.y - a.y, x.x - a.x), dir) * 9 + dist(x, a) * .12; return v.length ? v.sort((x, y) => n(x) - n(y))[0] : null; } // o colega para onde a alavanca aponta
  cruzar(a, D, f, curva, baixo) { // a bola vai ao alvo: força no ponto cai nele, fraca cai antes, forte passa; o efeito faz a curva
    const L = a.lado, B = this.bola, A = D.alvo, d = Math.hypot(A.x - B.x, A.y - B.y) || 1, ux = (A.x - B.x) / d, uy = (A.y - B.y) / d, er = (f - this.idealCruz(d, baixo)) * (baixo ? 16 : 24), sp = clamp(1.25 - (a.at.cru || 60) * .01, .25, .9) * (this.humano(a) ? 1.5 : 1.8);
    const px = clamp(A.x + ux * er + this.rng.entre(-1, 1) * sp, 1, 104), py = clamp(A.y + uy * er + this.rng.entre(-1, 1) * sp, 1, 67), b = this.T[L].campo.filter(x => x !== a && (x.slot[0] !== 'GOL' || this.u(L, x.x) > 80)).sort((x, y) => Math.hypot(x.x - px, x.y - py) - Math.hypot(y.x - px, y.y - py) - (x.at.cab - y.at.cab) * .03)[0], mt = baixo ? .62 : 1.05;
    this.passar(a, b ? Object.assign(Object.create(b), { x: px, y: py, vx: 0, vy: 0 }) : null, true, Math.atan2(uy, ux), mt, d); const p = this.passe; if (!p) return; p.cruz = 1; if (b) { p.para = b; if (this.hum[L]) this.seguir(a, b); } if (D.ensaio) this.correrEnsaio(D);
    if (curva) { const bs = this.base(D), d2 = Math.hypot(px - B.x, py - B.y), T = (.85 + d2 * .026) * mt, off = clamp(curva, -1, 1) * clamp(d2 * .1, 1, 3.4); B.vx -= bs.r[0] * off / T; B.vy -= bs.r[1] * off / T; p.cv = [bs.r[0] * 2 * off / (T * T), bs.r[1] * 2 * off / (T * T)]; }
  }
  longo(a, D, f, dir) { // lateral longo, chutão do goleiro ou lançamento: a força diz a distância; vai no colega mais perto de onde a bola cai
    const L = a.lado, B = this.bola, md = D.modo, dd = md === 'lateral' ? 9 + f * 22 : md === 'meta' ? 28 + f * 42 : 14 + f * 38, px = clamp(B.x + Math.cos(dir) * dd, 2, 103), py = clamp(B.y + Math.sin(dir) * dd, 2, 66);
    const b = this.T[L].campo.filter(x => x !== a && x.slot[0] !== 'GOL' && Math.hypot(x.x - px, x.y - py) < 12).sort((x, y) => Math.hypot(x.x - px, x.y - py) - Math.hypot(y.x - px, y.y - py))[0];
    this.passar(a, b ? Object.assign(Object.create(b), { x: px, y: py, vx: 0, vy: 0 }) : null, true, dir, md === 'lateral' ? .8 : 1, dd); if (b && this.passe) { this.passe.para = b; if (this.hum[L]) this.seguir(a, b); }
  }
  trocarCobrador(D) { // outro dos três melhores para este tipo de bola vai para a cobrança
    const L = D.time, nota = D.modo === 'cruza' ? a => a.at.cru || 60 : a => (a.at.fri || 60) * .4 + a.at.fin * .6 + (a.at.cru || 60) * .2, v = this.T[L].campo.filter(a => a.slot[0] !== 'GOL').sort((a, b) => nota(b) - nota(a)).slice(0, 3); if (!v.includes(D.quem)) v.unshift(D.quem);
    const velho = D.quem, novo = v[(v.indexOf(velho) + 1) % v.length]; if (novo === velho) return; const k = this.piloto(velho); D.quem = novo; D.tq = D.t; D.carga = 0; D.curva = 0; for (const a of [novo, velho]) D.alvos.set(a, this.lugar(a, D.tipo, L)); if (this.hum[L]) this.pegar(k, novo);
  }
  defenderParada(D, ctr) { // quem defende escanteio ou falta escolhe quem marca (passe troca) e se posiciona com a alavanca; o corte de cabeça sai sozinho
    if (this.trava || D.tipo === 'PENALTI' || D.tipo === 'SAIDA') return; const R = OUTRO[D.time], bs = D.modo === 'cruza' ? this.base(D) : null, ref = D.alvo || this.bola, perto = D.modo === 'cruza' || D.modo === 'direta';
    for (const k of this.chaves(R)) {
      const c = ctr[k] || NULO, an = this.ant[k], v = this.T[R].campo.filter(x => x.slot[0] !== 'GOL' && !this.pil[R].some(o => o !== k && this.ctl[o] === x)).sort((x, y) => dist(x, ref) - dist(y, ref)); if (!v.length) continue;
      if (!D.ini && perto) this.ctl[k] = v[0]; if (perto && (c.passe && !an.passe || c.lanca && !an.lanca)) { const i = v.indexOf(this.ctl[k]); this.ctl[k] = v[(i + 1) % Math.min(v.length, 6)]; this.vez[R] = k; } an.passe = c.passe; an.lanca = c.lanca;
      const b = this.ctl[k], m = Math.hypot(c.x, c.y); if (b && m > .25 && D.alvos.has(b)) { const dx = bs ? bs.r[0] * c.x - bs.f[0] * c.y : c.x, dy = bs ? bs.r[1] * c.x - bs.f[1] * c.y : c.y; D.alvos.set(b, [clamp(b.x + dx * 1.8, 1, 104), clamp(b.y + dy * 1.8, 1, 67)]); }
    }
    D.ini = 1;
  }
  penalti(D, q, ctr, pk, dt, fim) { // a câmera fica atrás do cobrador: esquerda e direita são as da tela
    const L = D.time, R = OUTRO[L], s = L === 'CASA' ? 1 : -1, cd = this.chaves(R).map(k => ctr[k]).find(c => c && Math.hypot(c.x, c.y) > .3) || NULO; if (this.hum[R] && !this.trava) { if (Math.abs(cd.x) > .3) this.defPen = Math.sign(cd.x) * s; else if (Math.abs(cd.y) > .3) this.defPen = 0; }
    if (this.defPen !== D.dpAnt) { D.dpAnt = this.defPen; D.defT = D.t; } // quando o goleiro escolheu o lado: cedo demais, o cobrador percebe
    if (this.meu(q) && D.t < 14) { // mira com a alavanca, segura o chute para a força e solta no verde; o cruzamento (L) faz a cavadinha
      const c = { ...NULO, ...(ctr[pk] || {}) }, an = this.ant[pk], M2 = D.mira, auto = this.simples && !this.dls, pode = D.t > D.pronto + .15;
      if (!D.carga) { M2.y = clamp(M2.y + c.x * s * dt * 1.5, -1.08, 1.08); M2.z = clamp(M2.z - c.y * dt * 2.4, .15, 2.6);
        if (pode && c.lanca && !an.lanca && !auto) { this.baterPen(q, .5, M2, true); an.solto = true; fim(); }
        else if (pode && (c.chute && !an.chute || c.passe && !an.passe)) { if (auto) { this.baterPen(q, .62, M2); an.solto = true; fim(); } else { D.carga = .01; D.btn = c.chute ? 'chute' : 'passe'; } } }
      else if (c[D.btn]) D.carga = Math.min(1.1, D.carga + dt * .8);
      else { this.baterPen(q, D.carga, M2); an.solto = true; fim(); }
      an.chute = c.chute; an.passe = c.passe; an.lanca = c.lanca; return;
    }
    if (this.hum[R] && !this.trava && D.t < D.pronto + 1.6 + D.espera * 1.4) return; // tempo para a pessoa escolher o canto do goleiro
    const dp = this.defPen, leu = this.hum[R] && !this.trava && dp !== null && dp !== undefined && D.t - (D.defT || 0) > .9 && this.rng() < .7, cav = !leu && this.rng() < .04, l = leu ? (dp ? -dp : this.rng() < .5 ? -1 : 1) : this.rng.int(3) - 1;
    this.baterPen(q, this.rng.entre(.45, .84), { y: l * this.rng.entre(.6, .88), z: this.rng() < .4 ? this.rng.entre(1.5, 2.1) : this.rng.entre(.2, .6) }, cav); fim();
  }
  baterPen(a, f, M2, cav) { // força no verde: fraca demais vai no meio e devagar; forte demais sobe e pode ir por cima
    const fraco = clamp((.42 - f) / .42, 0, 1), forte = Math.max(0, f - .8), y = cav ? M2.y * .2 : M2.y * (1 - fraco * .7) + (this.rng() - .5) * forte * 1.4, z = cav ? 1.45 + this.rng() * .55 : M2.z * (1 - fraco * .45) + forte * 6 + this.rng() * forte * 1.5;
    if (this.humano(a)) this.feito('penalti'); this.cavar = !!cav; this.fracoPen = cav ? 0 : fraco; try { this.chutar(a, cav ? .1 : clamp(.25 + f * .7, .2, 1), y, false, Math.max(.15, z)); } finally { this.cavar = false; this.fracoPen = 0; } if (this.chute) this.chute.cav = !!cav;
  }
  cobrarPessoa(D, q, c, an, dt, fim) { // a pessoa cobra: mira ou aponta quem recebe, segura para a força e solta
    const L = D.time, B = this.bola, s = L === 'CASA' ? 1 : -1, P = k => !!c[k] && !an[k], m = Math.hypot(c.x, c.y), auto = this.simples && !this.dls, md = D.modo, pode = D.t > D.pronto + .15, M2 = D.mira;
    const sai = () => { an.solto = true; fim(); }, lembra = () => { for (const k of ['passe', 'chute', 'lanca', 'enfia', 'drible']) an[k] = c[k]; };
    if (P('drible') && !D.carga && (md === 'direta' || md === 'cruza')) { this.trocarCobrador(D); return lembra(); }
    if (md === 'direta') { D.falta = 1; // falta como no FIFA: mira no gol, segura para a força e gira a alavanca para o efeito
      if (!D.carga) { M2.y = clamp(M2.y + c.x * s * dt * 1.2, -1.45, 1.45); M2.z = clamp(M2.z - c.y * dt * 2, .2, 2.75); if (c.chute && !an.chute && D.t > D.pronto + .2) { D.carga = .01; D.curva = 0; }
        else if (P('passe') || P('lanca')) { const alto = !P('passe'), dir = Math.atan2(34 - B.y, this.gol(L).x - B.x); this.passar(q, alto ? this.naArea(L) : this.receptor(q, dir, md), alto, dir); sai(); } }
      else if (c.chute) { D.carga = Math.min(1.2, D.carga + dt * .85); D.curva = clamp(D.curva + c.x * s * dt * 2.4, -1, 1); }
      else { this.cobrarFalta(q, D.carga, M2, D.curva || 0); sai(); }
      return lembra();
    }
    if (md === 'cruza') { // escanteio ou falta para a área: alvo no chão, cruzamento alto (chute), rasteiro (cruzar) ou curto (passe)
      const bs = this.base(D), A = D.alvo; D.ideal = this.idealCruz(Math.hypot(A.x - B.x, A.y - B.y), D.baixo);
      if (!D.carga) {
        if (m > .2) { const v = dt * 17; A.x += (bs.r[0] * c.x - bs.f[0] * c.y) * v; A.y += (bs.r[1] * c.x - bs.f[1] * c.y) * v; this.prenderAlvo(D); }
        if (pode && (P('passe') || D.ensaio === 'curto' && D.t > D.tEns + .6)) { const b = D.curto && this.P.has(D.curto.id) ? D.curto : this.T[L].campo.filter(x => x !== q && x.slot[0] !== 'GOL').sort((x, y) => dist(x, q) - dist(y, q))[0]; this.passar(q, b, false); sai(); }
        else if (pode && (P('chute') || P('lanca'))) { D.baixo = D.ensaio === 'rebote' || !c.chute; if (auto) { this.cruzar(q, D, this.idealCruz(Math.hypot(A.x - B.x, A.y - B.y), D.baixo), 0, D.baixo); sai(); } else { D.carga = .01; D.curva = 0; D.btn = c.chute ? 'chute' : 'lanca'; } }
      } else if (c[D.btn]) { D.carga = Math.min(1.1, D.carga + dt * .8); D.curva = clamp(D.curva + c.x * dt * 2.4, -1, 1); }
      else { this.cruzar(q, D, D.carga, D.curva, D.baixo); sai(); }
      return lembra();
    }
    // lateral, tiro de meta, saída e falta longe: a alavanca aponta quem recebe; passe sai curto, segurar o chute dá a força do longo
    const d0 = md === 'lateral' ? Math.atan2(B.y < 34 ? 1 : -1, s * .45) : md === 'meta' ? (s > 0 ? 0 : Math.PI) : Math.atan2(34 - B.y, this.gol(L).x - B.x); if (m > .25) D.dir = Math.atan2(c.y, c.x); const dir = D.dir === undefined ? d0 : D.dir;
    if (!D.carga) {
      if (m > .25 || !D.rec || !this.P.has(D.rec.id)) D.rec = this.receptor(q, dir, md); if (D.rec) D.rec.marca = 3;
      if (pode && P('passe')) { this.passar(q, D.rec, md === 'lateral', dir, md === 'lateral' ? .6 : 1); if (md === 'lateral' && this.passe) this.passe.alto = false; /* lateral curto conta como passe */ sai(); }
      else if (pode && (P('chute') || P('lanca'))) { if (auto) { this.longo(q, D, .6, dir); sai(); } else { D.carga = .01; D.btn = c.chute ? 'chute' : 'lanca'; } }
    } else if (c[D.btn]) D.carga = Math.min(1, D.carga + dt * .9);
    else { this.longo(q, D, D.carga, dir); sai(); }
    return lembra();
  }
  cobrarIA(D, q) { // o computador varia: chute direto com curva, cruzamento no primeiro ou no segundo pau, cobrança curta, lateral longo, saída curta ou chutão
    const L = D.time, B = this.bola, s = L === 'CASA' ? 1 : -1, md = D.modo, g = this.gol(L), r = this.rng(), perto = () => this.T[L].campo.filter(a => a !== q && a.slot[0] !== 'GOL').sort((a, b) => dist(a, q) - dist(b, q));
    if (md === 'direta' && this.xg(q) > .03 && r < .72) { const d = Math.hypot(g.x - B.x, 34 - B.y), gk = this.goleiro(OUTRO[L]), lado = gk ? (gk.y > 34 ? -1 : 1) : this.rng() < .5 ? -1 : 1; D.falta = 1; return this.cobrarFalta(q, clamp(.48 + d / 110, .55, .85) + this.rng.entre(-.08, .1), { y: (this.rng() < .7 ? lado : -lado) * this.rng.entre(.55, .95), z: this.rng.entre(1.55, 2.2) }, this.rng.entre(-.9, .9)); }
    if (md === 'cruza' || md === 'direta') {
      if (D.tipo === 'ESCANTEIO' && D.curto && this.P.has(D.curto.id) && (D.ensaio === 'curto' || !D.ensaio && r < .16)) return this.passar(q, D.curto, false);
      if (D.ensaio && ENSAIOS[D.ensaio].alvo) return this.cruzar(q, D, this.idealCruz(dist(D.alvo, B), !!D.baixo) + this.rng.entre(-.05, .05), 0, !!D.baixo); // a jogada já escolhida (pela pessoa que não cobrou a tempo)
      const cv = this.v(L, B.y) < 34 ? -1 : 1, z = this.rng(); if (D.tipo === 'ESCANTEIO') D.ensaio = z < .3 ? 'primeiro' : z >= .75 ? 'segundo' : null; /* o computador também ensaia: os da área correm para o pau escolhido */ const u = z < .3 ? 99 : z < .75 ? 94.5 : 97, v = z < .3 ? 34 + cv * 2.5 : z < .75 ? 34 + this.rng.entre(-2, 2) : 34 - cv * 3.5, baixo = this.rng() < .14; D.alvo = { x: L === 'CASA' ? u : 105 - u, y: L === 'CASA' ? v : 68 - v };
      return this.cruzar(q, D, this.idealCruz(dist(D.alvo, B), baixo) + this.rng.entre(-.08, .08), this.rng.entre(-.8, .8), baixo);
    }
    if (md === 'lateral') { if (this.u(L, B.x) > 82 && r < .3) return this.longo(q, D, this.rng.entre(.55, .95), Math.atan2(34 - B.y, (L === 'CASA' ? 95 : 10) - B.x)); const v = perto().slice(0, 3), b = v[this.rng.int(v.length)]; if (!b) return this.passar(q, null, false, s > 0 ? 0 : Math.PI); this.passar(q, b, dist(b, q) > 4, 0, .6); if (this.passe) this.passe.alto = false; return; }
    if (md === 'meta') { const z = perto().filter(a => a.slot[0] === 'ZAG' && this.perto(a).d > 7); if (z.length && r < .6) return this.passar(q, z[0], false); const m = this.saidaGoleiro(q); return this.passar(q, m.b, m.alto, s > 0 ? 0 : Math.PI); }
    const m = this.melhorPasse(q), v = D.tipo === 'SAIDA' ? perto().slice(0, 3)[this.rng.int(3)] : null; this.passar(q, v || (m && m.b), !v && (!m || m.alto), s > 0 ? 0 : Math.PI);
  }
  naArea(L) { const v = this.T[L].campo.filter(a => a !== this.pd.quem && a.slot[0] !== 'GOL' && this.u(L, a.x) > 84); return v.length ? v.sort((a, b) => b.at.cab - a.at.cab)[Math.min(v.length - 1, this.rng.int(3))] : null; }
  filmar(dt) { this.tFita += dt; if (this.tFita < 1 / 30) return; this.tFita = 0; this.fitas.push({ bola: { ...this.bola }, posse: this.posse, evento: this.evento, P: [...this.P.values()].map(a => ({ id: a.id, lado: a.lado, j: a.j, slot: a.slot, x: a.x, y: a.y, vel: a.vel, dir: a.dir, passo: a.passo, acao: a.acao, ta: a.ta, lado_m: a.lado_m, salto: a.salto, forca: a.forca, ginga: a.ginga, tg: a.tg, gs: a.gs })) }); if (this.fase === 'gol' && this.tm > 2.7 && this.replay && this.replay.length < 155) this.replay.push(this.fitas[this.fitas.length - 1]); /* o replay mostra a rede balançando */ if (this.fitas.length > 330) this.fitas.shift(); } // uns 11 segundos: o replay do gol usa os últimos e o "rever o lance" usa todos
  // ---------- nota de quem joga com um atleta só ----------
  get nota() { return this.nt ? Math.round(this.nt.v * 10) / 10 : null; }
  ponto(d, txt, T) { T = T || this.trava; const N = T && T.nt; if (!N || !d) return; if (d > 0 && N.v > 8.5) d *= .6; N.v = clamp(N.v + d, 3, 10); if (Math.abs(d) >= .045) N.lances.push({ m: (this.periodo - 1) * 45 + Math.min(45, Math.floor(this.min) + 1), d: Math.round(d * 100) / 100, txt }); if (this.aoNota) this.aoNota(d, txt, T); }
  avaliar(e, T) { // cada coisa que você faz mexe na nota na hora
    const N = T.nt, id = T.id, L = T.L, a = this.P.get(id), ponto = (d, txt) => this.ponto(d, txt, T); if (!a || !e.time) return; const eu = e.autor === id, meuTime = e.time === L, def = a.slot[0] === 'ZAG' || a.slot[0] === 'LAT', conta = k => { const n = N.n[k] = (N.n[k] || 0) + 1; return 1 / (1 + (n - 1) * .09); };
    if (e.tipo === 'PASSE' && eu) { const av = this.u(L, e.pos_fim[0]) - this.u(L, e.pos_inicio[0]); ponto((av > 10 ? .09 : .05) * conta('passe'), av > 10 ? 'Passe para a frente' : 'Passe certo'); }
    else if (e.tipo === 'CRUZAMENTO' && eu) ponto(.12 * conta('cruz'), 'Bola longa certa');
    else if (e.tipo === 'DRIBLE') { if (eu && e.resultado === 'CERTO') ponto(.16 * conta('drible'), 'Drible'); else if (e.alvo === id) ponto(-.06, 'Foi driblado'); }
    else if (e.tipo === 'DESARME') { if (eu) ponto(.24 * conta('desarme'), 'Roubou a bola'); else if (e.alvo === id) ponto(-.1, 'Perdeu a bola'); }
    else if (e.tipo === 'PASSE_ERRADO' && e.corte && e.alvo === id) ponto(.18 * conta('interceptou'), 'Interceptou o passe');
    else if (e.tipo === 'CORTE' && eu) ponto(.16 * conta('corte'), 'Cortou o perigo');
    else if (e.tipo === 'FINALIZACAO') { if (eu) { if (e.resultado === 'DEFENDIDO') ponto(.2, 'Chute no gol'); else if (e.resultado === 'TRAVE') ponto(.15, 'Na trave!'); else if (e.resultado === 'FORA') ponto(e.xg > .25 ? -.2 : -.06, e.xg > .25 ? 'Perdeu a chance' : 'Chute para fora'); } else if (meuTime && e.resultado !== 'GOL' && this.passeAntes && this.passeAntes.id === id) ponto(.2, 'Deixou na cara do gol'); }
    else if (e.tipo === 'PENALTI' && eu && e.resultado !== 'GOL') ponto(-1, 'Perdeu o pênalti');
    else if (e.tipo === 'GOL') { if (eu) ponto(e.penalti ? .8 : 1.2, 'GOL!'); else if (e.assistencia === id) ponto(.8, 'Assistência!'); else if (meuTime) ponto(.08, 'Gol do seu time'); else ponto(def ? -.3 : -.12, 'Seu time levou gol'); }
    else if (e.tipo === 'FALTA') { if (eu) ponto(e.resultado === 'PENALTI' ? -.8 : -.12, e.resultado === 'PENALTI' ? 'Fez pênalti' : 'Falta'); else if (e.alvo === id) ponto(.1, 'Sofreu a falta'); }
    else if (e.tipo === 'CARTAO' && eu) ponto(e.resultado === 'AMARELO' ? -.35 : -1.8, e.resultado === 'AMARELO' ? 'Cartão amarelo' : 'Expulso'); else if (e.tipo === 'IMPEDIMENTO' && eu) ponto(-.06, 'Impedido');
  }
  // ---------- fim ----------
  vencedor() { const r = this.cfg.regras || {}, a = r.agregado || { CASA: 0, FORA: 0 }, c = this.placar.CASA + a.CASA, f = this.placar.FORA + a.FORA; if (c !== f) return c > f ? 'CASA' : 'FORA'; if (r.golFora && r.agregado && a.CASA !== this.placar.FORA) return a.CASA > this.placar.FORA ? 'CASA' : 'FORA'; return null; }
  acabar() { for (const T of this.presos) if (this.P.has(T.id)) { const L = T.L, d = this.placar[L] - this.placar[OUTRO[L]]; this.ponto(d > 0 ? .25 : d < 0 ? -.15 : 0, d > 0 ? 'Vitória' : 'Derrota', T); if (!this.placar[OUTRO[L]] && ['ZAG', 'LAT'].includes(this.P.get(T.id).slot[0])) this.ponto(.35, 'Sem sofrer gol', T); } this.marcaTempo('FIM'); this.fase = 'fim'; this.com = null; for (const a of this.P.values()) this.guardar(a); }
  partida() { // mesmo formato da partida do motor
    const r = this.cfg.regras || {}, v = this.vencedor(), jg = this.presos.filter(T => this.jogou[T.id]), de = f => Object.fromEntries(jg.map(T => [T.id, f(T.nt)])); return { arcade: true, ...(jg.length ? { notas: de(N => Math.round(N.v * 10) / 10), lancesNota: this.nt ? this.nt.lances : [] } : {}), ...(this.cfg.eus ? { lancesDe: de(N => N.lances) } : {}), ...(this.pediuSair ? { pediuSair: { ...this.pediuSair } } : {}), cfg: this.cfg, comandos: [], eventos: this.eventos, minutos: this.minutos, quadros: this.quadros, duracao: 2 * 3300, placar: { ...this.placar }, precisaPenaltis: !!r.desempate && !v, prorrogacao: false, vencedor: v, estado: this.estado, jogou: this.jogou, subs: { CASA: this.T.CASA.subs, FORA: this.T.FORA.subs }, emCampoFim: { CASA: this.T.CASA.campo.map(a => a.id), FORA: this.T.FORA.campo.map(a => a.id) }, maxSubs: this.T.CASA.maxSubs };
  }
}
Arcade.NIVEL = NIVEL; Arcade.ENSAIOS = ENSAIOS; Arcade.AJUDA = AJUDA; raiz.WFM.Arcade = Arcade;
if (typeof module !== 'undefined' && module.exports) module.exports = Arcade;
})(typeof window !== 'undefined' ? window : globalThis);
