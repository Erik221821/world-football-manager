/* PARTIDA EM VÁRIOS APARELHOS (sem tela e sem conexão): um aparelho joga de verdade; os outros recebem fotos do jogo e desenham entre uma e outra. */
(function (raiz) {
'use strict';
const A = raiz.WFM.Arcade, MODS = ['vel', 'chute', 'passe', 'drible', 'folego', 'defesa'], PEDE = new Set(['pe', 'frente', 'lanca', 'cruza', 'tabela']), r2 = v => v === undefined || v === null ? null : Math.round(v * 100) / 100, TXT = ['passe', 'chute', 'lanca', 'enfia', 'drible', 'correr', 'troca', 'pes'], giro = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;
// ---------- quem joga de verdade ----------
function foto(J, t) {
  const id = a => a ? a.id : null, pd = J.pd, T = J.T;
  return { t: Math.round(t), f: J.fase, pe: J.periodo, mi: r2(J.min), pl: [J.placar.CASA, J.placar.FORA], b: ['x', 'y', 'z', 'vx', 'vy', 'vz'].map(k => r2(J.bola[k])), po: J.posse, co: id(J.com), pa: J.passe ? J.passe.de.lado : null, pen: J.chute && J.chute.pen ? J.chute.time : null, ev: J.evento, dp: J.defPen === undefined ? null : J.defPen, gd: J.golDe || null, ag: id(J.autorGol), tf: [T.CASA.formacao, T.FORA.formacao, T.CASA.tatica.mentalidade, T.FORA.tatica.mentalidade, T.CASA.subs, T.FORA.subs],
    pd: J.fase === 'parada' && pd ? { tipo: pd.tipo, time: pd.time, quem: id(pd.quem), mira: { y: r2(pd.mira.y), z: r2(pd.mira.z) }, modo: pd.modo || null, alvo: pd.alvo ? { x: r2(pd.alvo.x), y: r2(pd.alvo.y) } : null, carga: r2(pd.carga || 0), curva: r2(pd.curva || 0), ideal: r2(pd.ideal || 0), baixo: !!pd.baixo, falta: pd.falta || 0, t: r2(pd.t), pronto: pd.pronto } : null, // a cobrança inteira: alvo, força e efeito aparecem também no aparelho do amigo
    ct: Object.fromEntries(J.todos.map(k => [k, [id(J.ctl[k]), r2(J.carga[k] || 0)]])), // quem cada pessoa controla e a barra de força (antes ficava preso no comentário e o amigo não via o próprio jogador)
    P: [...J.P.values()].map(a => [a.id, a.lado === 'CASA' ? 0 : 1, a.slot, r2(a.x), r2(a.y), r2(a.vel), r2(a.dir), r2(a.passo), a.acao, r2(a.ta), a.lado_m, a.salto || null, r2(a.forca), a.ginga || null, r2(a.tg), a.gs === undefined ? null : a.gs, Math.round(a.cond), a.am, a.marca, r2(a.queda), a.pede || null, r2(a.zDom || 0), a.pulo === undefined ? null : r2(a.pulo)]),
    im: (J.ativos ? J.ativos() : []).map(x => [x.L, x.id, x.icone, x.nome, r2(x.fim - J.relogio), x.dur, x.n]) }; // impulsos valendo: o amigo vê o ícone e o tempo no placar
}
class Entradas { // comandos que chegam de fora: um toque rápido vale pelo menos por uma leitura
  constructor() { this.c = {}; this.t = {}; }
  chegou(k, v) {
    const n = { x: Math.max(-1, Math.min(1, +v.x || 0)), y: Math.max(-1, Math.min(1, +v.y || 0)) }, d = Math.hypot(n.x, n.y), t = this.t[k] = this.t[k] || {}; if (d > 1) { n.x /= d; n.y /= d; }
    TXT.forEach((b, i) => { n[b] = !!(v.b & 1 << i); if (n[b]) t[b] = true; }); const g = gesto(v.g); if (g) n.gesto = g; const m = impulso(v.i); if (m) n.imp = m; this.c[k] = n;
  }
  ler(k) { const c = this.c[k]; if (!c) return { x: 0, y: 0 }; const r = { ...c, ...this.t[k] }; this.t[k] = {}; return r; }
  tirar(k) { delete this.c[k]; delete this.t[k]; }
}
const comando = c => { const r = { x: r2(c.x || 0), y: r2(c.y || 0), b: TXT.reduce((s, b, i) => s | (c[b] ? 1 << i : 0), 0) }, g = c.gesto; if (g && g.n) r.g = [g.n, g.t, g.id === undefined ? null : g.id, r2(g.px), r2(g.py), r2(g.f), r2(g.dx), r2(g.dy), r2(g.e)]; const m = c.imp; if (m && m.n) r.i = [m.n, m.nome, m.icone, m.dur, ...MODS.map(k => r2((m.mods || {})[k] || 1))]; return r; }; // o impulso usado no aparelho do amigo vai junto com os botões
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : undefined, gesto = g => { // toque na tela do celular (passe no colega, por cima ou chute): vai junto com os botões
  if (!Array.isArray(g) || !Number.isFinite(g[0]) || !['p', 'a', 'c', 'm'].includes(g[1])) return null; return { n: g[0], t: g[1], id: typeof g[2] === 'string' || typeof g[2] === 'number' ? g[2] : null, px: num(g[3]), py: num(g[4]), f: num(g[5]) || 0, dx: num(g[6]) || 0, dy: num(g[7]) || 0, e: num(g[8]) || 0 };
};
A.prototype.entrarPiloto = function (k, id) { // um amigo entra com o jogo andando
  const L = k.slice(0, 4); if (this.hum[L] && this.pil[L].includes(k)) return; const v = this.hum[L] ? this.pil[L] : []; this.hum[L] = this.hum[L] || true; this.hum[k] = true; this.pil[L] = [...v, k].sort();
  this.todos = [...this.pil.CASA, ...this.pil.FORA]; this.ant[k] = {}; this.carga[k] = 0; this.guarda[k] = null; this.seg[k] = {}; this.ctl[k] = null; if (id) this.travar(L, id, k);
};
A.prototype.largarPiloto = function (k) { // e sai: o computador ou outro amigo assume
  const L = k.slice(0, 4); if (!this.pil[L].includes(k)) return; const v = this.pil[L].filter(x => x !== k); this.soltar(k); this.ctl[k] = null; this.carga[k] = 0; if (k !== L) delete this.hum[k]; if (v.length) this.pil[L] = v; else { this.hum[L] = false; this.pil[L] = [L]; }
  this.todos = [...this.pil.CASA, ...this.pil.FORA]; if (this.vez[L] === k) this.vez[L] = this.pil[L][0];
};
// ---------- quem desenha de longe e manda comandos ----------
/* Folga: milésimos guardados para o movimento sair liso. Acompanha a conexão: perto do mínimo quando as fotos chegam no ritmo (jogo mais
   vivo), e cresce na hora em que o Wi-Fi oscila (sem engasgar), voltando aos poucos. */
const FOLGA = { min: 42, max: 240, ini: 85 };
function medidor() {
  let base = null, jit = 0, ritmo = 33, ut = null; const v = []; const q = { folga: FOLGA.ini, n: 0, chegou(t, agora) { const d = agora - t; if (base === null || d < base) base = d; else base += Math.min(.25, (d - base) * .002); if (ut !== null && t > ut && t - ut < 400) ritmo += (t - ut - ritmo) * .1; ut = t; const a = d - base; v[q.n++ % 120] = a; if (q.n % 6 === 0) jit = v.slice().sort((x, y) => x - y)[Math.floor(v.length * .93)]; /* as últimas 120 fotos, uns 4 s: um engasgo só não segura o jogo atrasado */ if (q.n > 12) q.folga = Math.max(FOLGA.min, Math.min(FOLGA.max, ritmo + 8 + jit * 1.15)); return q.folga; } }; return q;
}
const relogio = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
function remoto(cfg, o) {
  const atraso = () => o.atraso || md.folga;
  const J = new A(cfg, o); const md = medidor(); let fila = [], ev = [], rt = null, resumo = null, txtEv = '', pronto = false; J.eventos = []; J.ctl = {}; J.travas = {}; if (o.preso) { J.trava = { ...o.preso, nt: { v: o.preso.v || 6, n: {}, lances: [] } }; J.nt = J.trava.nt; J.notou = m => { J.nt.v = m.v; if (m.l) J.nt.lances.push(m.l); if (J.aoNota) J.aoNota(m.d, m.x, J.trava); }; }
  J.medidor = md; J.receber = f => { J.recebeu = 1; if (fila.length && f.t <= fila[fila.length - 1].t) return; md.chegou(f.t, o.agora ? o.agora() : relogio()); fila.push(f); if (fila.length > 90) fila.splice(0, fila.length - 90); if (rt === null) { rt = f.t - atraso(); por(f, f, 0); } }; // foto que chega fora de ordem já não serve
  J.lance = (t, e) => ev.push([t, e]); J.ruido = (t, s) => ev.push([t, null, s]); J.sumula = p => { if (p) resumo = p; }; J.limpar = () => { fila = []; rt = null; };
  J.partida = () => resumo ? { ...resumo, cfg } : A.prototype.partida.call(J); J.segundoTempo = () => {}; J.modo = () => {}; // quem abriu a partida decide os comandos
  J.trocar = (L, sai, entra) => { const T = J.T[L]; if (!sai || !entra || T.subs >= T.maxSubs) return false; o.pedir({ t: 'troca', L, sai, entra }); return true; };
  J.formar = (L, f, tat) => { if (f) J.T[L].formacao = f; if (tat) Object.assign(J.T[L].tatica, tat); o.pedir({ t: 'formar', L, f: f || null, tat: tat || null }); };
  function por(a, b, f) { // a = foto de agora, b = a seguinte, f = quanto já passou entre as duas
    const N = new Map(b.P.map(x => [x[0], x])), vivos = new Set(), m = (x, y) => x + (y - x) * f, antes = J.fase; J.periodo = a.pe; J.min = a.mi; J.placar.CASA = a.pl[0]; J.placar.FORA = a.pl[1]; J.posse = a.po; J.defPen = a.dp; J.golDe = a.gd;
    const g = Math.hypot(b.b[0] - a.b[0], b.b[1] - a.b[1]) > 8 ? 0 : f; ['x', 'y', 'z'].forEach((k, i) => { J.bola[k] = a.b[i] + (b.b[i] - a.b[i]) * g; }); J.bola.vx = a.b[3]; J.bola.vy = a.b[4]; J.bola.vz = a.b[5];
    for (const q of a.P) {
      let j = J.P.get(q[0]); const L = q[1] ? 'FORA' : 'CASA', T = J.T[L]; if (!j) { const d = T.time.jogadores.find(x => x.id === q[0]); if (!d) continue; j = J.criar(d, L, q[2]); T.campo.push(j); T.banco = T.banco.filter(x => x.id !== d.id); } vivos.add(q[0]);
      const n = N.get(q[0]) || q, perto = Math.hypot(n[3] - q[3], n[4] - q[4]) < 3; j.slot = q[2]; j.x = perto ? m(q[3], n[3]) : q[3]; j.y = perto ? m(q[4], n[4]) : q[4]; j.vel = m(q[5], n[5]); j.dir = giro(q[6], n[6], f); j.passo = m(q[7], n[7]); j.vx = Math.cos(j.dir) * j.vel; j.vy = Math.sin(j.dir) * j.vel;
      j.acao = q[8]; j.ta = q[8] === n[8] && n[9] >= q[9] ? m(q[9], n[9]) : q[9]; j.lado_m = q[10]; j.salto = q[11]; j.forca = q[12]; j.ginga = q[13]; j.tg = q[13] && n[13] === q[13] && n[14] >= q[14] ? m(q[14], n[14]) : q[14]; j.gs = q[15]; j.cond = q[16]; j.am = q[17]; j.marca = q[18]; j.queda = q[19]; j.pede = PEDE.has(q[20]) ? q[20] : null; j.zDom = +q[21] || 0; j.pulo = q[22] === null || q[22] === undefined ? undefined : +q[22];
    }
    for (const [id, j] of [...J.P]) if (!vivos.has(id)) { J.P.delete(id); const T = J.T[j.lado]; T.campo = T.campo.filter(x => x !== j); }
    ['CASA', 'FORA'].forEach((L, i) => { const T = J.T[L]; T.formacao = a.tf[i]; T.tatica.mentalidade = a.tf[i + 2]; T.subs = a.tf[i + 4]; }); J.com = J.P.get(a.co) || null; J.passe = a.pa ? { de: { lado: a.pa } } : null; J.chute = a.pen ? { pen: true, time: a.pen } : null; J.autorGol = J.P.get(a.ag) || null; if (a.pd) J.pd = { ...a.pd, quem: J.P.get(a.pd.quem) || null };
    const tx = JSON.stringify(a.ev); if (tx !== txtEv) { txtEv = tx; J.evento = a.ev || { tipo: 'PASSE' }; } for (const k in a.ct) { J.ctl[k] = J.P.get(a.ct[k][0]) || null; J.carga[k] = a.ct[k][1]; }
    const eu = J.ctl[o.eu]; if (eu && eu.marca !== 1 && eu.marca !== 2) for (const p of J.P.values()) if (p !== eu && p.lado === eu.lado && (p.marca === 1 || p.marca === 2)) { const q = p.marca; p.marca = eu.marca || 4; eu.marca = q; break; } // o meu anel é sempre o mais forte
    J.impulsos = Array.isArray(a.im) ? a.im.filter(x => Array.isArray(x) && (x[0] === 'CASA' || x[0] === 'FORA')).map(x => ({ L: x[0], id: x[1], icone: String(x[2] || '⚡').slice(0, 4), nome: String(x[3] || '').slice(0, 40), fim: J.relogio + (+x[4] || 0), dur: +x[5] || 60, n: x[6], mods: {} })) : [];
    J.fase = a.f; if (a.f === 'gol' && antes !== 'gol') J.replay = J.fitas.slice(-130);
  }
  J.atualizar = dt => {
    if (!fila.length) return; const ult = fila[fila.length - 1].t, alvo = ult - atraso(); if (rt === null || Math.abs(alvo - rt) > 400) rt = alvo; else { rt += dt * 1000; rt = Math.min(ult, rt + (alvo - rt) * Math.min(1, dt * 1.5)); }
    while (fila.length > 2 && fila[1].t <= rt) fila.shift(); const a = fila[0], b = fila[1] || a; por(a, b, b.t <= a.t ? 0 : Math.max(0, Math.min(1, (rt - a.t) / (b.t - a.t))));
    while (ev.length && ev[0][0] <= rt + 5) { const [, e, s] = ev.shift(); if (e) { J.eventos.push(e); J.aoEvento(e); } else J.aoSom(s); } J.relogio += dt; J.filmar(dt);
  };
  return J;
}
const impulso = v => { if (!Array.isArray(v) || !Number.isFinite(v[0])) return null; const mods = {}; MODS.forEach((k, i) => { mods[k] = Math.max(1, Math.min(1.3, +v[4 + i] || 1)); }); return { n: v[0], nome: String(v[1] || 'Impulso').slice(0, 40), icone: String(v[2] || '⚡').slice(0, 4), dur: Math.max(5, Math.min(600, +v[3] || 60)), mods }; };
raiz.WFM.ArcadeRede = { foto, remoto, Entradas, comando, medidor, FOLGA };
if (typeof module !== 'undefined' && module.exports) module.exports = raiz.WFM.ArcadeRede;
})(typeof window !== 'undefined' ? window : globalThis);
