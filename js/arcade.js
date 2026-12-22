/* JOGO NO CONTROLE (regras, sem tela): partida em tempo real. Mostra aos leitores 2D e 3D o mesmo formato da coreografia
   e, no fim, devolve uma "partida" igual à do motor para a carreira registrar. Não tem dependência de tela. */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor, GK = raiz.WFM.Goleiro, clamp = M.clamp, G = 14.5, ATR = .62, OUTRO = { CASA: 'FORA', FORA: 'CASA' };
const NIVEL = { facil: { vel: .93, dec: .5, bote: .7, gol: 1.02, erro: 1.3, mira: 1 }, normal: { vel: .985, dec: .36, bote: 1.05, gol: 1.22, erro: 1.1, mira: 1.3 }, dificil: { vel: 1.03, dec: .24, bote: 1.35, gol: 1.34, erro: .85, mira: 1.55 }, craque: { vel: 1.07, dec: .16, bote: 1.6, gol: 1.45, erro: .65, mira: 1.75 }, lenda: { vel: 1.11, dec: .1, bote: 1.85, gol: 1.52, erro: .5, mira: 1.95 } };
const NULO = { x: 0, y: 0, correr: false, passe: false, chute: false, lanca: false, enfia: false, drible: false }, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), difAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const ladoDe = k => k.slice(0, 4); // 'CASA', 'CASA2', 'FORA3'... cada pessoa tem a sua chave; as quatro primeiras letras dizem o time
class Arcade {
  constructor(cfg, o) {
    o = o || {}; this.cfg = cfg; this.hum = o.humanos || {}; this.niv = NIVEL[o.dificuldade] || NIVEL.normal; this.aj = { facil: 1, normal: .6, dificil: .35, craque: .2, lenda: .1 }[o.dificuldade] ?? .6; /* quanto o jogo ajuda o passe da pessoa */ this.ritmo = 45 / ((o.minutos || 3) * 60); this.rng = M.criarRng(M.hash(cfg.seed, 'arcade'));
    this.P = new Map(); this.T = {}; this.placar = { CASA: 0, FORA: 0 }; this.eventos = []; this.minutos = []; this.quadros = []; this.periodo = 1; this.min = 0; this.relogio = 0; this.jogou = {}; this.estado = {}; this.fitas = []; this.tFita = 0;
    this.bola = { x: 52.5, y: 34, z: 0, vx: 0, vy: 0, vz: 0 }; this.com = null; this.posse = 'CASA'; this.evento = { tipo: 'SAIDA', time: 'CASA' }; this.torcida = { CASA: .3, FORA: .3 }; this.tPosse = { CASA: 0, FORA: 0 }; this.ctl = {}; this.ctr = {}; this.vez = {}; this.pil = { CASA: [], FORA: [] }; for (const k of Object.keys(this.hum)) if (this.hum[k]) this.pil[ladoDe(k)].push(k); for (const L of ['CASA', 'FORA']) { this.pil[L].sort(); if (!this.pil[L].length) this.pil[L].push(L); else this.hum[L] = this.hum[L] || true; } this.todos = [...this.pil.CASA, ...this.pil.FORA]; const cada = f => Object.fromEntries([...new Set(['CASA', 'FORA', ...this.todos])].map(k => [k, f()])); this.ant = cada(() => ({})); this.carga = cada(() => 0); this.guarda = cada(() => null); this.nt = null;
    this.modo(o.modo || (o.simples ? 'simples' : 'completo')); this.var = cfg.var !== false && !cfg.semSurpresas; this.duvida = null; this.ultimo = {}; this.ultChute = null; this.aoEvento = o.aoEvento || (() => {}); this.aoSom = o.aoSom || (() => {});
    for (const L of ['CASA', 'FORA']) {
      const c = cfg[L.toLowerCase()], J = id => c.time.jogadores.find(j => j.id === id), f = M.FORMACOES[c.formacao] ? c.formacao : '4-3-3', tit = c.titulares ? M.completar(c.time, c.titulares, f) : M.escalar(c.time, f);
      const T = this.T[L] = { lado: L, time: c.time, formacao: f, tatica: { ...M.TATICA_PADRAO, ...(c.tatica || {}) }, campo: [], subs: 0, maxSubs: (cfg.regras || {}).maxSubs || 5 };
      M.FORMACOES[f].forEach((s, i) => { const j = J(tit[i]); if (j) T.campo.push(this.criar(j, L, s)); }); T.banco = c.time.jogadores.filter(j => M.disponivel(j) && !tit.includes(j.id));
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
  criar(j, L, slot) { const a = { id: j.id, lado: L, j, slot, x: 52.5, y: 34, vx: 0, vy: 0, vel: 0, dir: L === 'CASA' ? 0 : Math.PI, passo: this.P.size, acao: null, ta: 0, lado_m: 1, cond: j.cond === undefined ? 100 : j.cond, moral: j.moral === undefined ? 70 : j.moral, sem: 0, cd: 0, queda: 0, dec: .5, corrida: 0, am: 0, marca: 0, finta: 0, cdFinta: 0 }; this.P.set(j.id, a); this.jogou[j.id] = true; return a; }
  // coordenadas do ponto de vista do time: u cresce na direção do gol adversário
  u(L, x) { return L === 'CASA' ? x : 105 - x; } v(L, y) { return L === 'CASA' ? y : 68 - y; }
  gol(L) { return { x: L === 'CASA' ? 105 : 0, y: 34 }; } // gol que o time ataca
  goleiro(L) { return this.T[L].campo.find(a => a.slot[0] === 'GOL') || null; }
  humano(a) { return !!a && !!this.hum[a.lado] && this.pil[a.lado].some(k => this.ctl[k] === a); }
  get tl() { return (this.periodo - 1) * 3300 + this.min * 60; }
  // ---------- registro ----------
  ev(tipo, time, autor, x) {
    const m = Math.floor(this.min), base = (this.periodo - 1) * 45, e = { id: this.eventos.length, minuto: base + Math.min(45, m + 1), acrescimo: m >= 45 ? m - 44 : 0, segundo: Math.floor(this.min % 1 * 60), periodo: this.periodo, tl: this.tl, tipo, time, autor: autor ? autor.id || autor : null, assistencia: null, alvo: null, pos_inicio: [this.bola.x, this.bola.y], pos_fim: [this.bola.x, this.bola.y], dur: 1, resultado: null, xg: 0, relevancia: 0, ...x };
    this.eventos.push(e); for (const id in this.travas) this.avaliar(e, this.travas[id]); this.aoEvento(e); return e;
  }
  marcaTempo(r) { this.ev('PERIODO', null, null, { resultado: r }); }
  quadro() { const q = { tl: this.tl }; for (const L of ['CASA', 'FORA']) q[L] = this.T[L].campo.map(a => ({ id: a.id, slot: a.slot })); this.quadros.push(q); }
  // ---------- bola parada ----------
  parar(tipo, time, x, y, salto) {
    this.duvida = this.defPen = null;     this.com = null; this.passe = this.chute = null; this.posse = time; Object.assign(this.bola, { x, y, z: 0, vx: 0, vy: 0, vz: 0 }); const T = this.T[time], g = this.goleiro(time); let q;
    const perto = v => v.slice().sort((a, b) => dist(a, this.bola) - dist(b, this.bola))[0], linha = T.campo.filter(a => a !== g), pref = k => T.campo.find(a => a.id === T.tatica[k]);
    if (tipo === 'TIRO_META') q = g || perto(linha); else if (tipo === 'PENALTI') q = pref('penalti') || linha.slice().sort((a, b) => b.j.attr.pen + b.j.attr.fin - a.j.attr.pen - a.j.attr.fin)[0]; else if (tipo === 'SAIDA') q = linha.slice().sort((a, b) => b.slot[1] - a.slot[1])[0];
    else if (tipo === 'ESCANTEIO') q = pref('escanteio') || linha.filter(a => a.slot[0] !== 'ZAG').sort((a, b) => b.j.attr.cru - a.j.attr.cru)[0] || linha[0]; else if (tipo === 'FALTA' && this.u(time, x) > 72) q = pref('falta') || linha.slice().sort((a, b) => b.j.attr.fin + b.j.attr.pas - a.j.attr.fin - a.j.attr.pas)[0]; else q = perto(linha);
    for (const a of this.P.values()) { a.salto = null; a.acao = null; a.queda = 0; a.corrida = 0; }
    this.fase = 'parada'; this.pd = { tipo, time, quem: q, t: 0, pronto: { SAIDA: .75, ESCANTEIO: 1.2, PENALTI: 1.6, FALTA: .9 }[tipo] || .5, mira: { y: 0, z: .7 } }; this.evento = { tipo: tipo === 'FALTA' ? 'COBRANCA_FALTA' : tipo, time }; if (this.hum[time]) this.pegar(this.pil[time].find(k => this.ctl[k] === q) || this.donoDaVez(time), q);
    this.pd.alvos = new Map(); for (const a of this.P.values()) this.pd.alvos.set(a, this.lugar(a, tipo, time)); if (salto) for (const [a, p] of this.pd.alvos) { a.x = p[0]; a.y = p[1]; a.vx = a.vy = a.vel = 0; }
  }
  lugar(a, tipo, time) { // onde cada um fica na cobrança
    const L = a.lado, B = this.bola, at = L === time, i = this.T[L].campo.indexOf(a), s = a.slot, ida = (u, v) => [L === 'CASA' ? u : 105 - u, L === 'CASA' ? v : 68 - v];
    if (this.pd && a === this.pd.quem) { const g = this.gol(L), d = tipo === 'LATERAL' ? [0, B.y < 34 ? 1 : -1] : [(g.x - B.x) / Math.max(1, Math.hypot(g.x - B.x, 34 - B.y)), (34 - B.y) / Math.max(1, Math.hypot(g.x - B.x, 34 - B.y))]; return [B.x - d[0] * .9, B.y - d[1] * .9]; }
    if (tipo === 'SAIDA') return s[0] === 'GOL' ? ida(4, 34) : ida(Math.min(at ? 51 : 42.5, s[1] * .72 + 2), s[2]);
    if (s[0] === 'GOL') return tipo === 'PENALTI' && !at ? ida(.5, 34) : ida(...M.posTatica(s, this.u(L, B.x), this.v(L, B.y), at));
    if (tipo === 'PENALTI') return ida(at ? Math.min(86, s[1] + 18) : Math.max(19, s[1] - 10), s[2]);
    if (tipo === 'ESCANTEIO') { if (at && (s[0] !== 'LAT') && (s[0] !== 'MEI' || i % 2)) return ida(91 + i * 37 % 9, 26 + i * 53 % 16); if (!at && s[0] !== 'ATA') return ida(4.5 + i * 41 % 9, 26 + i * 29 % 16); }
    let [u, v] = M.posTatica(s, this.u(L, B.x), this.v(L, B.y), at); if (at && u > 52) u = Math.min(u, this.linha(L) - .8); let [x, y] = ida(u, v);
    if (tipo === 'FALTA' && !at && this.u(time, B.x) > 72) { const k = this.T[L].campo.filter(z => z.slot[0] === 'MEI').indexOf(a); if (k >= 0 && k < 3) { const g = this.gol(time), d = Math.hypot(g.x - B.x, 34 - B.y) || 1, nx = (g.x - B.x) / d, ny = (34 - B.y) / d; return [B.x + nx * 9.2 - ny * (k - 1) * .9, B.y + ny * 9.2 + nx * (k - 1) * .9]; } }
    const d = Math.hypot(x - B.x, y - B.y); if (!at && d < 9) { const k = 9 / Math.max(.5, d); x = B.x + (x - B.x) * k; y = B.y + (y - B.y) * k; } return [clamp(x, 1, 104), clamp(y, 1, 67)];
  }
  linha(L) { const v = this.T[OUTRO[L]].campo.map(a => this.u(L, a.x)).sort((a, b) => b - a); return Math.max(52.5, v[1] === undefined ? 105 : v[1], this.u(L, this.bola.x)); } // linha de impedimento
  // ---------- toques na bola ----------
  solta(a, vx, vy, vz, sem) { this.ultimo[a.lado] = { a, t: this.relogio }; Object.assign(this.bola, { vx, vy, vz: vz || 0 }); this.bola.z = Math.max(this.bola.z, .05); this.com = null; this.toque = a.lado; a.sem = sem || .4; a.acao = 'chuta'; a.ta = 0; a.forca = clamp((Math.hypot(vx, vy) - 7) / 16, .25, 1); a.dir = Math.atan2(vy, vx); if (this.fase === 'parada') this.fase = 'jogo'; this.aoSom('chute'); }
  passar(a, alvo, alto, dir, mt, dd) { // mt: tempo de voo da bola alta (menor = mais forte e mais baixa); dd: distância do passe no espaço
    mt = mt || 1; const B = this.bola, e = this.humano(a) ? (this.simples ? .22 : .7) * (1.25 - .65 * this.aj) : this.hum[a.lado] ? 1 : this.niv.erro, gk = this.fase === 'parada' && this.pd.tipo; let tx, ty, d; if (alvo) { d = dist(a, alvo); const T = alto ? (.85 + d * .026) * mt : d / (this.hum[a.lado] ? 17 : 16); tx = alvo.x + alvo.vx * T * .75; ty = alvo.y + alvo.vy * T * .75; } else { const q = dd || (alto ? 34 : 16); tx = a.x + Math.cos(dir) * q; ty = a.y + Math.sin(dir) * q; }
    tx = clamp(tx, 1.5, 103.5); ty = clamp(ty, 1.5, 66.5); d = Math.max(2, Math.hypot(tx - B.x, ty - B.y)); const er = this.rng.entre(-1, 1) * (1.15 - a.j.attr[alto ? 'cru' : 'pas'] * .0095) * .13 * e * (1 + (a.j.nervo || 0) * .6), an = Math.atan2(ty - B.y, tx - B.x) + er;
    const imp = alvo && !['LATERAL', 'TIRO_META', 'ESCANTEIO'].includes(gk) && this.impedido(a, alvo); this.passe = { de: a, para: alvo, imp, x: B.x, y: B.y, alto }; this.evento = { tipo: alto ? 'CRUZAMENTO' : 'PASSE', time: a.lado, autor: a.id };
    if (alto) { const T = (.85 + d * .026) * mt, v = d / T; this.solta(a, Math.cos(an) * v, Math.sin(an) * v, G * T / 2); } else { const v = Math.min(31, d * ATR + (this.hum[a.lado] ? 10.5 : d > 20 ? 10 : 8.6)); this.solta(a, Math.cos(an) * v, Math.sin(an) * v, 0); }
    if (alvo && this.hum[a.lado]) this.seguir(a, alvo);
  }
  impedido(a, b) { // o bandeira marca o claro; no lance apertado a jogada segue e, se sair gol, o VAR decide
    const L = a.lado, u = this.u(L, b.x), m = u - this.linha(L); if (u <= 52.5) return false; if (!this.var) return m > .35; if (m > .9) return true; if (m > -.55 && !(this.duvida && this.duvida.m > .1)) this.duvida = { time: L, m, quem: b.id, u, t: this.relogio }; return false;
  }
  enfiar(a, alvo, dir) { // passe em profundidade: a bola vai no espaço, à frente de quem corre
    const L = a.lado, s = L === 'CASA' ? 1 : -1; if (!alvo) return this.passar(a, null, false, dir); const d = dist(a, alvo), g = this.gol(L), dx = g.x - alvo.x, dy = (34 - alvo.y) * .5, q = Math.hypot(dx, dy) || 1, f = clamp(6 + d * .22, 7, 13), k = { x: clamp(alvo.x + dx / q * f, 3, 102), y: clamp(alvo.y + dy / q * f, 3, 65), vx: 0, vy: 0, lado: L };
    const alto = this.perto(a).d < 12 && this.T[OUTRO[L]].campo.some(r => { const t = clamp(((r.x - a.x) * (k.x - a.x) + (r.y - a.y) * (k.y - a.y)) / Math.max(1, (k.x - a.x) ** 2 + (k.y - a.y) ** 2), 0, 1); return t > .15 && t < .8 && Math.hypot(a.x + (k.x - a.x) * t - r.x, a.y + (k.y - a.y) * t - r.y) < 1.1; }) && d > 14;
    const imp = this.impedido(a, alvo); alvo.corrida = Math.max(alvo.corrida, 2.2); this.passar(a, Object.assign(Object.create(alvo), k), alto); this.passe.para = alvo; this.passe.imp = imp && !(this.pd && this.fase === 'parada'); if (this.hum[L]) this.seguir(a, alvo); return s;
  }
  seguir(a, alvo) { const v = this.pil[a.lado]; if (v.length > 1 && v.some(k => this.ctl[k] === alvo)) return; this.pegar(v.length > 1 ? this.piloto(a) : v[0], alvo); } // quem passou vai junto com a bola, a não ser que um amigo já seja o dono de quem recebe
  driblar(a, dir) { // finta: as estrelas dizem quais movimentos o jogador sabe e o quanto ele engana o marcador
    if (a.cdFinta > 0 || a.queda > 0) return; const st = M.finta ? M.finta(a.j) : 3, R = this.perto(a), p = R ? Math.atan2(R.a.y - a.y, R.a.x - a.x) : a.dir, g = difAng(dir, a.dir), antes = a.dir; a.estrelas = st;
    if (R && R.d < 2.6 && this.rng() < (st <= 1 ? .3 : st === 2 ? .12 : 0)) { a.sem = .45; a.cdFinta = 1.6; this.com = null; this.toque = a.lado; Object.assign(this.bola, { vx: Math.cos(dir) * 6.5, vy: Math.sin(dir) * 6.5, vz: 0 }); return; } // pouca habilidade: a bola escapa
    const op = ['corte']; if (st >= 3) op.push('pedalada'); if (st >= 3 && g > 1.2) op.push('roleta', 'roleta'); if (st >= 4) op.push('elastico'); if (st >= 5 && R && R.d < 2 && difAng(p, dir) < .5) op.push('caneta', 'caneta'); const t = op[this.rng.int(op.length)];
    a.ginga = t; a.tg = 0; a.gs = Math.sin(dir - antes) >= 0 ? 1 : -1; a.finta = { corte: .36, pedalada: .5, roleta: .55, elastico: .46, caneta: .4 }[t] + st * .025; a.cdFinta = 2 - st * .16; a.dir = dir; const v = this.vmax(a, true) * ({ pedalada: 1.02, roleta: .98 }[t] || 1.1) * (.97 + st * .02); a.vx = Math.cos(dir) * v; a.vy = Math.sin(dir) * v; a.cond = Math.max(35, a.cond - .35);
    if (R && R.d < 2.8 && this.rng() < .12 + st * .13) { R.a.cd = Math.max(R.a.cd, .35 + st * .07); R.a.vx *= .25; R.a.vy *= .25; if (st >= 4 && this.rng() < .3) R.a.queda = .45; this.ev('DRIBLE', a.lado, a, { alvo: R.a.id, resultado: 'CERTO', finta: t === 'corte' ? 'corte seco' : t === 'elastico' ? 'elástico' : t }); } // o marcador comprou a finta
  }
  pe(a, g) { // chutou com a perna boa? depende do lado para onde o corpo está virado
    if (!M.canhoto) return 1; const alvo = Math.atan2(34 - a.y, g.x - a.x), vira = Math.sin(alvo - a.dir); if (Math.abs(vira) < .22) return 1; const usaEsq = vira < 0, c = a.canh === undefined ? a.canh = M.canhoto(a.j, a.slot[2] < 26 ? 'esq' : a.slot[2] > 42 ? 'dir' : '') : a.canh; return usaEsq === c ? 1 : 1 + (5 - M.pernaRuim(a.j)) * .13;
  }
  xg(a) { const g = this.gol(a.lado), d = Math.hypot(g.x - a.x, 34 - a.y), an = Math.abs(Math.atan2(a.y - 34, Math.max(.1, Math.abs(g.x - a.x)))); return clamp(.66 * Math.exp(-d * .1) * (1.1 - an * .55), .01, .6); }
  chutar(a, forca, mira, cabeca, alto) { // mira de -1 a 1 (lado do gol), força de 0 a 1
    const B = this.bola, g = this.gol(a.lado), L = a.lado, pen = this.fase === 'parada' && this.pd.tipo === 'PENALTI', d = Math.max(2, Math.hypot(g.x - B.x, 34 - B.y)), R = this.perto(a), k = (this.humano(a) ? (this.simples ? .8 : .85) * this.niv.mira : this.hum[L] ? 1 : this.niv.erro) * (1.2 - a.j.attr[cabeca ? 'cab' : pen ? 'pen' : 'fin'] * .0085) * (.6 + d / 19) * (R && R.d < 1.8 && !pen ? 1.35 : 1) * (cabeca ? 1.25 : 1) * (1 + (a.j.nervo || 0) * (pen ? 1.1 : .45)) * (pen || cabeca ? 1 : this.pe(a, g));
    const ep = (pen || this.naFalta) && alto !== undefined, yg = ep ? 34 + mira * 3.66 + (this.rng() + this.rng() - 1) * .75 * k : 34 + clamp(mira, -1, 1) * 3 + (this.rng() + this.rng() - 1) * 2.6 * k, zg = ep ? Math.max(.1, alto + (this.rng() + this.rng() - 1) * .45 * k) : Math.max(.05, .15 + forca * forca * 2 + (forca > .9 ? (forca - .9) * 12 : 0) + (this.rng() + this.rng() - .9) * 1.5 * k), v = cabeca ? 17 : this.naFalta ? 14 + forca * 14 : 19 + forca * 15, T = d / v, xg = pen ? .76 : this.xg(a);
    const an = Math.atan2(yg - B.y, g.x - B.x), vh = Math.hypot(g.x - B.x, yg - B.y) / T, gk = this.goleiro(OUTRO[L]), z0 = B.z; this.passeAntes = this.passe && this.passe.de.lado === L && this.passe.de !== a ? this.passe.de : this.ultPasse && this.ultPasse.para === a ? this.ultPasse.de : null; this.passe = null;
    const c = this.chute = this.ultChute = { autor: a, time: L, quando: this.relogio, pen, yg, zg, xg, cabeca, t: 0, T, ini: [B.x, B.y], alvo: Math.abs(yg - 34) < 3.66 && zg < 2.44 }; this.evento = { tipo: pen ? 'PENALTI' : 'FINALIZACAO', time: L, autor: a.id };
    this.solta(a, Math.cos(an) * vh, Math.sin(an) * vh, (zg - z0) / T + G * T / 2, .9); if (cabeca) a.acao = 'cabeceia';
    if (gk && c.alvo) { // o goleiro decide pelo tempo que tem, pela distância e pelos reflexos
      const at = gk.j.attr, f = this.hum[gk.lado] ? 1 : this.niv.gol; let p; c.tg = Math.max(.05, Math.abs(gk.x - B.x) / Math.max(1, Math.abs(this.bola.vx))); c.yk = B.y + this.bola.vy * c.tg;
      let lado; if (pen) { const pd = this.defPen, l = lado = this.hum[gk.lado] && pd !== null && pd !== undefined ? pd : this.rng.int(3) - 1, q = yg < 33 ? -1 : yg > 35 ? 1 : 0; p = l === q ? (zg > 1.6 ? .3 : .62) : .02; } else { const alc = .9 + Math.max(0, c.tg - .17 - (100 - at.ref) * .0022) * (6 + at.ref * .022), m = Math.min(alc, 3 + at.aer * .006) - Math.abs(c.yk - gk.y); p = clamp(.5 + m * .55, .03, .95) * (zg > 1.8 ? .85 : 1); }
      c.p = clamp(p * f, .02, .96); c.defende = this.rng() < c.p; c.zk = Math.max(.1, z0 + this.bola.vz * c.tg - G * c.tg * c.tg / 2);
      gk.salto = GK.plano(gk.y, c.yk, c.zk, c.defende, c.defende ? undefined : lado); gk.salto.v = 1 / clamp(c.tg * .7, .12, .3) * (gk.salto.tarde ? .72 : 1);
    }
  }
  cobrarFalta(a, f, M2, curva) { // força ideal perto de 0,7; força demais leva a bola por cima
    const B = this.bola, g = this.gol(a.lado), d = Math.hypot(g.x - B.x, 34 - B.y), ideal = clamp(.48 + d / 110, .55, .85), sobra = Math.max(0, f - ideal - .12), falta = Math.max(0, ideal - .2 - f), fri = a.j.attr.fri || 60, er = (1.25 - fri * .0095) * (this.humano(a) ? .8 : 1);
    const muro = this.T[OUTRO[a.lado]].campo.filter(x => Math.abs(Math.hypot(x.x - B.x, x.y - B.y) - 9.2) < 1.3 && x.slot[0] !== 'GOL').map(x => x.id);
    this.naFalta = true; try { this.chutar(a, clamp(f, .2, 1), M2.y + (this.rng() - .5) * .25 * er, false, Math.max(.15, M2.z + sobra * 9 - falta * 2.5 + (this.rng() - .5) * .5 * er)); } finally { this.naFalta = false; }
    const c = this.chute; if (!c) return; c.falta = 1; c.muro = muro; c.ini = [B.x, B.y]; if (curva) { const off = curva * clamp(d * .11, 1.2, 3.4); this.bola.vy -= off / c.T; c.cy = 2 * off / (c.T * c.T); c.curva = curva; }
  }
  fimChute(r, x) { const c = this.chute; if (!c) return; this.chute = null; this.ev(c.pen ? 'PENALTI' : 'FINALIZACAO', c.time, c.autor, { resultado: r, xg: c.xg, pos_inicio: c.ini, pos_fim: [this.bola.x, this.bola.y], cabeca: c.cabeca, relevancia: r === 'GOL' || r === 'DEFENDIDO' ? 0 : 30 + c.xg * 60, ...x }); }
  tomar(a) {
    const p = this.passe; this.passe = null; a.queda = 0;
    if (p && p.para === a && p.imp) { this.ev('IMPEDIMENTO', a.lado, a); this.aoSom('apito'); return this.morta(.7, () => this.parar('FALTA', OUTRO[a.lado], clamp(a.x, 2, 103), clamp(a.y, 2, 66))); }
    if (p && this.travas[p.de.id] && p.de.lado !== a.lado && !p.alto) this.ponto(-.09, 'Passe errado', this.travas[p.de.id]);
    if (p && p.de !== a) { if (p.de.lado === a.lado) { this.ev(p.alto ? 'CRUZAMENTO' : 'PASSE', a.lado, p.de, { alvo: a.id, pos_inicio: [p.x, p.y], pos_fim: [a.x, a.y] }); this.ultPasse = { de: p.de, para: a }; } else this.ultPasse = null; }
    if (this.duvida && this.duvida.time !== a.lado) this.duvida = null; if (this.chute) this.fimChute('BLOQUEADO'); this.com = a; a.tDom = this.relogio; this.maos = a.slot[0] === 'GOL' && this.area(a) ? a : null; this.ultimo[a.lado] = { a, t: this.relogio }; const zb = this.bola.z; this.posse = this.toque = a.lado; a.dec = this.hum[a.lado] ? .25 : this.niv.dec * this.rng.entre(.5, 1.1); this.bola.z = a.slot[0] === 'GOL' && this.area(a) ? zb : 0; this.bola.vx = this.bola.vy = this.bola.vz = 0; this.evento = { tipo: 'CONDUCAO', time: a.lado, autor: a.id }; if (this.hum[a.lado]) { this.pegar(this.pil[a.lado].find(k => this.ctl[k] === a) || this.donoDaVez(a.lado), a); this.dePrimeira(a); }
  }
  dePrimeira(a) { // botão apertado com a bola a caminho: passe ou chute sem dominar
    const L = a.lado, k = this.piloto(a), b = this.guarda[k], c = this.ctr[k] || NULO; this.guarda[k] = null; if (!b || this.relogio - b.t > .55 || a.slot[0] === 'GOL' || this.fase !== 'jogo') return; const m = Math.hypot(c.x, c.y), dir = m > .25 ? Math.atan2(c.y, c.x) : a.dir;
    if (b.tipo === 'chute') { if (this.u(L, a.x) > 62) { this.carga[k] = 0; this.ant[k].solto = true; this.chutePessoa(a, c, .6, dir); } } else if (b.tipo === 'enfia') this.enfiar(a, this.alvoPasse(a, dir, true), dir); else if (this.simples) this.passeFacil(a, dir); else this.passar(a, this.alvoPasse(a, dir, false), false, dir);
  }
  morta(t, fn) { this.fase = 'morta'; this.tm = t; this.depois = fn; this.com = null; }
  perto(a, lado) { let m = null; for (const b of this.T[lado || OUTRO[a.lado]].campo) { const d = dist(a, b); if (b !== a && (!m || d < m.d)) m = { a: b, d }; } return m; }
  // ---------- disputa ----------
  bote(a, carrinho) {
    const c = this.com; if (a.cd > 0 || a.queda > 0) return; a.cd = carrinho ? 1.5 : .8; if (carrinho) { a.acao = 'carrinho'; a.ta = 0; a.queda = .75; a.vx *= 1.25; a.vy *= 1.25; }
    if (!c || c === this.maos || c.lado === a.lado || c.slot[0] === 'GOL' && this.area(c) || dist(a, this.bola) > (carrinho ? 2.4 : 1.7)) return;
    const atras = difAng(Math.atan2(c.y - a.y, c.x - a.x), c.dir) < .8, f = this.hum[a.lado] ? (this.humano(a) ? (this.simples ? .95 : 1.15) : .8) : this.niv.bote, p = (.44 + (a.j.attr.des - c.j.attr.dri) * .006 + (carrinho ? .12 : 0) - (atras ? .17 : 0)) * f * (c.finta > 0 ? .5 - (c.estrelas || 3) * .075 : 1) * (this.relogio - (c.tDom || -9) < .55 ? .55 : 1); // no domínio a bola fica protegida pelo corpo
    if (c.finta > 0) a.cd += .5;
    if (this.rng() < p) { c.sem = .7; c.cd = .4; this.ev('DESARME', a.lado, a, { alvo: c.id }); this.toque = a.lado; this.ultPasse = null; if (this.rng() < .65 && !carrinho) return this.tomar(a); const an = this.rng() * 6.28; this.com = null; Object.assign(this.bola, { vx: Math.cos(an) * 6, vy: Math.sin(an) * 6, vz: 0 }); return; }
    const pf = (this.area(a) && this.u(a.lado, c.x) < 16.5 ? .45 : 1.3) * (.05 + a.j.attr.agr * .0008 + (atras ? .14 : 0) + (carrinho ? .2 : 0)); if (this.rng() < pf) return this.falta(a, c, carrinho); if (!carrinho) a.queda = c.finta > 0 ? .8 : .4; if (this.rng() < .4) this.ev('DRIBLE', c.lado, c, { alvo: a.id, resultado: 'CERTO' });
  }
  area(a) { const u = this.u(a.lado, a.x); return u < 16.5 && Math.abs(a.y - 34) < 20.16; }
  falta(a, c, carrinho) {
    const u = this.u(a.lado, c.x), pen = u < 16.5 && Math.abs(c.y - 34) < 20.16, rig = this.cfg.arbitro ? this.cfg.arbitro.rigor : .5; c.acao = 'caido'; c.ta = 0; c.queda = 1.2; this.ev('FALTA', a.lado, a, { alvo: c.id, resultado: pen ? 'PENALTI' : u < 32 ? 'PERIGOSA' : null, relevancia: pen ? 60 : 10 }); this.aoSom('apito'); const r = this.rng(), x = clamp(c.x, 1, 104), y = clamp(c.y, 1, 67);
    if (r < (.08 + rig * .22) * (carrinho ? 2 : 1) + (pen ? .2 : 0)) { const verm = r < (carrinho ? .03 : .004); if (verm || ++a.am === 2) { if (!verm) this.ev('CARTAO', a.lado, a, { resultado: 'AMARELO' }); this.ev('CARTAO', a.lado, a, { resultado: 'VERMELHO', segundoAmarelo: !verm, relevancia: 70 }); this.expulsar(a); } else this.ev('CARTAO', a.lado, a, { resultado: 'AMARELO', relevancia: 20 }); }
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
  formar(L, f, tatica) { const T = this.T[L]; Object.assign(T.tatica, tatica || {}); if (!f || f === T.formacao || !M.FORMACOES[f]) return; const v = M.distribuir(T.campo.map(a => a.j), f), S = M.FORMACOES[f], livres = S.filter((s, i) => !v[i]); T.formacao = f; T.campo.forEach(a => { const i = v.indexOf(a.j); a.slot = i >= 0 ? S[i] : livres.shift() || a.slot; }); this.quadro(); }
  // ---------- passo do jogo ----------
  atualizar(dt, controles) {
    if (this.fase === 'intervalo' || this.fase === 'fim') return; this.relogio += dt; if (this.auxAuto && this.fase === 'jogo' && (this.tAux = (this.tAux || 0) + dt) > 40) { this.tAux = 0; for (const L in this.auxAuto) if (this.auxAuto[L]) { const r = this.auxiliar(L, true); if (r && (r.subs.length || r.mentalidade !== null) && this.aoAux) this.aoAux(L, r); } } for (const a of this.P.values()) { a.sem -= dt; a.cd -= dt; a.queda -= dt; a.ta += dt; a.finta -= dt; a.cdFinta -= dt; if (a.ginga) { a.tg += dt; if (a.finta <= 0) a.ginga = null; } if (a.acao === 'mergulha' && a.ta > 1.05 && a.slot[0] === 'GOL') { a.acao = 'levanta'; a.ta = 0; } if (a.acao && a.ta > ({ levanta: .85, chuta: .5, cabeceia: .6, mergulha: 1.15, defende: .8, caido: 1.2, carrinho: .95 }[a.acao] || 1e9)) a.acao = null; a.marca = 0; }
    if (controles) for (const k in controles) if (controles[k] && controles[k].pes) controles[k] = this.pesC(controles[k], ladoDe(k)); this.ctr = controles || {}; const cor = { CASA: 1, FORA: this.hum.CASA ? 2 : 1 }; let outro = 4; for (const L of ['CASA', 'FORA']) for (const k of this.chaves(L)) { this.escolher(L, (controles && controles[k]) || NULO, k); this.gesto(L, (controles && controles[k]) || NULO, k); if (this.ctl[k] && this.fase !== 'gol') this.ctl[k].marca = k === this.pil[L][0] ? cor[L] : Math.min(8, outro++); if (this.com && this.com === this.ctl[k] && this.fase === 'jogo') { const c = this.ctr[k] || NULO, al = this.alvoPasse(this.com, Math.hypot(c.x, c.y) > .25 ? Math.atan2(c.y, c.x) : this.com.dir, false); if (al && !al.marca) al.marca = 3; } } // 3 = quem recebe se apertar passe agora
    if (this.trava && this.fase === 'jogo') for (const X of this.presos) { if (!X.k || !this.hum[X.L]) continue; const L = X.L, c = this.ctr[X.k] || NULO, eu = this.ctl[X.k], q = this.com, an = this.ant[X.k] || {}; X.pedeu -= dt; if (eu && q && q !== eu && q.lado === L && (c.passe && !an.passe || c.lanca && !an.lanca) && X.pedeu <= 0 && !this.humano(q)) { X.pedeu = .9; const d = dist(q, eu), livre = this.perto(eu).d > 1.6; if (d < 45 && (livre || this.rng() < .35)) { if (c.lanca) this.passar(q, eu, true); else if (eu.corrida > 0 || eu.vel > 5 && this.u(L, eu.x) > this.u(L, q.x)) this.enfiar(q, eu, 0); else this.passar(q, eu, d > 30); } } } // pedir a bola
    if (this.fase === 'briga') { this.brigando(dt); return this.filmar(dt); } if (this.fase === 'var') { this.revisando(dt); return this.filmar(dt); } if (this.fase === 'gol') { this.tm -= dt; this.festa(dt); if (this.tm <= 0) this.parar('SAIDA', OUTRO[this.golDe], 52.5, 34, true); return this.filmar(dt); }
    this.correrTempo(dt); if (this.fase === 'intervalo' || this.fase === 'fim') return;
    if (this.fase === 'parada') this.cobrar(dt, controles || {}); else { this.mover(dt, controles || {}); this.fisica(dt); if (this.fase === 'morta' && (this.tm -= dt) <= 0) { const f = this.depois; this.depois = null; f(); } }
    this.filmar(dt);
  }
  correrTempo(dt) {
    const antes = Math.floor(this.min); this.min += dt * this.ritmo; if (this.com || this.passe) this.tPosse[this.posse] += dt; const agora = Math.floor(this.min);
    if (agora > antes) { const t = this.tPosse.CASA + this.tPosse.FORA || 1; this.minutos.push({ posse: { CASA: this.tPosse.CASA / t, FORA: this.tPosse.FORA / t }, cond: {}, mom: 0, periodo: this.periodo }); this.tPosse = { CASA: 0, FORA: 0 }; this.chamar((this.periodo - 1) * 45 + agora); if (this.periodo === 2) this.trocasIA(agora); }
    const ac = this.periodo === 1 ? 1 : 3, u = this.bola.x; if (this.min >= 45 + ac && this.fase !== 'gol' && this.fase !== 'var' && !this.chute && !(this.fase === 'parada' && this.pd.tipo === 'PENALTI') && (u > 25 && u < 80 || this.min >= 48 + ac)) { if (this.periodo === 1) { this.marcaTempo('INTERVALO'); this.fase = 'intervalo'; this.com = null; } else this.acabar(); }
  }
  segundoTempo() { if (this.fase !== 'intervalo') return; this.periodo = 2; this.min = 0; for (const a of this.P.values()) a.cond = Math.min(100, a.cond + 4); this.marcaTempo('INICIO'); this.parar('SAIDA', 'FORA', 52.5, 34, true); }
  trocasIA(m) { if (m !== 15 && m !== 25 && m !== 35) return; for (const L of ['CASA', 'FORA']) if (!this.hum[L] || this.trava) { const T = this.T[L]; for (let k = 0; k < (m === 15 ? 1 : 2); k++) { const a = T.campo.filter(x => x.slot[0] !== 'GOL' && x !== this.com && !this.travas[x.id]).sort((x, y) => x.cond - y.cond)[0], j = a && T.banco.filter(x => x.pos === a.j.pos && !this.travas[x.id]).sort((x, y) => M.geral(y) - M.geral(x))[0]; if (j && a.cond < 82) this.trocar(L, a.id, j.id); } } }
  escolher(L, c, k) { // quem a pessoa controla
    if (this.trava) return;
    const T = this.T[L]; const so = this.pil[L].length < 2, dele = x => !so && this.pil[L].some(q => q !== k && this.ctl[q] === x); let a = this.ctl[k]; if (a && !this.P.has(a.id)) a = this.ctl[k] = null; if (this.fase === 'parada' && a) return; const tem = this.com && this.com.lado === L; if (tem && (so || !dele(this.com) && this.donoDaVez(L) === k)) { this.ctl[k] = this.com; return; } if (this.passe && this.passe.de.lado === L && this.passe.para && !this.com && (so || !dele(this.passe.para) && this.donoDaVez(L) === k)) { this.ctl[k] = this.passe.para; return; }
    const v = T.campo.filter(x => x.slot[0] !== 'GOL' && !dele(x)).sort((x, y) => dist(x, this.bola) + (x.queda > 0 ? 6 : 0) - dist(y, this.bola) - (y.queda > 0 ? 6 : 0)), an = this.ant[k]; if (!v.length) return; if (!a || a.slot[0] === 'GOL') { this.ctl[k] = v[0]; return; } if (tem && !so) return; // o amigo está com a bola: você segue com o seu jogador
    const bt = this.dls || c.pes ? 'lanca' : 'passe'; if (c[bt] && !an[bt]) { // troca para quem está melhor colocado: perto da bola, entre ela e o gol, e do lado para onde a pessoa aponta
      const m = Math.hypot(c.x, c.y), B = this.bola, nota = x => dist(x, B) - (this.u(L, x.x) < this.u(L, B.x) ? 4 : 0) + (x.queda > 0 ? 8 : 0) + (m > .3 ? difAng(Math.atan2(x.y - a.y, x.x - a.x), Math.atan2(c.y, c.x)) * 3 : 0); this.ctl[k] = v.filter(x => x !== a).sort((x, y) => nota(x) - nota(y))[0] || a; an[bt] = true; this.seg[k].tt = this.relogio;
    } else { // troca sozinha: para quem o time já mandou na bola, só se a vantagem durar um instante; nunca tira o controle de quem está indo na bola
      const S = this.seg[k], vai = T.ia && T.ia !== a && T.ia.slot[0] !== 'GOL' && !dele(T.ia) && T.ia.queda <= 0 ? T.ia : v[0], db = dist(a, this.bola), segura = Math.hypot(c.x, c.y) > .3 && db < (this.simples ? 12 : 22), troca = vai && vai !== a && T.ia !== a && !segura && db > dist(vai, this.bola) + (this.simples ? 2.5 : 5);
      if (!troca) S.cand = null; else { if (S.cand !== vai) { S.cand = vai; S.desde = this.relogio; } if (this.relogio - S.desde > .28 && this.relogio - (S.tt || 0) > (this.simples ? .8 : 1)) { this.ctl[k] = vai; S.tt = this.relogio; S.cand = null; } } }
  }
  vmax(a, corre) { return (5.5 + a.j.attr.vel * .028) * (.85 + .15 * a.cond / 100) * (corre ? 1.27 : 1) * (this.com === a ? (this.hum[a.lado] ? .9 : .86) + a.j.attr.dri * .0009 : 1) * (this.hum[a.lado] ? 1 : this.niv.vel) * (a.finta > 0 ? 1.18 : 1); }
  ir(a, dx, dy, v, dt) { // acelera na direção pedida
    if (a.queda > 0) { dx = dy = 0; } const h = this.humano(a), ax = dx * v - a.vx, ay = dy * v - a.vy, m = Math.hypot(ax, ay), k = a.queda > 0 ? Math.min(1, 14 * dt / Math.max(.001, m)) : Math.min(1 - Math.exp(-dt * (h ? 11 : 7.5)), (h ? 42 : 32) * dt / Math.max(.001, m)); a.vx += ax * k; a.vy += ay * k; /* chega na velocidade em curva, sem arranque seco */ const s = Math.hypot(a.vx, a.vy); a.x = clamp(a.x + a.vx * dt, -2, 107); a.y = clamp(a.y + a.vy * dt, -2, 70); a.vel = s; a.passo += s * dt * 1.5;
    a.vira = s > (a.vira ? .7 : 1.5); const al = a.vira ? Math.atan2(a.vy, a.vx) : Math.atan2(this.bola.y - a.y, this.bola.x - a.x); let d = al - a.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!(a.acao === 'chuta' || a.acao === 'mergulha')) a.dir += clamp(d * (1 - Math.exp(-dt * (h ? 15 : 7.5))), -dt * (h ? 14 : 9), dt * (h ? 14 : 9)); a.cond = Math.max(35, a.cond - dt * this.ritmo * (.1 + (s / 8) * (s / 8) * .3) * (1.45 - a.j.attr.res * .006));
  }
  ate(a, x, y, dt, corre, folga) { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d < (folga || .25)) return this.ir(a, 0, 0, 0, dt); const v = this.vmax(a, corre) * (this.fase === 'parada' ? 1.22 : 1); this.ir(a, dx / d, dy / d, Math.min(v, d * 3.4), dt); }
  encontro(a) { const B = this.bola, v = this.vmax(a, true); for (let t = 0; t <= 3; t += .12) { const k = B.z > .1 ? t : (1 - Math.exp(-ATR * t)) / ATR, x = B.x + B.vx * k, y = B.y + B.vy * k; if (Math.hypot(x - a.x, y - a.y) <= v * t + .6) { const z = B.z > .1 ? B.z + B.vz * t - G * t * t / 2 : 0; if (z < 2) return { x, y, t }; } } const k = 1 / ATR; return { x: B.x + B.vx * k * .85, y: B.y + B.vy * k * .85, t: 3 + dist(a, B) / v }; }
  mover(dt, ctr) {
    const B = this.bola, com = this.com, dono = com ? com.lado : this.passe ? this.passe.de.lado : this.posse;
    for (const L of ['CASA', 'FORA']) {
      const T = this.T[L], s = L === 'CASA' ? 1 : -1, tem = dono === L, bu = this.u(L, B.x), bv = this.v(L, B.y), lim = this.linha(L), deQuem = new Map(this.chaves(L).filter(k => this.ctl[k]).map(k => [this.ctl[k], k])), meus = [...deQuem.keys()], gk = this.goleiro(L), rivais = this.T[OUTRO[L]].campo;
      let pega = null, cobre = null; const livre = a => a !== gk && a !== com && !meus.includes(a) && a.queda <= 0;
      if (!com) { const v = T.campo.filter(a => a !== gk && a.queda <= 0 && a.sem <= .1).map(a => ({ a, e: this.encontro(a) })).map(x => ({ ...x, q: x.e.t - (T.ia === x.a ? .25 : 0) })).sort((x, y) => x.q - y.q); if (this.passe && this.passe.para && this.passe.para.lado === L) pega = v.find(x => x.a === this.passe.para) || v[0]; else pega = v[0]; }
      else if (!tem) { const lg = x => dist(x, com) - (T.ia === x ? 1.6 : T.ib === x ? .8 : 0), v = T.campo.filter(livre).sort((x, y) => lg(x) - lg(y)); if (!meus.some(m => dist(m, com) <= 7) || (this.ajuda || {})[L] > this.relogio) { pega = v[0] && { a: v[0] }; cobre = T.tatica.pressao >= 0 ? v[1] : null; } else cobre = v[0]; }
      T.ia = pega && pega.a; T.ib = cobre; // quem já vai na bola continua indo: evita o vai e vem
      for (const a of T.campo) {
        if (a === gk && !this.chute && (a.acao === 'mergulha' || a.acao === 'levanta' || a.acao === 'defende' && a.ta < .7)) { a.vx = a.vy = a.vel = 0; if (a.acao === 'levanta' && a.salto) a.y += a.salto.s * dt * 1.15; continue; } // no chão ou encaixando: primeiro levanta
        if (this.fase === 'jogo' && deQuem.has(a)) { const k = deQuem.get(a); this.guiar(a, ctr[k] || NULO, dt, pega, k); continue; } if (a === com) { this.pensar(a, dt); continue; } if (a === gk) { this.agarrar(a, dt); continue; }
        if (pega && pega.a === a) { if (pega.e) this.ate(a, pega.e.x, pega.e.y, dt, true, .15); else { const g = { x: s > 0 ? 0 : 105, y: 34 }, d = Math.hypot(g.x - com.x, g.y - com.y) || 1, p = T.tatica.pressao * .5, longe = this.hum[L] ? 1.5 : 1; this.ate(a, com.x + (g.x - com.x) / d * longe + com.vx * .22, com.y + (g.y - com.y) / d * longe + com.vy * .22, dt, dist(a, com) > 3 || p > 0, .1); if (com.slot[0] !== 'GOL' && dist(a, com) < 1.55 && a.cd <= 0 && this.rng() < dt * (this.hum[L] ? 1.4 : 2.2 * this.niv.bote)) this.bote(a, false); } continue; }
        let [u, v] = M.posTatica(a.slot, bu, bv, tem); u += T.tatica.mentalidade * 3 + (tem ? 0 : T.tatica.linha * 2.5);
        if (a === cobre) { u = Math.max(3, bu - 5); v = bv + (34 - bv) * .25; } else if (tem) {
          if (a.corrida > 0) { a.corrida -= dt; u = Math.max(u + 14, lim - .6); } else if ((a.slot[0] === 'ATA' || a.slot[0] === 'MEI' && a.slot[1] > 44) && bu > 35 && this.rng() < dt * .28) a.corrida = 2.4; if (bu > 78 && a.slot[0] === 'ATA') { u = Math.max(u, 92); v = 34 + (v - 34) * .45; } u = Math.min(u, lim - .7, 101); u += Math.sin(this.relogio * .8 + a.slot[2]) * 1.2; v += Math.cos(this.relogio * .7 + a.slot[2] * 1.7) * 1.4;
        } else { let m = null; for (const r of rivais) { if (r === com || r.slot[0] === 'GOL') continue; const ru = this.u(L, r.x), rv = this.v(L, r.y), d = Math.hypot(ru - u, rv - v); if (d < 9 && (!m || d < m.d)) m = { d, ru, rv }; } if (m && bu < 62) { u += (m.ru - 1.6 - u) * .62; v += (m.rv - v) * .62; } }
        const x = s > 0 ? u : 105 - u, y = s > 0 ? v : 68 - v; this.ate(a, clamp(x, 1, 104), clamp(y, 1, 67), dt, a.trota = Math.hypot(x - a.x, y - a.y) > (a.trota ? 5 : 9) || a.corrida > 0, .6);
      }
    }
    const v = [...this.P.values()]; for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) { const a = v[i], b = v[k], dx = b.x - a.x, dy = b.y - a.y, d = dx * dx + dy * dy; if (d < .72 && d > .0001) { const q = Math.sqrt(d), f = (.85 - q) / 2 / q; a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; } } // ninguém atravessa ninguém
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
      const D = this.pd, B = this.bola; if (g.t === 'm') return feito(); if (D.quem !== a || D.time !== L || !this.meu(a) || D.tipo === 'PENALTI' || D.carga) return feito(); if (D.t < D.pronto || Math.hypot(a.x - B.x, a.y - B.y) > 1.5) return;
      if (g.t === 'c' && D.tipo === 'FALTA' && this.u(L, B.x) > 66) { const gx = this.gol(L).x, m = Math.hypot(g.dx, g.dy) || 1, dx = g.dx / m, dy = g.dy / m, yc = Math.abs(dx) > .1 ? B.y + (gx - B.x) * dy / dx : 34; this.cobrarFalta(a, .5 + clamp(g.f, 0, 1) * .35, { y: clamp((yc - 34) / 3.66, -1.3, 1.3), z: 1.4 }, clamp(g.e || 0, -1, 1) * (L === 'CASA' ? -1 : 1)); }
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
    const yc = a.y + (gx - a.x) * dy / dx; this.chutar(a, .36 + f * .58, clamp((yc - 34) / 3, -1, 1));
    const c = this.chute, e = clamp(+g.e || 0, -1, 1); if (c && Math.abs(e) > .05) { const off = -e * s * clamp(d * .11, 1.2, 3.4); this.bola.vy -= off / c.T; c.cy = 2 * off / (c.T * c.T); c.curva = e; } // sai para o lado da curva e volta para o canto
  }
  pressionar(L, k, a, b, pt) { // sem a bola: quem está mais perto do toque vira o seu jogador e vai apertar quem está com ela
    const S = this.seg[k], p = b || pt; if (!p) return; const rival = this.com && this.com.lado !== L ? this.com : null;
    if (!this.trava) { const so = this.pil[L].length < 2, livre = x => so || !this.pil[L].some(q => q !== k && this.ctl[q] === x), v = this.T[L].campo.filter(x => x.slot[0] !== 'GOL' && x.queda <= 0 && livre(x)), n = b && b.lado === L && b.slot[0] !== 'GOL' && livre(b) ? b : v.sort((x, y) => dist(x, p) - dist(y, p))[0]; if (n && n !== a) { this.ctl[k] = n; this.vez[L] = k; S.tt = this.relogio; S.cand = null; } }
    if (rival) S.pressa = this.relogio + 1.6;
  }
  guiar(a, c, dt, pega, pk) { // comandos da pessoa
    const S0 = this.seg[pk]; if (S0 && S0.pressa > this.relogio && this.com && this.com.lado !== a.lado && Math.hypot(c.x, c.y) <= .25) c = this.dls || c.pes ? { ...c, passe: true } : this.simples ? c : { ...c, drible: true }; // pressão pedida por toque na tela
    if (this.dls || c.pes) return this.guiarDls(a, c, dt, pega, pk);
    if (this.simples) return this.guiarSimples(a, c, dt, pega, pk);
    const L = a.lado, an = this.ant[pk], m = Math.hypot(c.x, c.y), tem = this.com === a, dir = m > .25 ? Math.atan2(c.y, c.x) : a.dir;
    if (!tem && !this.com && this.passe && this.passe.para === a && this.passe.de.lado === L) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .15); } else if (m > .25) this.ir(a, c.x / Math.max(1, m), c.y / Math.max(1, m), this.vmax(a, c.correr && a.cond > 40), dt); else if (!this.com && pega && pega.a === a) this.ate(a, pega.e.x, pega.e.y, dt, true, .15); else if (!tem && !this.com && this.passe && this.passe.para === a) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .15); } else this.ir(a, 0, 0, 0, dt);
    if (tem) {
      if (an.solto && !c.chute) an.solto = false; if (c.chute && !an.solto) { this.carga[pk] = Math.min(1, this.carga[pk] + dt * 1.25); } else if (this.carga[pk] > 0) { const f = this.carga[pk]; this.carga[pk] = 0; this.chutePessoa(a, c, f, dir); } else if (c.passe && !an.passe) this.passar(a, this.alvoPasse(a, dir, false), false, dir); else if (c.enfia && !an.enfia) this.enfiar(a, this.alvoPasse(a, dir, true), dir); else if (c.drible && !an.drible) this.driblar(a, dir); else if (c.lanca && !an.lanca) this.passar(a, this.alvoPasse(a, dir, true), true, dir); else if (a.slot[0] === 'GOL' && (a.dec -= dt) < -4) this.pensar(a, dt, true);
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
      else if (c.passe || m <= .2 && d < 10 || m > .2 && d < 9 && difAng(dir, af) < .95) this.ate(a, fx, fy, dt, true, .05); else if (m > .2) livre(corre); else this.ir(a, 0, 0, 0, dt);
    } else if (!this.com && this.passe && this.passe.para === a) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .1); // o passe é para ele: vai buscar, sem fugir da bola
    } else if (!this.com && pega && (pega.a === a || pega.e && m > .2 && difAng(dir, Math.atan2(this.bola.y - a.y, this.bola.x - a.x)) < 1.2)) { const e = this.encontro(a); if (m > .2 && difAng(dir, Math.atan2(e.y - a.y, e.x - a.x)) > 2.2) livre(corre); else this.ate(a, e.x, e.y, dt, true, .1); // bola solta
    } else if (m > .2) livre(corre); else this.ir(a, 0, 0, 0, dt);
    if (tem) {
      const R = this.perto(a), gol = a.slot[0] === 'GOL'; if (an.solto && !c.chute) an.solto = false; if (A) S.a = this.relogio;
      if (S.a !== undefined && c.passe && this.relogio - S.a > .19) { S.a = undefined; const b = this.alvoPasse(a, dir, true); if (b) { this.enfiar(a, b, dir); } else this.passeFacil(a, dir); this.tabela(a); }
      else if (S.a !== undefined && !c.passe) { S.a = undefined; this.passeFacil(a, dir); this.tabela(a); }
      else if (c.enfia && !an.enfia && !gol) { const b = this.alvoPasse(a, dir, true); if (b) this.enfiar(a, b, dir); else this.passeFacil(a, dir); this.tabela(a); }
      else if (Cc) { if (gol) this.lancarFacil(a, dir); else this.passar(a, this.alvoPasse(a, dir, true), true, dir); this.tabela(a); }
      else if (c.chute && !an.solto) { S.carga = true; this.carga[pk] = Math.min(1, this.carga[pk] + dt * 1.6); if (this.carga[pk] >= 1) { S.carga = false; an.solto = true; this.carga[pk] = 0; this.soltarDls(a, c, 1, dir); } }
      else if (S.carga) { const f = this.carga[pk]; S.carga = false; this.carga[pk] = 0; this.soltarDls(a, c, f, dir); }
      else if (c.drible && !an.drible) this.driblar(a, dir); else if (gol && (a.dec -= dt) < -3) this.pensar(a, dt, true);
      else if (m > .6 && R && R.d < 2.1 && a.cdFinta <= 0 && this.rng() < dt * 3) { const p = Math.atan2(R.a.y - a.y, R.a.x - a.x); if (difAng(p, dir) < 1.1) this.driblar(a, dir + (difAng(p, dir + .5) > difAng(p, dir - .5) ? .5 : -.5)); }
    } else {
      S.a = undefined; S.carga = false; this.carga[pk] = 0; const vem = !this.com && this.passe && this.passe.de.lado === L; if (vem) { if (Bb) this.guarda[pk] = { tipo: 'chute', t: this.relogio }; else if (A) this.guarda[pk] = { tipo: 'passe', t: this.relogio }; }
      else if (rival) { const d = dist(a, rival); if (Bb) this.bote(a, true); else if (d < 1.55 && a.cd <= 0 && !c.drible) { this.bote(a, false); a.cd = Math.max(a.cd, c.passe ? .75 : 1.15); } }
    }
    for (const k of ['passe', 'lanca', 'enfia', 'drible', 'chute']) an[k] = c[k];
  }
  tabela(a) { if (a.slot[0] !== 'GOL' && a.slot[0] !== 'ZAG') a.corrida = Math.max(a.corrida, 1.8); } // quem passou sai correndo para receber de volta
  soltarDls(a, c, f, dir) { // chute com força e canto escolhidos; longe do gol, vira lançamento
    const L = a.lado, g = this.goleiro(OUTRO[L]); if (this.u(L, a.x) < 62 || a.slot[0] === 'GOL') return this.lancarFacil(a, dir); const mira = Math.abs(c.y) > .3 ? Math.sign(c.y) * .88 : g ? (g.y > 34 ? -.84 : .84) : 0; this.chutar(a, .42 + Math.min(.95, f + .12) * .46, mira);
  }
  guiarSimples(a, c, dt, pega, pk) { // só mover, passe e chute: corrida, drible, força, canto e desarme saem sozinhos
    const L = a.lado, an = this.ant[pk], s = L === 'CASA' ? 1 : -1, m = Math.hypot(c.x, c.y), tem = this.com === a, dir = m > .25 ? Math.atan2(c.y, c.x) : tem ? (s > 0 ? 0 : Math.PI) : a.dir, passe = c.passe && !an.passe, chute = c.chute && !an.chute; this.carga[pk] = 0;
    if (!tem && !this.com && this.passe && this.passe.para === a) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .15); } /* o passe é para ele: vai ao encontro da bola, mesmo com a alavanca para outro lado */ else if (m > .25) this.ir(a, c.x / Math.max(1, m), c.y / Math.max(1, m), this.vmax(a, a.cond > 38) * (tem ? .95 : 1), dt); else if (!tem && this.com && this.com.lado !== L) { const k = this.com, g = { x: s > 0 ? 0 : 105, y: 34 }, d = Math.hypot(g.x - k.x, g.y - k.y) || 1; this.ate(a, k.x + (g.x - k.x) / d * .9 + k.vx * .2, k.y + (g.y - k.y) / d * .9 + k.vy * .2, dt, true, .1); } else if (!tem && !this.com && pega && pega.a === a) this.ate(a, pega.e.x, pega.e.y, dt, true, .15); else if (!tem && !this.com && this.passe && this.passe.para === a) { const e = this.encontro(a); this.ate(a, e.x, e.y, dt, true, .15); } else this.ir(a, 0, 0, 0, dt);
    if (tem) {
      const u = this.u(L, a.x), R = this.perto(a); if (an.solto && !c.chute) an.solto = false;
      if (chute && !an.solto) { if (u < 68 || a.slot[0] === 'GOL') this.lancarFacil(a, dir); else this.chuteFacil(a, c); } else if (passe) this.passeFacil(a, dir); else if (a.slot[0] === 'GOL' && (a.dec -= dt) < -2.5) this.pensar(a, dt, true);
      else if (m > .25 && R && R.d < 2 && a.cdFinta <= 0 && this.rng() < dt * 2.2 && difAng(Math.atan2(R.a.y - a.y, R.a.x - a.x), dir) < 1.1) this.driblar(a, dir + (difAng(Math.atan2(R.a.y - a.y, R.a.x - a.x), dir + .5) > difAng(Math.atan2(R.a.y - a.y, R.a.x - a.x), dir - .5) ? .55 : -.55));
    } else { const vem = !this.com && this.passe && this.passe.de.lado === L; if (vem) { if (chute) this.guarda[pk] = { tipo: 'chute', t: this.relogio }; else if (passe) this.guarda[pk] = { tipo: 'passe', t: this.relogio }; } else if (this.com && this.com.lado !== L) { const d = dist(a, this.com); if (chute) this.bote(a, d > 1.7); else if (d < 1.6 && a.cd <= 0) { this.bote(a, false); a.cd = Math.max(a.cd, 1.5); } } }
    for (const k of ['passe', 'lanca', 'enfia', 'drible', 'chute']) an[k] = c[k];
  }
  chuteFacil(a, c) { // canto mais longe do goleiro, ou o que a pessoa apontar; força certa para a distância
    const g = this.goleiro(OUTRO[a.lado]), d = Math.hypot(this.gol(a.lado).x - a.x, 34 - a.y), mira = Math.abs(c.y) > .35 ? Math.sign(c.y) : g ? (g.y > 34 ? -1 : 1) : a.y > 34 ? -1 : 1; this.chutar(a, clamp(.52 + d * .009, .55, .78), mira * .86);
  }
  passeFacil(a, dir) { // na ponta, cruza; com alguém correndo na frente, enfia; senão, toca no mais livre para o lado apontado
    const L = a.lado, u = this.u(L, a.x); if (u > 84 && Math.abs(a.y - 34) > 13) { const b = this.alvoPasse(a, dir, true); if (b && this.u(L, b.x) > 84) return this.passar(a, b, true); }
    const b = this.alvoPasse(a, dir, false) || (this.melhorPasse(a) || {}).b; if (!b) return this.passar(a, null, false, dir); let corta = false; const d = dist(a, b); for (const r of this.T[OUTRO[L]].campo) { const t = clamp(((r.x - a.x) * (b.x - a.x) + (r.y - a.y) * (b.y - a.y)) / (d * d || 1), 0, 1); if (t > .15 && t < .88 && Math.hypot(a.x + (b.x - a.x) * t - r.x, a.y + (b.y - a.y) * t - r.y) < 1.2) corta = true; }
    if (b.corrida > 0 && this.u(L, b.x) > u + 6 && !corta) return this.enfiar(a, b, dir); this.passar(a, b, corta && d > 13 || d > 34, dir);
  }
  lancarFacil(a, dir) { const L = a.lado, v = this.T[L].campo.filter(b => b !== a && b.slot[0] !== 'GOL' && this.u(L, b.x) > this.u(L, a.x) + 14 && this.u(L, b.x) < this.linha(L)).sort((x, y) => this.perto(y).d - this.perto(x).d)[0]; this.passar(a, v || this.alvoPasse(a, dir, true), true, dir); }
  chutePessoa(a, c, f, dir) { if (this.dls) return this.soltarDls(a, c, f, dir); if (this.simples) return this.chuteFacil(a, c); const g = this.gol(a.lado); let mira; if (Math.abs(c.y) > .25) mira = clamp(c.y * 1.15, -1, 1) * .93; else { const y = a.y + Math.tan(clamp(a.lado === 'CASA' ? dir : Math.PI - dir, -1.2, 1.2)) * Math.abs(g.x - a.x); mira = clamp((y - 34) / 3, -.9, .9); } if (this.u(a.lado, a.x) < 55) return this.passar(a, null, true, dir); this.chutar(a, .2 + f * .78, mira); }
  alvoPasse(a, dir, alto) {
    const L = a.lado, u = this.u(L, a.x), lim = this.linha(L), h = this.humano(a); let m = null; if (alto && u > 80 && Math.abs(a.y - 34) > 11) { const b = this.T[L].campo.filter(b => b !== a && this.u(L, b.x) > 86 && Math.abs(b.y - 34) < 14).sort((x, y) => Math.abs(this.u(L, x.x) - 96) + Math.abs(x.y - 34) * .4 - Math.abs(this.u(L, y.x) - 96) - Math.abs(y.y - 34) * .4)[0]; if (b) return b; }
    for (const b of this.T[L].campo) { if (b === a) continue; const d = dist(a, b), an = difAng(Math.atan2(b.y - a.y, b.x - a.x), dir); if (d < 2.5 || d > (alto ? 62 : 46) || an > (h ? 1.15 + .25 * this.aj : 1.15)) continue; const s = (alto ? Math.abs(d - 30) * .5 : Math.max(0, d - 12) * .55 + Math.max(0, 6 - d) + (h ? Math.max(0, d - 22) * 1.1 * this.aj : 0)) + an * (h ? 24 - 8 * this.aj : 24) + (alto ? 0 : this.fechada(a, b) * (h ? 10 + 18 * this.aj : this.simples ? 11 : 0)) + (h ? Math.max(0, 1.8 - this.perto(b).d) * 6 * this.aj : 0) + (this.u(L, b.x) > lim + .3 ? 14 : 0) + (b.slot[0] === 'GOL' ? 8 : 0) - (a.mira === b ? 2.5 : 0); if (!m || s < m.s) m = { b, s }; } if (!alto) a.mira = m && m.b; return m && m.b;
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
      if (d < 31 && this.rng() < (xg > .24 ? .8 : xg * 2.1) * (bl ? .45 : 1)) { const l = g ? (g.y > 34.15 ? -1 : g.y < 33.85 ? 1 : this.rng() < .5 ? 1 : -1) : 1; return this.chutar(a, this.rng.entre(.5, .84), (this.rng() < .78 ? l : -l) * this.rng.entre(.72, .97)); }
      if (u > 84 && Math.abs(a.y - 34) > 14 && this.rng() < .5) { const b = this.alvoPasse(a, a.dir, true); if (b && this.u(L, b.x) > 84) return this.passar(a, b, true); }
      const m = this.melhorPasse(a); if (m && m.s > 1.28 - aperto * .75 + (u > 75 ? .12 : 0)) { if (m.b.corrida > 0 && !m.alto && this.u(L, m.b.x) > 45 && this.rng() < .45) return this.enfiar(a, m.b, 0); return this.passar(a, m.b, m.alto); } if (R && R.d < 2.3 && u > 35 && a.cdFinta <= 0 && this.rng() < (a.j.attr.dri - 45) * .009 * (this.hum[L] ? 1 : 1.5 - this.niv.dec)) { const sg = s > 0 ? 0 : Math.PI, ld = R.a.y > a.y ? -1 : 1; return this.driblar(a, sg + ld * s * .8); }
      let bm = null; for (let k = -4; k <= 4; k++) { const an = (s > 0 ? 0 : Math.PI) + k * .32, px = a.x + Math.cos(an) * 6, py = a.y + Math.sin(an) * 6; if (py < 2 || py > 66 || px < 2 || px > 103) continue; let f = 9; for (const r of this.T[OUTRO[L]].campo) f = Math.min(f, Math.hypot(px - r.x, py - r.y), Math.hypot((px + a.x) / 2 - r.x, (py + a.y) / 2 - r.y) * 1.2); const q = f * .28 + Math.cos(k * .32) * .9 - Math.hypot(this.gol(L).x - px, 34 - py) * .05 * (u > 60 ? 1 : .3); if (!bm || q > bm.q) bm = { q, an }; } a.rumo = bm ? bm.an : s > 0 ? 0 : Math.PI;
    }
    const r = a.rumo === undefined ? (s > 0 ? 0 : Math.PI) : a.rumo; this.ir(a, Math.cos(r), Math.sin(r), this.vmax(a, aperto < .5 && u > 40) * .95, dt);
  }
  agarrar(a, dt) { // goleiro sem a bola
    const L = a.lado, B = this.bola, u = this.u(L, B.x), gx = L === 'CASA' ? 0 : 105, c = this.chute, s = L === 'CASA' ? 1 : -1;
    if (c && c.time !== L) { // pula a tempo de as luvas encontrarem a bola; no gol, cai longe dela
      const p = c.alvo && a.salto; if (!p) return this.ate(a, a.x, clamp(B.y, 31, 37), dt, true, .3); const falta = c.tg - c.t; a.vx = a.vy = 0; if (falta > .42 && c.t < .1) return;
      if (!p.saiu) { p.saiu = true; a.acao = p.parado ? 'defende' : 'mergulha'; a.ta = 0; a.lado_m = p.s; p.de = a.y; p.t0 = c.t; a.dir = s > 0 ? 0 : Math.PI; } const q = clamp((c.t - p.t0) / Math.max(.05, Math.min(.42, c.tg - p.t0)), 0, 1); a.y = p.de + (GK.corpo(p).y - p.de) * q; return;
    }
    const com = this.com, d = Math.hypot(B.x - gx, B.y - 34); if (com && com.lado !== L && (this.saida || {})[L] > this.relogio && u < 30) { if (dist(a, com) < 1.5 && a.cd <= 0) { a.cd = 1; if (this.rng() < .5) { this.ev('DESARME', L, a, { alvo: com.id }); com.sem = .8; return this.tomar(a); } a.queda = .5; } return this.ate(a, com.x, com.y, dt, true, .1); } // o goleiro sai em cima do atacante
    if (a.sem <= 0 && !com && d < 22 && Math.abs(B.y - 34) < 18 && u < 15) { const e = this.encontro(a), r = Math.min(...this.T[OUTRO[L]].campo.map(x => this.encontro(x).t)); if (e.t < r + .15) return this.ate(a, e.x, e.y, dt, true, .1); }
    if (com && com.lado !== L && u < 17 && Math.abs(B.y - 34) < 12) { const z = Math.min(...this.T[L].campo.filter(x => x !== a).map(x => dist(x, com))); if (z > 2.6) { if (dist(a, com) < 1.5 && a.cd <= 0) { a.cd = 1; if (this.rng() < .42 * (this.hum[L] ? 1 : this.niv.gol)) { this.ev('DESARME', L, a, { alvo: com.id }); com.sem = .8; return this.tomar(a); } com.sem = 0; a.queda = .5; } return this.ate(a, B.x - s * .6, B.y + (34 - B.y) * .1, dt, false, .1); } }
    const k = clamp(d * .13, .7, 5.5), al = u > 60 ? [gx + s * 9, 34] : [gx + (B.x - gx) / d * k, 34 + (B.y - 34) / d * k]; this.ate(a, al[0], al[1], dt, false, .08);
  }
  fisica(dt) {
    if (this.maos && this.com !== this.maos) this.maos = null; if (this.maos && this.fase === 'jogo') this.afastar(this.maos, dt); // goleiro com a bola nas mãos: ninguém chega perto
    const B = this.bola, com = this.com; if (com) { const k = Math.min(1, dt * 16), r = .5 + (.5 + .5 * Math.sin(com.passo)) * Math.min(.62, com.vel * .075); if (com.slot[0] === 'GOL' && this.area(com)) { const p = com.salto && (com.acao === 'mergulha' || com.acao === 'levanta') ? com.salto : null, q = !p ? 1 : com.acao === 'levanta' ? Math.min(1, com.ta / .75) : 0, m = (x, y) => x + (y - x) * q; B.x += (com.x + Math.cos(com.dir) * m(.12, .42) - B.x) * k; B.y += ((p ? m(p.y - p.s * .35, com.y) : com.y + Math.sin(com.dir) * .42) - B.y) * (p ? Math.min(1, dt * 11) : k); B.z += (m(.3, 1.42) - B.z) * Math.min(1, dt * 9); this.toque = com.lado; return; } /* nas mãos do goleiro */ B.x += (com.x + Math.cos(com.dir) * r - B.x) * k; B.y += (com.y + Math.sin(com.dir) * r - B.y) * k; B.z = 0; this.toque = com.lado; return this.limites(com.x, com.y); }
    const x0 = B.x, c = this.chute; if (c && c.cy) B.vy += c.cy * dt; B.x += B.vx * dt; B.y += B.vy * dt;
    if (c && c.falta && c.muro && !c.passou && Math.hypot(B.x - c.ini[0], B.y - c.ini[1]) > 8.6) { c.passou = 1; const pulo = 2.05, w = c.muro.map(id => this.P.get(id)).filter(Boolean).find(x => Math.abs(x.y - B.y) < .62 && Math.abs(x.x - B.x) < 1.6); if (w && B.z < pulo) { c.cy = 0; B.vx *= -.3; B.vy = (this.rng() - .5) * 7; B.vz = 2.5; this.toque = w.lado; this.fimChute('BLOQUEADO'); } } if (B.z > 0 || B.vz > 0) { B.vz -= G * dt; B.z += B.vz * dt; if (B.z <= 0) { B.z = 0; if (B.vz < -2.2) { B.vz *= -.48; B.vx *= .78; B.vy *= .78; } else B.vz = 0; } } else { const k = Math.exp(-ATR * dt); B.vx *= k; B.vy *= k; }
    if (this.fase !== 'jogo') return; const v = Math.hypot(B.vx, B.vy);
    if (c) { c.t += dt; if (c.defende && c.t >= c.tg) return this.defesa(c); if (c.t > 3 || v < 3) this.fimChute('FORA'); }
    if (B.x > 1 && B.x < 104) { // quem alcança a bola
      const z = B.z, q = [...this.P.values()].filter(a => a.sem <= 0 && a.queda <= 0 && dist(a, B) < (a.slot[0] === 'GOL' && this.area(a) ? 1.4 : z > 1.1 ? 1.1 : .95) && z < (a.slot[0] === 'GOL' && this.area(a) ? 2.9 : 2.35)).sort((a, b) => dist(a, B) - dist(b, B) - (z > 1.1 ? (a.j.attr.cab - b.j.attr.cab) * .006 : 0));
      for (const a of q) {
        const gk = a.slot[0] === 'GOL' && this.area(a);
        if (this.chute) { if (a.lado === this.chute.time || gk || z > 2 || dist(a, B) > .75) continue; a.sem = .5; if (this.rng() < .5) { this.fimChute('BLOQUEADO'); this.toque = a.lado; B.vx *= this.rng.entre(-.3, .35); B.vy = B.vy * .3 + this.rng.entre(-9, 9); B.vz = this.rng.entre(0, 4); return; } continue; }
        if (gk) return this.tomar(a); const amigo = this.passe && this.passe.de.lado === a.lado, g = this.gol(a.lado), dg = Math.hypot(g.x - a.x, 34 - a.y);
        if (z > 1.15) { if (amigo && dg < 14 && Math.abs(a.y - 34) < 11) { const p = this.passe; if (p.imp && p.para === a) return this.tomar(a); this.ultPasse = { de: p.de, para: a }; this.ev('CRUZAMENTO', a.lado, p.de, { alvo: a.id, pos_inicio: [p.x, p.y] }); this.passe = null; const ct = this.hum[a.lado] && this.ctr[this.piloto(a)] || NULO, l = Math.abs(ct.y) > .25 ? Math.sign(ct.y) : this.rng() < .5 ? -1 : 1; this.chutar(a, this.rng.entre(.2, .62), l * this.rng.entre(.45, .95), true); this.ultPasse = null; return; }
          if (!amigo && this.u(a.lado, a.x) < 30) { a.acao = 'cabeceia'; a.ta = 0; a.sem = .5; this.ev('CORTE', a.lado, a); this.passe = null; this.toque = a.lado; const s = a.lado === 'CASA' ? 1 : -1, an = this.rng.entre(-.9, .9); Object.assign(B, { vx: s * Math.cos(an) * 13, vy: Math.sin(an) * 13, vz: 5 }); return; } if (this.rng() < .55) { a.acao = 'cabeceia'; a.ta = 0; a.sem = .25; B.vx *= .25; B.vy *= .25; B.vz = -1; this.toque = a.lado; return; } a.sem = .3; continue; }
        const p = amigo ? (this.passe.para === a ? 1 : .9) : this.passe ? .3 + a.j.attr.des * .003 - Math.max(0, v - 9) * .025 - (dist(a, B) > .7 ? .12 : 0) : .97; if (this.rng() < p) return this.tomar(a); a.sem = .3; if (!amigo && this.rng() < .4) { B.vx *= .5; B.vy = B.vy * .5 + this.rng.entre(-3, 3); this.toque = a.lado; this.passe = null; return; }
      }
    }
    this.limites(B.x, B.y, x0);
  }
  defesa(c) { const g = this.goleiro(OUTRO[c.time]), B = this.bola; if (!g) return; this.fimChute('DEFENDIDO'); this.ev('DEFESA', g.lado, g, { resultado: c.p < .6 ? 'DIFICIL' : 'SIMPLES', xg: c.xg, relevancia: 30 + (1 - c.p) * 40 }); this.toque = g.lado; this.evento = { tipo: 'DEFESA', time: g.lado, autor: g.id }; if (!c.pen && this.rng() < clamp(.28 + c.p * .62 - Math.max(0, Math.hypot(B.vx, B.vy) - 25) * .03, .1, .9)) { const ac = g.acao, ta = g.ta; this.tomar(g); g.acao = ac; g.ta = ta; g.dec = .6; return; } // encaixou
    const s = g.lado === 'CASA' ? 1 : -1, fora = Math.sign(c.yk - 34 || 1), canto = Math.abs(c.yk - 34) > 2 && this.rng() < .5; g.sem = .9; Object.assign(B, canto ? { vx: -s * 4, vy: fora * this.rng.entre(9, 12), vz: this.rng.entre(1, 3) } : { vx: s * this.rng.entre(4, 10), vy: fora * this.rng.entre(5, 11), vz: this.rng.entre(1, 4) }); } // espalma para escanteio ou para o lado, nunca para dentro
  limites(x, y, x0) {
    const B = this.bola; if (this.fase !== 'jogo') return;
    if (B.x < 0 || B.x > 105) {
      const l = B.x < 0 ? 'CASA' : 'FORA', at = OUTRO[l], gx = B.x < 0 ? 0 : 105, dy = Math.abs(B.y - 34);
      if (!this.com && dy < 3.82 && B.z < 2.58 && (dy > 3.6 || B.z > 2.4)) { this.fimChute('TRAVE'); this.aoSom('trave'); B.x = gx + (gx ? -.2 : .2); B.vx *= -.45; B.vy = B.vy * .6 + this.rng.entre(-4, 4); return; }
      if (dy <= 3.66 && B.z <= 2.44) return this.marcar(at); this.fimChute('FORA'); const ult = this.toque; this.com = null; const yy = B.y < 34 ? .4 : 67.6; this.evento = { tipo: 'FORA', time: at };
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
    const dv = this.duvida; if (dv && dv.time === L && !this.revisto && this.relogio - dv.t < 14) { const c = this.chute, ok = dv.m <= .1, A = this.donoDoGol(L), bx = { ...this.bola }; Object.assign(this.bola, { vx: 0, vy: 0, vz: 0, z: 0 });
      return this.revisar('GOL', L, A, ok, 'impedimento', () => { this.revisto = true; this.chute = c; Object.assign(this.bola, { x: bx.x, y: bx.y }); this.marcar(L); this.revisto = false; }, () => { this.chute = null; this.parar('FALTA', OUTRO[L], clamp(L === 'CASA' ? dv.u : 105 - dv.u, 2, 103), 34); }); }
    const B = this.bola, c = this.chute, pen = c && c.pen, autor = this.donoDoGol(L), p = !pen && this.ultChute && this.ultChute.autor === autor ? this.passeAntes : null, antes = { ...this.placar }; if (c) this.fimChute('GOL');
    this.placar[L]++; const eu = this.placar[L], ele = this.placar[OUTRO[L]]; this.golDe = L; const e = this.ev('GOL', L, autor, { assistencia: p && p !== autor ? p.id : null, placar: [this.placar.CASA, this.placar.FORA], penalti: !!pen, relevancia: 100, empatou: eu === ele, virou: false }); this.evento = e; this.posse = L; if (antes[L] < antes[OUTRO[L]] && eu > ele) e.virou = true;
    this.fase = 'gol'; this.tm = 3.4; this.com = null; this.autorGol = autor; this.replay = this.fitas.slice(-130); Object.assign(B, { vx: 0, vy: 0, vz: 0, z: 0 });
  }
  festa(dt) { const L = this.golDe, x = L === 'CASA' ? 99 : 6, y = this.bola.y > 34 ? 61 : 7, A = this.autorGol; let k = 0; for (const a of this.P.values()) { a.queda = 0; if (a.lado !== L) { if (a.acao === 'mergulha' && this.tm > 1.5) { a.vel = 0; continue; } if (a.acao !== 'lamenta') { a.acao = 'lamenta'; a.ta = 0; } this.ir(a, 0, 0, 0, dt); continue; } if (a.slot[0] === 'GOL') { this.ir(a, 0, 0, 0, dt); continue; } k++; this.ate(a, a === A ? x : x + (L === 'CASA' ? -1 : 1) * (2 + k % 3 * 1.7), a === A ? y : y + (k - 5) * 1.5, dt, true, .6); if (a.acao !== 'comemora') { a.acao = 'comemora'; a.ta = 0; } } }
  cobrar(dt, ctr) {
    const D = this.pd, q = D.quem, B = this.bola, L = D.time; D.t += dt; const pk = q ? this.piloto(q) : L; if (!q || !this.P.has(q.id)) return this.parar(D.tipo, L, B.x, B.y); for (const a of this.P.values()) { const p = D.alvos.get(a); if (p) { this.ate(a, p[0], p[1], dt, true, .2); if (D.t > (this.esperaCobrar(D) < 9 ? 1.3 : 2.6) && a === q && Math.hypot(p[0] - a.x, p[1] - a.y) > 1) { a.x = p[0]; a.y = p[1]; } } }
    const chegou = Math.hypot(q.x - B.x, q.y - B.y) < 1.5; if (D.t < D.pronto || !chegou) { if (this.meu(q)) { const c = ctr[pk] || NULO; Object.assign(this.ant[pk], { passe: c.passe, lanca: c.lanca }); } return; } const fim = () => { q.sem = .9; this.posse = L; }, s = L === 'CASA' ? 1 : -1; q.dir = D.tipo === 'LATERAL' ? (B.y < 34 ? Math.PI / 2 : -Math.PI / 2) : q.dir;
    if (D.tipo === 'PENALTI') { // a câmera fica atrás do cobrador: esquerda e direita são as da tela
      const R = OUTRO[L], cd = this.chaves(R).map(k => ctr[k]).find(c => c && Math.hypot(c.x, c.y) > .3) || NULO; if (this.hum[R] && !this.trava) { if (Math.abs(cd.x) > .3) this.defPen = Math.sign(cd.x) * s; else if (Math.abs(cd.y) > .3) this.defPen = 0; }
      if (this.meu(q) && D.t < 14) {
        const c = ctr[pk] || NULO, an = this.ant[pk], M2 = D.mira; M2.y = clamp(M2.y + c.x * s * dt * 1.5, -1.08, 1.08); M2.z = clamp(M2.z - c.y * dt * 2.4, .15, 2.6); if ((c.chute && !an.chute || c.passe && !an.passe) && D.t > D.pronto + .15) { an.chute = an.passe = true; an.solto = true; this.chutar(q, .6, M2.y, false, M2.z); fim(); } else { an.chute = c.chute; an.passe = c.passe; } return;
      }
      if (this.hum[R] && !this.trava && D.t < D.pronto + 1.6) return; // tempo para a pessoa escolher o canto do goleiro
      return this.chutar(q, .6, (this.rng.int(3) - 1) * this.rng.entre(.6, .88), false, this.rng() < .4 ? this.rng.entre(1.5, 2.1) : this.rng.entre(.2, .6)), fim();
    }
    if (D.tipo === 'FALTA' && this.meu(q) && this.u(L, B.x) > 66 && D.t < 25) { // falta como no FIFA: mira no gol, segura para a força e gira a alavanca para o efeito
      const c = ctr[pk] || NULO, an = this.ant[pk], M2 = D.mira; D.falta = 1;
      if (!D.carga) { M2.y = clamp(M2.y + c.x * s * dt * 1.2, -1.45, 1.45); M2.z = clamp(M2.z - c.y * dt * 2, .2, 2.75); if (c.chute && !an.chute && D.t > D.pronto + .2) { D.carga = .01; D.curva = 0; }
        else if (c.passe && !an.passe || c.lanca && !an.lanca) { const alto = !(c.passe && !an.passe), dir = Math.atan2(34 - B.y, this.gol(L).x - B.x); this.passar(q, alto ? this.naArea(L) : this.alvoPasse(q, dir, false), alto, dir); fim(); } }
      else if (c.chute) { D.carga = Math.min(1.2, D.carga + dt * .85); D.curva = clamp(D.curva + c.x * s * dt * 2.4, -1, 1); }
      else { this.cobrarFalta(q, D.carga, M2, D.curva || 0); D.carga = 0; an.solto = true; fim(); }
      an.chute = c.chute; an.passe = c.passe; an.lanca = c.lanca; return;
    }
    if (this.meu(q) && D.t < this.esperaCobrar(D)) {
      const c = ctr[pk] || NULO, an = this.ant[pk], m = Math.hypot(c.x, c.y), dir = m > .25 ? Math.atan2(c.y, c.x) : D.tipo === 'LATERAL' ? q.dir : Math.atan2(34 - B.y, this.gol(L).x - B.x), pode = D.tipo === 'PENALTI' || D.tipo === 'FALTA' && this.u(L, B.x) > 66;
      if (c.chute && pode) this.carga[pk] = Math.min(1, this.carga[pk] + dt * 1.25); else if (this.carga[pk] > 0) { const f = this.simples && !this.dls ? .6 : this.carga[pk]; this.carga[pk] = 0; this.chutar(q, .2 + f * .78, this.simples && Math.abs(c.y) <= .25 ? (this.rng() < .5 ? -.86 : .86) : Math.abs(c.y) > .25 ? clamp(c.y * 1.1, -1, 1) * .93 : 0); fim(); }
      else if (D.tipo !== 'PENALTI' && (c.passe && !an.passe || (c.lanca && !an.lanca || c.chute) && D.tipo !== 'LATERAL')) { const alto = !(c.passe && !an.passe); this.passar(q, D.tipo === 'ESCANTEIO' && alto ? this.naArea(L) : this.alvoPasse(q, dir, alto), alto, dir); fim(); } an.passe = c.passe; an.lanca = c.lanca; return;
    }
    const xg = this.xg(q); if (D.tipo === 'FALTA' && this.u(L, B.x) > 76 && xg > .04 && this.rng() < .75) this.chutar(q, this.rng.entre(.6, .82), (this.rng() < .5 ? -1 : 1) * this.rng.entre(.7, .95)); else if (D.tipo === 'ESCANTEIO') this.passar(q, this.naArea(L), true); else { const m = this.melhorPasse(q), v = D.tipo === 'LATERAL' || D.tipo === 'SAIDA' ? this.T[L].campo.filter(a => a !== q).sort((a, b) => dist(a, q) - dist(b, q)).slice(0, 3)[this.rng.int(3)] : null; this.passar(q, v || (m && m.b), !v && (!m || m.alto), s > 0 ? 0 : Math.PI); } fim();
  }
  esperaCobrar(D) { // quanto a cobrança espera a pessoa; lateral, tiro de meta e falta longe do gol saem sozinhos, sem parar o jogo
    if (!(this.simples || this.dls) || this.trava) return 9; const t = D.tipo; return t === 'LATERAL' || t === 'TIRO_META' ? 2.1 : t === 'FALTA' ? 2.5 : t === 'SAIDA' ? 3.2 : t === 'ESCANTEIO' ? 5 : 9;
  }
  naArea(L) { const v = this.T[L].campo.filter(a => a !== this.pd.quem && a.slot[0] !== 'GOL' && this.u(L, a.x) > 84); return v.length ? v.sort((a, b) => b.j.attr.cab - a.j.attr.cab)[Math.min(v.length - 1, this.rng.int(3))] : null; }
  filmar(dt) { this.tFita += dt; if (this.tFita < 1 / 30) return; this.tFita = 0; this.fitas.push({ bola: { ...this.bola }, posse: this.posse, evento: this.evento, P: [...this.P.values()].map(a => ({ id: a.id, lado: a.lado, j: a.j, slot: a.slot, x: a.x, y: a.y, vel: a.vel, dir: a.dir, passo: a.passo, acao: a.acao, ta: a.ta, lado_m: a.lado_m, salto: a.salto, forca: a.forca, ginga: a.ginga, tg: a.tg, gs: a.gs })) }); if (this.fitas.length > 170) this.fitas.shift(); }
  // ---------- nota de quem joga com um atleta só ----------
  get nota() { return this.nt ? Math.round(this.nt.v * 10) / 10 : null; }
  ponto(d, txt, T) { T = T || this.trava; const N = T && T.nt; if (!N || !d) return; if (d > 0 && N.v > 8.5) d *= .6; N.v = clamp(N.v + d, 3, 10); if (Math.abs(d) >= .045) N.lances.push({ m: (this.periodo - 1) * 45 + Math.min(45, Math.floor(this.min) + 1), d: Math.round(d * 100) / 100, txt }); if (this.aoNota) this.aoNota(d, txt, T); }
  avaliar(e, T) { // cada coisa que você faz mexe na nota na hora
    const N = T.nt, id = T.id, L = T.L, a = this.P.get(id), ponto = (d, txt) => this.ponto(d, txt, T); if (!a || !e.time) return; const eu = e.autor === id, meuTime = e.time === L, def = a.slot[0] === 'ZAG' || a.slot[0] === 'LAT', conta = k => { const n = N.n[k] = (N.n[k] || 0) + 1; return 1 / (1 + (n - 1) * .09); };
    if (e.tipo === 'PASSE' && eu) { const av = this.u(L, e.pos_fim[0]) - this.u(L, e.pos_inicio[0]); ponto((av > 10 ? .09 : .05) * conta('passe'), av > 10 ? 'Passe para a frente' : 'Passe certo'); }
    else if (e.tipo === 'CRUZAMENTO' && eu) ponto(.12 * conta('cruz'), 'Bola longa certa');
    else if (e.tipo === 'DRIBLE') { if (eu && e.resultado === 'CERTO') ponto(.16 * conta('drible'), 'Drible'); else if (e.alvo === id) ponto(-.06, 'Foi driblado'); }
    else if (e.tipo === 'DESARME') { if (eu) ponto(.24 * conta('desarme'), 'Roubou a bola'); else if (e.alvo === id) ponto(-.1, 'Perdeu a bola'); }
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
Arcade.NIVEL = NIVEL; raiz.WFM.Arcade = Arcade;
if (typeof module !== 'undefined' && module.exports) module.exports = Arcade;
})(typeof window !== 'undefined' ? window : globalThis);
