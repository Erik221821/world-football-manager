/* JOGAR COM AMIGOS: cada pessoa no seu aparelho, todas na mesma carreira. Dois jeitos:
   - pela internet (jogo aberto pelo site https): quem cria a sala recebe um código e um link; os aparelhos se ligam direto (WebRTC/PeerJS)
     e o navegador de quem criou faz o papel do servidor;
   - na mesma rede (JOGAR-COM-AMIGOS.bat, http): o servidor local repassa os recados.
   Aberto pelo arquivo, este código não conecta em nada. */
(function (W) {
'use strict';
const WF = W.WFM, K = WF.Carreira, X = WF.RedeDados, AR = WF.ArcadeRede, U = () => WF.UI, V = () => WF.Visual, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LAN = location.protocol === 'http:' && 'WebSocket' in W, NET = !LAN && location.protocol === 'https:' && typeof W.Peer === 'function' && 'RTCPeerConnection' in W, PODE = LAN || NET, AQUI = LAN && /^(localhost|127\.)/.test(location.hostname), SITE = 'https://erik221821.github.io/world-football-manager/', $ = s => document.querySelector(s), clone = X.copia;
let ws = null, eu = null, mestre = false, codigo = '', enderecos = [], gente = [], nome = '', cod = '', saiu = true, tent = 0; // conexão
let C = null, vista = null, hist = null, base = 0, sujo = false, est = {}, jogos = {}, pend = 0, refaz = null, girando = false; // carreira dividida
let partida = null, espPode = null, tAt = 0, ligaN = null; // jogo em andamento neste aparelho
const novaChave = () => 'k' + Math.random().toString(36).slice(2, 12), chave = (() => { try { let c = sessionStorage.getItem('wfm_chave'); if (!c) sessionStorage.setItem('wfm_chave', c = novaChave()); return c; } catch (e) { return novaChave(); } })(); // lembra qual técnico é o deste aparelho
const manda = (para, o) => { if (ws && ws.readyState === 1) ws.send(para + '\n' + JSON.stringify(o)); }, nomeDe = id => { const g = gente.find(x => x.id === id); return g ? g.nome : 'Amigo'; }, ligado = id => gente.some(g => g.id === id), temH = e => !!e && e.h !== null && e.h !== undefined;
const ativa = () => !!C && !saiu, meuH = () => temH(est[eu]) ? est[eu].h : null, dentro = () => Object.entries(est).filter(([id, e]) => ligado(id) && temH(e)), lista = () => C.eus || C.humanos, ocupado = () => Object.values(jogos).some(ligado);

// Na carreira de jogador cada pessoa é um atleta (C.eus); na de técnico, um técnico (C.humanos).
const TJ = () => WF.TelaJogador, veste = () => { if (C && C.eus) C.qual = Math.min(C.eus.length - 1, meuH() || 0); }, statusDe = (jogo, h) => { const s = C.eus[h] ? K.comEu(C, h, () => K.statusEu(C, jogo)) : null; return s && s.s !== 'fora' ? s : null; };
const naPartida = (jogo, h) => { if (C.eus) return !!statusDe(jogo, h); const x = C.humanos[h]; return !!x && [x.clube, x.selecao].some(t => t && (t === jogo.casa || t === jogo.fora)); };

// ---------- conexão ----------
function conectar(sou) {
  saiu = false; if (NET) return sou ? abrirOnline(codigo) : entrarOnline(); let aberta = false, meu; try { meu = ws = new WebSocket(`ws://${location.host}/sala`); } catch (e) { return falhou('Não deu para abrir a sala.'); }
  meu.onopen = () => { aberta = true; meu.send(JSON.stringify({ nome, codigo: cod, mestre: sou })); };
  meu.onmessage = m => { const i = m.data.indexOf('\n'); let o; try { o = JSON.parse(m.data.slice(i + 1)); } catch (e) { return; } chegou(m.data.slice(0, i), o); };
  meu.onclose = () => { if (meu !== ws) return; ws = null; if (saiu) return; if (!eu && !aberta) return falhou('A sala não respondeu. Veja se a janela do computador está aberta.'); if (partida && partida.convidado) fimPartida(); aviso('Sem conexão com a sala. Tentando voltar...'); setTimeout(() => { if (!saiu && !ws) conectar(mestre); }, Math.min(6000, 800 * ++tent)); };
}
// ---------- pela internet ----------
const PREF = 'wfm7-sala-', TAM = 15000; let peer = null;
const recebe = s => { const i = s.indexOf('\n'); let o; try { o = JSON.parse(s.slice(i + 1)); } catch (e) { return; } chegou(s.slice(0, i), o); };
const parte = (env, s) => { if (s.length <= TAM) return env(s); const id = Math.random().toString(36).slice(2, 8), n = Math.ceil(s.length / TAM); for (let i = 0; i < n; i++) env('\u0001' + id + '|' + i + '|' + n + '|' + s.slice(i * TAM, (i + 1) * TAM)); }; // recado grande vai em pedaços
const juntador = f => { const m = {}; return d => { if (typeof d !== 'string') return; if (d[0] !== '\u0001') return f(d); const [id, i, n] = d.slice(1).split('|', 3), x = m[id] = m[id] || { p: [], c: 0 }; if (x.p[+i] === undefined) { x.p[+i] = d.slice(4 + id.length + i.length + n.length); x.c++; } if (x.c === +n) { delete m[id]; f(x.p.join('')); } }; };
const perdeu = (meu, aberta) => { if (meu !== ws) return; ws = null; if (saiu) return; if (!eu && !aberta) return falhou('Não deu para entrar na sala. Confira o código e a internet.'); if (partida && partida.convidado) fimPartida(); aviso('Sem conexão com a sala. Tentando voltar...'); setTimeout(() => { if (!saiu && !ws) conectar(mestre); }, Math.min(6000, 800 * ++tent)); };
function abrirOnline(c0) { // este aparelho vira a sala: recebe os amigos e repassa os recados, como o servidor local faria
  const cod4 = /^\d{4}$/.test(c0 || '') ? c0 : String(1000 + Math.floor(Math.random() * 9000)), p = peer = new W.Peer(PREF + cod4, { debug: 0 }), gs = new Map(), self = { id: 'd1', dentro: true, nome, mestre: true, local: true }; let n = 1; gs.set('d1', self);
  const entrega = (g, s) => { if (g.local) return setTimeout(() => recebe(s), 0); if (g.c.open) try { parte(x => g.c.send(x), s); } catch (e) { /* caiu */ } }, diz = (g, o) => entrega(g, '0\n' + JSON.stringify(o));
  const todos = () => { const v = [...gs.values()].filter(g => g.dentro).map(g => ({ id: g.id, nome: g.nome, mestre: !!g.mestre })); for (const g of gs.values()) if (g.dentro) diz(g, { t: 'gente', lista: v }); };
  const rota = (g, b) => { const i = b.indexOf('\n'); if (i < 0 || i > 40) return; let para = b.slice(0, i); const leve = para[0] === '~'; if (leve) para = para.slice(1); const out = g.id + '\n' + b.slice(i + 1);
    for (const x of gs.values()) if (x !== g && x.dentro && (para === '*' || para === x.id || para === 'm' && x.mestre || para.includes(',') && para.split(',').includes(x.id))) if (!leve || x.local || !x.c.dataChannel || x.c.dataChannel.bufferedAmount < 120000) entrega(x, out); }; // foto de jogo atrasada é descartada
  const meu = ws = { readyState: 0, send: b => rota(self, b), close() { this.readyState = 3; try { p.destroy(); } catch (e) { /* já fechou */ } } };
  p.on('open', () => { if (meu !== ws) return; meu.readyState = 1; diz(self, { t: 'voce', id: 'd1', mestre: true, codigo: cod4, enderecos: [location.origin + location.pathname + '?sala=' + cod4] }); todos(); });
  p.on('connection', c => { if (gs.size >= 16) return c.close(); const g = { id: 'd' + ++n, c, dentro: false, nome: '' }; gs.set(g.id, g); const fora = () => { if (gs.delete(g.id) && g.dentro) todos(); };
    c.on('data', juntador(b => { if (g.dentro) return rota(g, b); let o; try { o = JSON.parse(b); } catch (e) { return c.close(); } g.nome = String(o.nome || 'Amigo').replace(/[<>"&]/g, '').slice(0, 20); g.dentro = true; diz(g, { t: 'voce', id: g.id, mestre: false, codigo: '', enderecos: [] }); todos(); U().avisar(`${g.nome} entrou na sala.`); })); c.on('close', fora); c.on('error', fora); });
  p.on('disconnected', () => { if (meu === ws && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch (e) { /* tenta depois */ } }, 1500); });
  p.on('error', e => { if (meu !== ws) return; if (e.type === 'unavailable-id' && meu.readyState !== 1) { try { p.destroy(); } catch (x) { /* nada */ } ws = null; return abrirOnline(''); } if (meu.readyState !== 1) { ws = null; falhou('Não deu para abrir a sala pela internet. Confira a conexão e tente de novo.'); } });
}
function entrarOnline() {
  const p = peer = new W.Peer({ debug: 0 }); let aberta = false, c = null;
  const meu = ws = { readyState: 0, send: b => { if (c && c.open) try { parte(x => c.send(x), b); } catch (e) { /* caiu */ } }, close() { this.readyState = 3; try { p.destroy(); } catch (e) { /* já fechou */ } } }, caiu = () => { if (meu !== ws) return; try { p.destroy(); } catch (e) { /* nada */ } perdeu(meu, aberta); };
  setTimeout(() => { if (meu === ws && !aberta) caiu(); }, 25000);
  p.on('open', () => { if (meu !== ws) return; c = p.connect(PREF + cod, { reliable: true, serialization: 'raw' }); c.on('open', () => { aberta = true; meu.readyState = 1; c.send(JSON.stringify({ nome, codigo: cod })); }); c.on('data', juntador(recebe)); c.on('close', caiu); c.on('error', caiu); });
  p.on('error', e => { if (meu !== ws) return; if (e.type === 'peer-unavailable' && !eu) { ws = null; try { p.destroy(); } catch (x) { /* nada */ } return falhou('Não achei essa sala. Confira o código ou peça um link novo para quem criou.'); } caiu(); });
}
function falhou(t) { saiu = true; const w = ws; ws = null; if (w) w.close(); tela(); U().avisar(t); }
function aviso(t) { let d = $('.rede-aviso'); if (!t) return d && d.remove(); if (!d) { d = document.createElement('div'); d.className = 'rede-aviso'; d.setAttribute('role', 'status'); document.body.append(d); } d.textContent = t; }
function sairTudo() {
  if (mestre && C) { descarrega(); U().gravarRede(); } saiu = true; const w = ws; ws = null; if (w) w.close(); aviso(''); partida = null; C = vista = null; est = {}; jogos = {}; gente = []; eu = null; mestre = false; U().C = null; if (PODE && !AQUI) tela(); else U().inicio();
}

// ---------- recados ----------
const SO_MESTRE = new Set(['ola', 'ops', 'quero', 'tecnico', 'atleta', 'pronto', 'pedejogo', 'fimjogo', 'completo']), DO_MESTRE = new Set(['oi', 'mundo', 'sim', 'nao', 'ops2', 'estado', 'rodada', 'podejogo', 'girando']);
function chegou(de, o) {
  if (de === '0') return sala(o); if (DO_MESTRE.has(o.t) && !(gente.find(g => g.id === de) || {}).mestre || SO_MESTRE.has(o.t) && !mestre) return; const f = Object.prototype.hasOwnProperty.call(ouvir, o.t) && ouvir[o.t]; if (f) f(de, X.limpo(o));
}
function sala(o) { // recados do próprio servidor
  if (o.t === 'erro') return falhou(o.msg);
  if (o.t === 'voce') { eu = o.id; mestre = o.mestre; tent = 0; codigo = o.codigo; enderecos = o.enderecos; aviso(''); if (!mestre) { manda('m', { t: 'ola', nome, chave }); if (!C) tela(); return; } const h = C ? lista().findIndex(x => x.chave === chave) : 0; est = { [eu]: { h: Math.max(0, h), pronto: false, chave } }; jogos = {}; if (C) { hist = new X.Historico(); vista = clone(C); } manda('*', { t: 'oi' }); if (!partida && !C) tela(); return; }
  if (o.t === 'gente') { const antes = gente; gente = o.lista; for (const g of antes) if (!ligado(g.id)) foi(g); if (!mestre) aviso(C && !gente.some(g => g.mestre) ? 'O computador principal saiu da sala. Esperando ele voltar...' : ''); if (mestre) espalhar(); else pinta(); }
}
function foi(g) {
  const p = partida; if (p && p.dono && p.vao.has(g.id)) largou(g.id); if (p && p.convidado && p.de === g.id) { U().avisar(`${g.nome} saiu. A partida parou.`); fimPartida(); } if (!mestre) return; for (const k in jogos) if (jogos[k] === g.id) delete jogos[k]; delete est[g.id]; confere();
}
const doDono = (de, f) => { const p = partida; if (p && p.convidado && p.de === de && p.J) f(p); }, doAmigo = (de, f) => { const p = partida; if (p && p.dono && p.J && p.mapa[de]) f(p, p.mapa[de]); };
const ouvir = {
  // para quem manda na carreira
  ola(de, o) { est[de] = { h: null, pronto: false, chave: o.chave }; if (C) { const i = lista().findIndex(h => h.chave && h.chave === o.chave); if (i >= 0) est[de].h = i; mundo(de); } espalhar(); },
  completo(de) { if (C) mundo(de, 1); },
  quero(de, o) { if (!C || !est[de]) return; if (C.eus) { if (!C.eus[o.h] || dono(o.h, de)) return manda(de, { t: 'podejogo', erro: 'Este jogador já está com outra pessoa.', volta: 1 }); descarrega(); C.eus[o.h].chave = est[de].chave; U().gravarRede(); sujo = true; descarrega(); est[de].h = o.h; est[de].pronto = false; return espalhar(); } if (C.humanos[o.h]) { est[de].h = o.h; est[de].pronto = false; espalhar(); } },
  tecnico(de, o) { if (!C || !est[de]) return; descarrega(); const r = novoTecnico(C, o.nome, o.clube, est[de].chave); if (typeof r === 'string') return manda(de, { t: 'podejogo', erro: r, volta: 1 }); U().gravarRede(); sujo = true; descarrega(); est[de].h = r; espalhar(); U().avisar(`${o.nome} entrou na carreira.`); atualizou(); },
  atleta(de, o) { if (!C || !C.eus || !est[de]) return; descarrega(); const r = novoAtleta(o.d, est[de].chave); if (typeof r === 'string') return manda(de, { t: 'podejogo', erro: r, volta: 1 }); U().gravarRede(); sujo = true; descarrega(); est[de].h = r; est[de].pronto = false; espalhar(); U().avisar(`${K.jogador(C, C.eus[r].id).nome} entrou na carreira.`); atualizou(); },
  ops(de, o) {
    if (!C) return; descarrega(); if (hist.conflito(de, o.base, o.ops)) return manda(de, { t: 'nao', v: hist.v, C: K.compactar(C) }); X.aplicar(C, o.ops); X.aplicar(vista, o.ops); K.mudou(C); const v = hist.entrou(de, o.ops); manda(de, { t: 'sim', v }); for (const g of gente) if (g.id !== de && g.id !== eu) manda(g.id, { t: 'ops2', v, ops: o.ops }); U().gravarRede(); atualizou();
  },
  pronto(de, o) { if (est[de] && !girando) { est[de].pronto = !!o.v; espalhar(); confere(); } },
  pedejogo(de, o) { if (!C) return; const q = jogos[o.jogo], j = K.jogosDaData(C).find(x => x.id === o.jogo); if (!j || j.res || girando) return manda(de, { t: 'podejogo', erro: 'Esta partida já terminou.', volta: 1 }); if (!q || !ligado(q)) jogos[o.jogo] = de; manda(de, { t: 'podejogo', dono: jogos[o.jogo] }); espalhar(); },
  fimjogo(de, o) { if (jogos[o.jogo] === de) { delete jogos[o.jogo]; espalhar(); confere(); } },
  // para quem acompanha
  oi() { manda('m', { t: 'ola', nome, chave }); },
  mundo(de, o) { let n = null; try { n = K.expandir(o.C); } catch (e) { /* veio estragado */ } if (!n || !K.validar(n)) return U().avisar('A carreira não chegou inteira. Saia da sala e entre de novo.'); base = o.v; est = o.est; troca(n); aviso(''); if (partida) return; if (o.calado) return atualizou(true); if (meuH() === null) escolher(); else U().hub(); },
  estado(de, o) { const antes = meuH(); est = o.est; jogos = o.jogos; girando = o.girando; const h = meuH(); if (C && h !== null && h !== antes && lista()[h]) { U().hAtual = h; veste(); if (nascendo && C.eus) { nascendo = false; return TJ().chegada(C, K.meuClube(C), null, 0); } if (!partida) U().hub(); } else pinta(); },
  ops2(de, o) { if (!C) return; descarrega(); X.aplicar(C, o.ops); X.aplicar(vista, o.ops); base = o.v; K.mudou(C); atualizou(); },
  sim(de, o) { pend = Math.max(0, pend - 1); base = Math.max(base, o.v); if (!pend) refaz = null; },
  nao(de, o) { let n; try { n = K.expandir(o.C); } catch (e) { return manda('m', { t: 'completo' }); } base = o.v; troca(n); const f = refaz; refaz = null; if (f) return f(); if (!partida) { atualizou(true); U().avisar('Outra pessoa mexeu na mesma coisa agora. A tela foi atualizada: tente de novo.'); } },
  girando() { if (!partida) espera('Os dias passam...'); },
  rodada(de, o) { R.local.gala = o.gala; R.local.plantoes = o.plantoes; if (C && o.soma !== X.soma(C)) manda('m', { t: 'completo' }); fimRodada(o.d); },
  podejogo(de, o) { const f = espPode; espPode = null; if (o.erro) { nascendo = false; U().avisar(o.erro); if (C && !partida) { if (meuH() === null) escolher(); else U().hub(); } return; } if (f) f(o); },
  // partida em vários aparelhos
  convite(de, o) { if (partida || !C) return; if (o.ver) return U().avisar(`${nomeDe(de)} começou ${o.nome}. O resultado chega quando acabar.`); U().perguntar('⚽ Chamado para o jogo!', `<p><b>${esc(nomeDe(de))}</b> abriu ${esc(o.casa)} x ${esc(o.fora)}. Entre para controlar os jogadores no seu aparelho.</p>`, [['Agora não', () => {}], ['Entrar em campo', () => entrarEm(de, o.jogo), 'ouro']]); },
  desconvite(de) { if (partida) return; if ($('#rv[data-v]')) { U().hub(); U().avisar(`${nomeDe(de)} cancelou a partida.`); } },
  vou(de, o) { const p = partida; if (!p || !p.dono || p.jogo.id !== o.jogo) return manda(de, { t: 'desconvite' }); if (!temH(est[de]) || !naPartida(p.jogo, est[de].h)) return; p.vao.add(de); if (p.J) entrou(de); else salaJogo(); },
  deixei(de) { const p = partida; if (p && p.dono && p.vao.has(de)) largou(de); },
  bola(de, o) { if (!partida) jogarConvidado(de, o); },
  f(de, o) { doDono(de, p => p.J.receber(o.f)); }, e(de, o) { doDono(de, p => o.s ? p.J.ruido(o.q, o.s) : p.J.lance(o.q, o.e)); },
  menu(de, o) { doDono(de, p => { p.J.sumula(o.p); Object.assign(p.J.placar, o.p.placar); p.menu = true; p.tela.pausa(o.modo); }); },
  segue(de) { doDono(de, p => { if (p.J.fase === 'intervalo') { p.J.fase = 'parada'; p.J.limpar(); } p.menu = false; p.tela.segue(); }); },
  fim(de, o) { doDono(de, p => { p.J.sumula(o.p); Object.assign(p.J.placar, o.p.placar); p.J.limpar(); p.J.fase = 'fim'; p.menu = false; p.tela.segue(); }); },
  final(de, o) { doDono(de, p => { p.final = o; if (p.acabou) p.mostra(); }); }, parou(de) { doDono(de, () => { U().avisar(`${nomeDe(de)} saiu da partida. Ela vai começar de novo.`); fimPartida(); }); },
  c(de, o) { doAmigo(de, (p, k) => p.ent.chegou(k, o.c || {})); }, cheguei(de) { doAmigo(de, p => manda(de, p.tela.pausado() && p.ultMenu ? p.ultMenu : { t: 'segue' })); },
  n(de, o) { doDono(de, p => { if (p.J.notou) p.J.notou(o); }); },
  pausar(de) { doAmigo(de, p => { if (!p.tela.pausado()) { p.tela.pausa(); U().avisar(`${nomeDe(de)} pausou.`); } }); }, seguir(de) { doAmigo(de, p => p.tela.segue()); },
  pularq(de) { // alguém quer ir direto para o resultado: todo mundo que está em campo precisa aceitar
    doDono(de, () => U().perguntar('Ir para o resultado?', `<p>${esc(nomeDe(de))} quer pular para o fim do jogo. O computador joga o que falta.</p>`, [['Continuar jogando', () => manda(de, { t: 'pularnao' }), 'ouro'], ['Aceitar', () => manda(de, { t: 'pularok' })]]));
    doAmigo(de, p => U().perguntar('Ir para o resultado?', `<p>${esc(nomeDe(de))} quer pular para o fim do jogo. O computador joga o que falta.</p>`, [['Continuar jogando', () => manda(de, { t: 'pularnao' }), 'ouro'], ['Aceitar', () => { if (p.pedePular) p.pedePular(de); }]]));
  },
  pularok(de) { doAmigo(de, p => { if (!p.votos) return; p.votos.add(de); p.contaPular(); }); },
  pularnao(de) { const diz = p => { p.votos = null; U().avisar(`${nomeDe(de)} prefere continuar jogando.`); }; doAmigo(de, diz); doDono(de, diz); },
  troca(de, o) { doAmigo(de, (p, k) => { const L = k.slice(0, 4); if (o.L === L) p.J.trocar(L, o.sai, o.entra); }); }, formar(de, o) { doAmigo(de, (p, k) => { const L = k.slice(0, 4); if (o.L === L) p.J.formar(L, o.f, o.tat ? { mentalidade: Math.max(-1, Math.min(1, Math.round(+o.tat.mentalidade) || 0)) } : null); }); },
  defender(de, o) { doAmigo(de, (p, k) => { if (p.J.fase === 'parada' && p.J.pd.tipo === 'PENALTI' && k.slice(0, 4) !== p.J.pd.time) p.J.defPen = Math.max(-1, Math.min(1, +o.v || 0)); }); }
};

// ---------- a mesma carreira em todos ----------
function troca(n) { C = n; vista = clone(n); sujo = false; pend = 0; U().C = n; U().hAtual = meuH() || 0; veste(); }
const mundo = (de, calado) => { descarrega(); manda(de, { t: 'mundo', v: hist.v, C: K.compactar(C), est, calado }); };
const espalhar = () => { if (mestre) manda('*', { t: 'estado', est, jogos, girando }); pinta(); };
function salvou() { if (ativa() && !sujo) { sujo = true; setTimeout(descarrega, 25); } } // chamado a cada ação salva; junta várias numa só
function descarrega() {
  if (!sujo || !C) return; sujo = false; const ops = X.diferenca(vista, C); if (!ops.length) return; X.aplicar(vista, ops); if (!mestre) { pend++; return manda('m', { t: 'ops', base, ops }); }
  const v = hist.entrou(eu, ops); if (ops.length < 60000) return manda('*', { t: 'ops2', v, ops }); for (const id in est) if (id !== eu) manda(id, { t: 'mundo', v, C: K.compactar(C), est, calado: 1 });
}
function novoTecnico(C, nome, clube, ch) { // técnico que chega com a carreira andando
  const t = K.time(C, clube); if (!t || t.selecao || K.humano(C, clube)) return 'Este clube já tem técnico. Escolha outro.'; if (C.humanos.length >= 8) return 'A carreira já tem oito técnicos.'; if (K.exige(t) > K.MORAL_INICIAL) return 'Este clube ainda não aceita um técnico iniciante.';
  const h = { nome: String(nome || 'Amigo').slice(0, 20), clube: null, conf: 60, jogos: 0, meta: null, ofertas: null, convites: [], historico: [], rep: K.MORAL_INICIAL, chave: ch }; C.humanos.push(h); K.assumir(C, h, clube); h.posse = clube; return C.humanos.length - 1;
}
const dono = (h, menos) => dentro().some(([id, e]) => e.h === h && id !== menos); let nascendo = false;
function novoAtleta(d, ch) { // atleta que chega com a carreira andando
  d = d || {}; const D = WF.Dados, i = (v, a, b, p) => Math.max(a, Math.min(b, Math.round(+v)  || p)), est0 = Object.keys(K.ESTILOS_EU), pos = ['ATA', 'MEI', 'LAT', 'ZAG'].includes(d.pos) ? d.pos : 'ATA', s = (D.SELECOES || []).find(x => x.id === d.selecao) || (D.SELECOES || [])[0] || {};
  const r = K.entrarJogador(C, { nome: U().semHtml(String(d.nome || 'Amigo')).trim().slice(0, 24) || 'Amigo', pos, estilo: est0.includes(d.estilo) && K.ESTILOS_EU[d.estilo].pos.includes(pos) ? d.estilo : est0.find(k => K.ESTILOS_EU[k].pos.includes(pos)), pe: d.pe === 'E' ? 'E' : 'D', num: i(d.num, 2, 99, 10), idade: i(d.idade, 17, 20, 18), pele: i(d.pele, 0, V().PELE.length - 1, 0), cabelo: i(d.cabelo, 0, V().CABELO.length - 1, 0), selecao: s.id, clube: String(d.clube) });
  if (typeof r === 'number') { C.eus[r].chave = ch; if (d.vis && WF.Aparencia) C.eus[r].vis = WF.Aparencia.arruma(d.vis); } return r;
}
function atualizou(ja) { // redesenha o painel quando outro aparelho muda algo, sem atrapalhar quem está digitando
  clearTimeout(tAt); tAt = setTimeout(() => { const f = document.activeElement; if (!C || partida || !$('.topo.do-clube') || !$('#corpo') || !U().modal.hidden || $('.intro') || f && /INPUT|SELECT|TEXTAREA/.test(f.tagName)) return; const y = W.scrollY; if (C.eus && meuH() === null) return; U().hub(C.eus ? TJ().aba : U().abaAtual); W.scrollTo(0, y); }, ja ? 0 : 250);
}

// ---------- o calendário anda quando todos estão prontos ----------
function pronto(v) { if (!est[eu] || girando) return; v = v !== false; est[eu].pronto = v; if (v) salaEspera(); if (mestre) { espalhar(); confere(); } else { descarrega(); manda('m', { t: 'pronto', v }); } }
const faltam = () => dentro().filter(([, e]) => !e.pronto).map(([id]) => id);
function confere(forca) {
  if (!mestre || !C || girando || partida || !dentro().length || ocupado() || !forca && faltam().length) return; descarrega(); girando = true; for (const id in est) est[id].pronto = false; espalhar(); manda('*', { t: 'girando' }); espera('Os dias passam...');
  C.humanos.forEach((h, i) => { if (h.clube || dentro().some(([, e]) => e.h === i)) return; const o = (h.ofertas || []).find(x => !K.humano(C, x)) || C.times.filter(x => !K.semLiga(x) && !K.humano(C, x.id)).sort((a, b) => K.nivel(a) - K.nivel(b))[0].id; K.assumir(C, h, o); }); // demitido e fora da sala: aceita a primeira proposta
  const aqui = new Set(dentro().map(([, e]) => e.h)), nosso = j => lista().some((h, i) => aqui.has(i) && naPartida(j, i)), chamados = () => C.propostas.length + (C.eus || []).reduce((s, e, i) => s + (aqui.has(i) ? e.propostas.length + (e.convoc ? 1 : 0) + (e.evento ? 1 : 0) : 0), 0), tinha = !C.fim && K.jogosDaData(C).some(nosso), props = chamados(); let d = null, n = 0;
  const acaba = () => { const gala = !!C.gala, pl = (C.plantoes || []).slice(); C.gala = false; C.plantoes = []; U().gravarRede(); sujo = true; descarrega(); girando = false; espalhar(); R.local.gala = gala; R.local.plantoes = pl; manda('*', { t: 'rodada', d, gala, plantoes: pl, soma: X.soma(C) }); fimRodada(d); };
  const passo = () => {
    try { if (C.fim) { if (!n) K.novaTemporada(C); return acaba(); } d = K.avancar(C, U().op); n++; if (tinha) return acaba(); d = null; if (C.fim || n > 45 || K.jogosDaData(C).some(j => !j.res && nosso(j)) || C.humanos.some(h => !h.clube) || chamados() > props) return acaba(); espera(K.nomeData(C)); setTimeout(passo, 15); } catch (e) { girando = false; espalhar(); U().hub(); throw e; }
  }; setTimeout(passo, 60);
}
function fimRodada(d) { if (partida) return; if (d === null || d === undefined) U().hub(); else U().fimData(d); }

// ---------- telas ----------
const pag = h => U().tela(`<main class="pagina rede">${h}</main>`);
function espera(t) { const s = $('#rsim'); if (s) s.textContent = t; else pag(`<section class="proximo centro"><h2>Simulando os jogos...</h2><p id="rsim" aria-live="polite">${esc(t)}</p></section>`); }
const pessoa = (id, e) => { const h = C && temH(e) && lista()[e.h], at = h && C.eus && K.jogador(C, h.id), t = h && h.clube && K.time(C, h.clube); return `<li class="${e.pronto ? 'ok' : ''}">${t ? V().escudo(t, 30) : '<i class="vazio"></i>'}<span><b>${esc(nomeDe(id))}${id === eu ? ' (você)' : ''}</b><small>${t ? (at ? `${esc(at.nome)} · ` : '') + esc(t.nome) : C && C.eus ? 'Escolhendo o jogador' : 'Escolhendo o time'}</small></span><em>${Object.values(jogos).includes(id) ? '⚽ Jogando' : e.pronto ? '✅ Pronto' : '⏳ No painel'}</em></li>`; };
const listaG = () => `<ul class="rede-gente">${Object.entries(est).filter(([id]) => ligado(id)).map(([id, e]) => pessoa(id, e)).join('')}</ul>`, textoFalta = () => { const f = faltam(); return f.length ? `Esperando: ${f.map(nomeDe).join(', ')}.` : 'Todos prontos!'; };
function pinta() { const l = $('.rede-gente'), b = $('#sair'), q = $('#rq'); if (l) l.outerHTML = listaG(); if (b && ativa()) b.textContent = `📱 Sala (${gente.length})`; if (q) q.textContent = textoFalta(); }
function salaEspera() {
  if (partida) return; pag(`<section class="proximo centro"><h2>Você está pronto</h2><p id="rq" aria-live="polite">${esc(textoFalta())}</p><p class="fraco">A data avança quando todos terminarem os seus jogos.</p>${listaG()}<div class="acoes" style="justify-content:center"><button class="btn" id="rvolta">Voltar ao painel</button>${mestre ? '<button class="btn" id="rforca">Avançar sem esperar</button>' : ''}</div></section>`);
  $('#rvolta').onclick = () => { pronto(false); U().hub(); }; if (mestre) $('#rforca').onclick = () => ocupado() ? U().avisar('Tem partida em andamento. Espere ela acabar.') : U().perguntar('Avançar sem esperar?', '<p>Os jogos de quem não está pronto serão simulados.</p>', [['Esperar', () => {}], ['Avançar', () => confere(true), 'ouro']]);
}
const qr = url => { // código QR: o celular aponta a câmera e já entra com o código da sala
  if (!url || typeof W.qrcode !== 'function') return ''; try { const q = W.qrcode(0, 'M'); q.addData(url); q.make(); return `<div class="rede-qr"><img alt="Código QR para entrar na sala" src="${q.createDataURL(6, 2)}"><small>📷 Aponte a câmera do celular aqui</small></div>`; } catch (e) { return ''; } };
const codLink = (() => { try { const c = new URLSearchParams(location.search).get('sala'); return /^\d{4}$/.test(c || '') ? c : ''; } catch (e) { return ''; } })();
function tela() { // a sala: entrar, ver quem está e sair
  const u = U(); if (!PODE) { u.tela(u.cabecalho('Jogar com amigos', 'Menu') + `<main class="pagina rede"><section class="painel"><h2>🌐 Pela internet (de qualquer lugar)</h2><ol class="passos"><li>Toque em <b>Abrir o jogo online</b> e depois em <b>Criar sala</b>.</li><li>Mande o link ou o código de 4 números para o amigo (tem botão do WhatsApp).</li><li>Ele abre o link, escreve o nome e já entra.</li></ol><div class="acoes"><button class="btn ouro" id="rsite">🌐 Abrir o jogo online</button></div></section><section class="painel" style="margin-top:1rem"><h2>🏠 Na mesma casa (mesmo Wi-Fi)</h2><ol class="passos"><li>Neste computador, dê dois cliques em <b>JOGAR-COM-AMIGOS</b> (ou no atalho “Jogar com amigos”).</li><li>Nos celulares, aponte a câmera para o código QR que aparece na tela.</li></ol><p class="fraco">Para levar uma carreira que você já tem aqui, exporte em <b>Mais &gt; Salvar e amigos</b> e use <b>Abrir um save</b> na sala.</p></section></main>`); $('#rsite').onclick = () => W.open(SITE + '?amigos=1', '_blank'); return u.aoVoltar(() => u.inicio()); }
  if (saiu && NET) {
    u.tela(u.cabecalho('Jogar com amigos', 'Menu') + `<main class="pagina rede"><section class="painel estreito"><h2>${codLink ? 'Entrar na sala ' + codLink : '🌐 Jogar com amigos pela internet'}</h2><label class="campo">Seu nome<input id="rn" maxlength="20" value="${esc(nome)}" autocomplete="off"></label>${codLink ? '<p class="fraco">✅ Sala encontrada. É só escrever o seu nome.</p><button class="btn ouro" id="rgo">Entrar</button>' : `<button class="btn ouro" id="rcria">🏠 Criar sala</button><p class="fraco">Você recebe um link e um código para mandar aos amigos.</p><h3 style="margin-top:1.2rem">Tenho um código</h3><label class="campo">Código da sala<input id="rc" inputmode="numeric" maxlength="4" value="${esc(cod)}" autocomplete="off" placeholder="4 números"></label><button class="btn" id="rgo">Entrar na sala</button>`}</section></main>`); u.aoVoltar(() => u.inicio());
    const vai = cria => { nome = u.semHtml($('#rn').value).trim().slice(0, 20); if (!nome) return u.avisar('Escreva o seu nome.'); cod = cria ? '' : codLink || $('#rc').value.trim(); if (!cria && !/^\d{4}$/.test(cod)) return u.avisar('O código tem 4 números.'); try { localStorage.setItem('wfm_nome_rede', nome); } catch (e) { /* sem memória */ } document.querySelectorAll('#rgo,#rcria').forEach(b => { b.disabled = true; }); u.avisar(cria ? 'Abrindo a sala...' : 'Entrando na sala...'); codigo = ''; conectar(cria); };
    $('#rgo').onclick = () => vai(false); if ($('#rcria')) $('#rcria').onclick = () => vai(true); if (nome && codLink && tent === 0 && !tela.ja) { tela.ja = 1; vai(false); } else $('#rn').focus(); return;
  }
  if (saiu) {
    u.tela(u.cabecalho('Jogar com amigos', 'Menu') + `<main class="pagina rede"><section class="painel estreito"><h2>${AQUI ? 'Abrir a sala' : 'Entrar na sala'}</h2><label class="campo">Seu nome<input id="rn" maxlength="20" value="${esc(nome)}" autocomplete="off"></label>${AQUI ? '' : codLink ? `<input id="rc" type="hidden" value="${codLink}"><p class="fraco">✅ Sala encontrada. É só escrever o seu nome.</p>` : `<label class="campo">Código da sala<input id="rc" inputmode="numeric" maxlength="4" value="${esc(cod)}" autocomplete="off" placeholder="4 números"></label><p class="fraco">O código aparece na tela do computador. Se usar a câmera no código QR de lá, nem precisa digitar.</p>`}<button class="btn ouro" id="rgo">${AQUI ? 'Abrir a sala' : 'Entrar'}</button></section></main>`); u.aoVoltar(() => u.inicio());
    $('#rgo').onclick = () => { nome = u.semHtml($('#rn').value).trim().slice(0, 20); if (!nome) return u.avisar('Escreva o seu nome.'); cod = AQUI ? '' : $('#rc').value.trim(); if (!AQUI && !/^\d{4}$/.test(cod)) return u.avisar('O código tem 4 números.'); try { localStorage.setItem('wfm_nome_rede', nome); } catch (e) { /* sem memória */ } $('#rgo').disabled = true; conectar(AQUI); }; if (nome && tent === 0 && !tela.ja && (codLink || AQUI && /[?&]amigos/.test(location.search))) { tela.ja = 1; $('#rgo').click(); } else $('#rn').focus(); return;
  }
  const RC = WF.RedeCopa, mais = () => RC ? RC.botoes() : '', liga = () => { if (RC) RC.ligar(); };
  if (!mestre && !C) { pag(`<section class="proximo centro"><h2>Você entrou na sala</h2><p>${gente.some(g => g.mestre) ? 'Esperando quem abriu a sala escolher a carreira...' : 'Abra o jogo no computador principal, em “Jogar com amigos”.'}</p></section>${mais()}`); return liga(); } if (!mestre && meuH() === null) return escolher();
  const s = C ? null : u.carreiraSalva(); let je = null; if (!C) try { je = K.expandir(u.ler('wfm_jogador')); if (!je || !je.eu || !K.validar(je)) je = null; } catch (e) { je = null; /* save ilegível */ } u.tela(u.cabecalho('Sala', C ? 'Painel' : 'Menu') + `<main class="pagina rede">${mestre && NET ? `<section class="proximo rede-cod"><div><small>Código da sala</small><strong>${esc(codigo)}</strong></div><div class="acoes"><button class="btn ouro" id="rzap">📲 Mandar no WhatsApp</button><button class="btn" id="rcopia">🔗 Copiar o link</button></div>${qr(enderecos[0])}</section>` : ''}${mestre && !NET ? `<section class="proximo rede-cod"><div><small>No celular, no mesmo Wi-Fi, abra</small>${enderecos.slice(0, 1).map(e => `<b>${esc(e.replace('http://', ''))}</b>`).join('') || '<b>Sem rede. Ligue o Wi-Fi.</b>'}</div><div><small>Código da sala</small><strong>${esc(codigo)}</strong></div>${qr(enderecos[0] ? enderecos[0] + '/?sala=' + codigo : '')}</section>` : ''}${C ? `<section class="painel"><h2>Na sala</h2>${listaG()}<div class="acoes"><button class="btn ouro" id="rhub">Ir para o painel</button><button class="btn" id="rtroca">Trocar de ${C.eus ? 'jogador' : 'time'}</button><button class="btn vermelho" id="rsai">${mestre ? 'Fechar a sala' : 'Sair da sala'}</button></div></section>` : `<section class="painel"><h2>Qual carreira vocês vão jogar?</h2><div class="acoes">${s ? `<button class="btn ouro" id="rcont">Continuar: ${esc(s.nome)}</button>` : ''}<button class="btn ${s ? '' : 'ouro'}" id="rnova">Nova carreira</button></div><p class="fraco">Cada um é o técnico de um time: o mesmo que o seu ou outro.</p><h3>⭐ Carreira de jogador</h3><div class="acoes">${je ? `<button class="btn ouro" id="rcontj">Continuar: ${esc(K.eu(je).nome)}</button>` : ''}<button class="btn" id="rnovaj">Criar o meu jogador</button></div><p class="fraco">Cada um cria o seu atleta e controla só ele. Dá para jogar juntos no mesmo clube ou um contra o outro.</p><div class="acoes"><button class="btn" id="rabre">Abrir um save</button><button class="btn vermelho" id="rsai">Fechar a sala</button></div></section>`}${mais()}</main>`); liga();
  u.aoVoltar(() => C ? u.hub() : sairTudo()); const b = (q, f) => { const x = $(q); if (x) x.onclick = f; }; b('#rhub', () => u.hub()); const link = enderecos[0] || ''; b('#rzap', () => W.open('https://wa.me/?text=' + encodeURIComponent(`⚽ Bora jogar World Football Manager comigo! Entra na minha sala: ${link} (código ${codigo})`), '_blank')); b('#rcopia', () => { const ok = () => u.avisar('Link copiado! Cole na conversa com o amigo.'); try { navigator.clipboard.writeText(link).then(ok, () => u.avisar(link)); } catch (e) { u.avisar(link); } }); b('#rtroca', escolher); b('#rcont', () => { u.C = s; u.hub(); }); b('#rcontj', () => { u.C = je; u.hub(); }); b('#rnovaj', () => TJ().criar({ naSala: 1 })); b('#rnova', () => u.novaCarreira()); b('#rabre', () => u.abrirArquivo(u.importarSave));
  b('#rsai', () => u.perguntar(mestre ? 'Fechar a sala?' : 'Sair da sala?', mestre ? '<p>Os amigos param de jogar. A carreira fica salva neste computador.</p>' : '<p>O seu time continua na carreira. Você pode voltar depois.</p>', [['Ficar', () => {}], ['Sair', sairTudo, 'vermelho']]));
}
function escolher() { // que time este aparelho comanda
  if (!C) return tela(); if (C.eus) return escolherAtleta(); const u = U(), pode = t => !K.humano(C, t.id) && !K.reserva(t) && K.exige(t) <= K.MORAL_INICIAL, ligas = K.comJogos(C).filter(d => C.times.some(t => t.div === d && pode(t))); if (!ligas.includes(ligaN)) ligaN = ligas.includes(2) ? 2 : ligas[0]; const v = C.times.filter(t => t.div === ligaN && pode(t)).sort((a, b) => a.nome.localeCompare(b.nome)), bt = (at, t, s) => `<button ${at}>${V().escudo(t, 44)}<b>${esc(t.nome)}</b><small>${s}</small></button>`;
  pag(`<section class="painel"><h2>Comandar um time que já está na carreira</h2><p class="fraco">Duas ou mais pessoas podem cuidar do mesmo time e jogar juntas em campo.</p><div class="rede-times">${C.humanos.map((h, i) => { const t = h.clube && K.time(C, h.clube), com = dentro().filter(([id, e]) => e.h === i && id !== eu).map(([id]) => esc(nomeDe(id))); return t ? bt(`data-h="${i}"`, t, com.length ? 'Com ' + com.join(', ') : esc(h.nome)) : ''; }).join('')}</div></section><section class="painel" style="margin-top:1rem"><h2>Começar em outro time</h2><div class="acoes">${u.seletorLiga(ligaN)}</div><div class="rede-times">${v.map(t => bt(`data-n="${t.id}"`, t, 'Nível ' + Math.round(K.nivel(t)))).join('')}</div></section>`);
  u.ligarLiga($('.rede'), d => { ligaN = d; escolher(); }); document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const h = +b.dataset.h; est[eu] = { ...est[eu], h, pronto: false }; u.hAtual = h; if (mestre) espalhar(); else manda('m', { t: 'quero', h }); u.hub(); });
  document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { u.avisar('Assinando o contrato...'); if (!mestre) return manda('m', { t: 'tecnico', nome, clube: b.dataset.n }); const r = novoTecnico(C, nome, b.dataset.n, chave); if (typeof r === 'string') return u.avisar(r); est[eu].h = r; u.hAtual = r; u.salvar(); espalhar(); u.hub(); });
}
function escolherAtleta() { // que jogador é o deste aparelho
  const u = U(), v = C.eus.map((e, i) => ({ e, i, j: K.jogador(C, e.id), t: K.time(C, e.clube), com: dentro().filter(([id, x]) => x.h === i && id !== eu).map(([id]) => nomeDe(id))[0] }));
  pag(`<section class="painel"><h2>Quem é você?</h2><div class="acoes"><button class="btn ouro" id="rcria">⭐ Criar o meu jogador</button></div><p class="fraco">Escolha o mesmo clube de um amigo para jogarem juntos, ou outro para se enfrentarem.</p></section><section class="painel" style="margin-top:1rem"><h2>Jogadores desta carreira</h2><div class="rede-times">${v.map(x => `<button data-h="${x.i}" ${x.com ? 'disabled' : ''}>${V().escudo(x.t, 44)}<b>${esc(x.j.nome)}</b><small>${x.com ? 'Com ' + esc(x.com) : esc(x.t.nome)}</small></button>`).join('')}</div></section>`);
  document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const h = +b.dataset.h; if (!mestre) return manda('m', { t: 'quero', h }); if (dono(h, eu)) return; est[eu] = { ...est[eu], h, pronto: false }; C.eus[h].chave = chave; veste(); u.salvar(); espalhar(); u.hub(); });
  $('#rcria').onclick = () => TJ().criar({ clubes: K.clubesParaComecar(C), voltar: escolher, pronto: d => { nascendo = true; if (!mestre) return manda('m', { t: 'atleta', d }); const r = novoAtleta(d, chave); nascendo = false; if (typeof r === 'string') { u.avisar(r); return escolher(); } est[eu] = { ...est[eu], h: r, pronto: false }; veste(); u.salvar(); espalhar(); TJ().chegada(C, K.meuClube(C), null, 0); } });
}
function viuHub(c) { // o dono da sala abriu uma carreira: ela passa a valer para todos
  if (saiu || !mestre || C === c || girando) return; if (c.soCopa) return U().avisar('A sala funciona com a carreira de técnico e a de jogador. A Copa segue só neste aparelho.'); if (c.eu) K.abrirEus(c);
  C = c; if (c.eus) { const i = Math.max(0, c.eus.findIndex(e => e.chave === chave)); c.eus[i].chave = chave; } vista = clone(c); hist = new X.Historico(); sujo = false; jogos = {}; const acha = k => lista().findIndex(h => h.chave && h.chave === k); est[eu] = { h: Math.max(0, acha(chave)), pronto: false, chave }; U().hAtual = est[eu].h; veste(); for (const id in est) if (id !== eu) { const i = acha(est[id].chave); est[id].h = i >= 0 ? i : null; est[id].pronto = false; } for (const id in est) if (id !== eu) mundo(id); espalhar();
}

// ---------- partida em vários aparelhos ----------
const ladoDe = (jogo, id) => { if (C.eus) return (statusDe(jogo, est[id].h) || { L: 'CASA' }).L; const h = C.humanos[est[id].h]; return h.clube === jogo.casa || h.selecao === jogo.casa ? 'CASA' : 'FORA'; }, candidatos = jogo => dentro().filter(([id, e]) => id !== eu && naPartida(jogo, e.h)).map(([id]) => id);
function pedir(jogo, f) { if (!mestre) { espPode = f; return manda('m', { t: 'pedejogo', jogo: jogo.id }); } const q = jogos[jogo.id]; if (!q || !ligado(q)) jogos[jogo.id] = eu; espalhar(); f({ dono: jogos[jogo.id] }); }
function solta(id) { if (!mestre) return manda('m', { t: 'fimjogo', jogo: id }); if (jogos[id] === eu) delete jogos[id]; espalhar(); }
function entrarEm(de, jogo) { manda(de, { t: 'vou', jogo }); pag(`<section class="proximo centro"><h2>No vestiário</h2><p>Esperando ${esc(nomeDe(de))} dar a saída.</p><button class="btn" id="rv" data-v="1">Voltar ao painel</button></section>`); $('#rv').onclick = () => { manda(de, { t: 'deixei' }); U().hub(); }; }
function comecar(jogo, modo, cfg, sozinho) { // apertou "Começar": só um aparelho abre a partida, e ele chama os amigos
  pedir(jogo, r => {
    if (r.dono !== eu) return U().perguntar('A partida já começou', `<p>${esc(nomeDe(r.dono))} abriu este jogo.</p>`, [['Voltar', () => U().hub()], ['Entrar na partida', () => entrarEm(r.dono, jogo.id), 'ouro']]);
    const v = candidatos(jogo), nj = K.nomeJogo(C, jogo); if (modo !== 'controle') { v.forEach(id => manda(id, { t: 'convite', jogo: jogo.id, ver: 1, nome: nj })); return sozinho(); }
    partida = { dono: true, jogo, cfg, vao: new Set(), mapa: {}, hum: {}, ent: new AR.Entradas(), J: null }; v.forEach(id => manda(id, { t: 'convite', jogo: jogo.id, nome: nj, casa: K.time(C, jogo.casa).nome, fora: K.time(C, jogo.fora).nome })); if (v.length) salaJogo(); else apita();
  });
}
function salaJogo() {
  const p = partida, v = candidatos(p.jogo), li = (id, n, ok) => `<li class="${ok ? 'ok' : ''}">${V().escudo(K.time(C, p.jogo[ladoDe(p.jogo, id).toLowerCase()]), 30)}<span><b>${esc(n)}</b><small>${esc(K.time(C, p.jogo[ladoDe(p.jogo, id).toLowerCase()]).nome)}</small></span><em>${ok ? '✅ Pronto' : '⏳ Chamando'}</em></li>`;
  pag(`<section class="proximo centro"><h2>No vestiário</h2><p>Chamamos quem joga esta partida. Comece quando quiser: quem chegar depois ainda entra.</p><ul class="rede-lista">${li(eu, nome + ' (você)', true)}${v.map(id => li(id, nomeDe(id), p.vao.has(id))).join('')}</ul><div class="acoes" style="justify-content:center"><button class="btn" id="rv">Cancelar</button><button class="btn ouro" id="rg">Começar a partida</button></div></section>`);
  $('#rv').onclick = () => { v.forEach(id => manda(id, { t: 'desconvite' })); solta(p.jogo.id); partida = null; U().hub(); }; $('#rg').onclick = apita;
}
const livre = (p, L) => { const usadas = new Set([p.minha, ...Object.values(p.mapa)]); for (let i = 1; ; i++) { const k = L + (i > 1 ? i : ''); if (!usadas.has(k)) return k; } };
const preso = (p, id) => { const x = C.eus && (p.cfg.eus || []).find(y => y.i === est[id].h); return x ? { L: x.L, id: x.id, banco: x.s === 'banco' } : null; };
const pacote = (p, id) => ({ t: 'bola', jogo: p.jogo.id, preso: p.presos[p.mapa[id]] && { ...p.presos[p.mapa[id]], v: p.J ? p.J.travas[p.presos[p.mapa[id]].id].nt.v : 6 }, cfg: p.cfg, hum: p.hum, eu: p.mapa[id], op: { comandos: U().op.comandos, tempoArcade: U().op.tempoArcade, dificuldade: U().op.dificuldade }, titulo: p.titulo });
function apita() {
  const p = partida, t0 = performance.now(), q = () => Math.round(performance.now() - t0), todos = (o, leve) => { const v = Object.keys(p.mapa); if (v.length) manda((leve ? '~' : '') + v.join(',') + ',', o); }, enxuto = () => { const { cfg, ...r } = p.J.partida(); return r; }; let ult = 0, fim = false;
  p.minha = livre(p, ladoDe(p.jogo, eu)); p.titulo = K.nomeData(C); p.hum[p.minha] = nome; for (const id of p.vao) { p.mapa[id] = livre(p, ladoDe(p.jogo, id)); p.hum[p.mapa[id]] = nomeDe(id); } p.presos = {}; if (C.eus) { p.presos[p.minha] = preso(p, eu); for (const id in p.mapa) p.presos[p.mapa[id]] = preso(p, id); } const a0 = C.eus && TJ().retrato(C), s0 = C.eus && K.statusEu(C, p.jogo), meu = p.minha.slice(0, 4);
  const rede = {
    evento: e => todos({ t: 'e', q: q(), e }), pausar: () => true, pular(faz, pediu) { p.votos = new Set(pediu ? [pediu] : []); p.fazPular = faz; p.contaPular = () => { if (p.votos && Object.keys(p.mapa).every(id => p.votos.has(id))) { p.votos = null; p.fazPular(); } }; const falta = Object.keys(p.mapa).filter(id => id !== pediu); if (falta.length) { falta.forEach(id => manda(id, { t: 'pularq' })); U().avisar('Esperando os amigos aceitarem.'); } p.contaPular(); }, aoMenu(modo) { p.ultMenu = { t: 'menu', modo, p: enxuto() }; todos(p.ultMenu); }, seguiu: () => todos({ t: 'segue' }),
    controles(c) { for (const k of Object.values(p.mapa)) c[k] = p.ent.ler(k); if (p.J.fase === 'fim') { if (!fim) { fim = true; todos({ t: 'fim', p: enxuto() }); } return; } const n = performance.now(); if (n - ult > 30 && !p.tela.pausado()) { ult = n; todos({ t: 'f', f: AR.foto(p.J, q()) }, true); } },
    pronto(tela, J) { p.tela = tela; p.J = J; p.pedePular = id => rede.pular(tela.pular, id); const nt = J.aoNota; if (C.eus) J.aoNota = (d, x, T) => { if (nt) nt(d, x, T); if (!T || !T.k || T.k === p.minha) return; const id = Object.keys(p.mapa).find(i => p.mapa[i] === T.k), l = T.nt.lances; if (id) manda(id, { t: 'n', d, x, v: T.nt.v, l: Math.abs(d) >= .045 ? l[l.length - 1] : null }); }; const s = J.aoSom; J.aoSom = x => { s(x); todos({ t: 'e', q: q(), s: x }); }; for (const id in p.mapa) manda(id, pacote(p, id)); }
  };
  U().controle({ cfg: p.cfg, humanos: { ...p.hum }, meus: [p.minha], rede, titulo: p.titulo, ...(C.eus ? { trava: p.presos[p.minha], travas: Object.fromEntries(Object.entries(p.presos).map(([k, x]) => [k, x.id])) } : {}), penSo: () => Object.values(p.mapa).some(k => k.slice(0, 4) !== meu), penHum: { CASA: meu === 'CASA' ? nome : null, FORA: meu === 'FORA' ? nome : null },
    aoSair() { todos({ t: 'parou' }); for (const id of candidatos(p.jogo)) if (!p.mapa[id]) manda(id, { t: 'desconvite' }); solta(p.jogo.id); partida = null; if (C.eus) return TJ().hub('inicio'); U().preJogo(K.jogosDaData(C).find(y => y.id === p.jogo.id) || p.jogo); },
    aoFim(x, d) { partida = null; terminou(p.jogo, x, d); const { cfg, ...r } = x; todos({ t: 'final', p: r, d: d ? { placar: d.placar, vencedor: d.vencedor } : null, noticia: C.ultimaManchete }); if (C.eus) return TJ().atuacao(x, d, a0, s0); U().resultado(x, d, { noticia: C.ultimaManchete, continuar: U().depoisDoJogo }); } });
}
function terminou(jogo, x, d) { // registra; se a carreira mudou no meio do caminho, registra de novo em cima da versão nova
  const reg = () => { const j = K.jogosDaData(C).find(y => y.id === jogo.id); if (j && !j.res) { K.registrar(C, j, x, d); C.emAndamento = null; U().salvar(); } }; reg(); refaz = mestre ? null : reg; descarrega(); solta(jogo.id); if (mestre) confere();
}
function entrou(id) { const p = partida; if (p.mapa[id]) return; const k = livre(p, ladoDe(p.jogo, id)); p.mapa[id] = k; p.hum[k] = nomeDe(id); if (C.eus) p.presos[k] = preso(p, id); p.J.entrarPiloto(k, p.presos[k] && p.presos[k].id); manda(id, pacote(p, id)); U().avisar(`${nomeDe(id)} entrou em campo.`); }
function largou(id) { const p = partida, k = p.mapa[id]; p.vao.delete(id); if (!k) { if (!p.J) salaJogo(); return; } delete p.mapa[id]; delete p.hum[k]; delete p.presos[k]; p.ent.tirar(k); if (p.J) p.J.largarPiloto(k); U().avisar(`${nomeDe(id)} saiu do jogo.`); }
function jogarConvidado(de, o) {
  const op = { ...U().op, ...o.op }, p = partida = { convidado: true, de, J: null, menu: true, hum: o.hum }, S = WF.Som, jg = C.eus && K.jogosDaData(C).find(y => y.id === o.jogo), a0 = jg && TJ().retrato(C), s0 = jg && K.statusEu(C, jg); let ult = 0, tx = '';
  const J = AR.remoto(o.cfg, { modo: op.comandos, humanos: Object.fromEntries(Object.keys(o.hum).map(k => [k, true])), minutos: op.tempoArcade, dificuldade: op.dificuldade, eu: o.eu, preso: o.preso, pedir: m => manda(de, m), aoSom: t => t === 'chute' ? S.chute() : t === 'apito' ? S.apito() : S.uuh() });
  const rede = { motor: J, pausar() { manda(de, { t: p.menu ? 'seguir' : 'pausar' }); return false; }, seguir: () => manda(de, { t: 'seguir' }), pular() { manda(de, { t: 'pularq' }); U().avisar('Pedido enviado. Esperando os amigos aceitarem.'); }, defender: v => manda(de, { t: 'defender', v }), pronto(tela) { p.tela = tela; p.J = J; manda(de, { t: 'cheguei' }); },
    controles(c) { const k = AR.comando(c[o.eu] || {}), s = JSON.stringify(k), n = performance.now(); if (s !== tx || n - ult > 250) { tx = s; ult = n; manda(de, { t: 'c', c: k }); } } };
  p.mostra = () => { const f = p.final; partida = null; if (o.preso && C.eus) { let n = 0; const vai = () => { if (partida) return; const u = C.eu.ult; if (u && u.jogo === o.jogo && s0) return TJ().atuacao({ ...f.p, cfg: o.cfg, lancesNota: (f.p.lancesDe || {})[o.preso.id] }, f.d, a0, s0); if (n++ > 80) return U().hub(); setTimeout(vai, 100); }; return vai(); } U().resultado({ ...f.p, cfg: o.cfg }, f.d, { noticia: f.noticia, continuar: U().depoisDoJogo }); };
  U().controle({ cfg: o.cfg, humanos: o.hum, meus: [o.eu], rede, titulo: o.titulo, ...(o.preso ? { trava: o.preso } : {}), aoSair() { manda(de, { t: 'deixei' }); fimPartida(); }, aoFim() { p.acabou = true; if (p.final) return p.mostra(); pag(`<section class="proximo centro"><h2>Fim de jogo</h2><p>Esperando ${esc(nomeDe(de))} fechar a súmula...</p></section>`); } });
}
function fimPartida() { partida = null; if (C) U().hub(); else tela(); }

// ---------- para os extras da sala (rede-copa.js): copa entre amigos, pênaltis, sinal, emotes ----------
function reconectar(txt) { // a conexão ficou muda: fecha e abre de novo, sem perder o lugar (a chave do aparelho continua a mesma)
  if (saiu || mestre) return; const w = ws; ws = null; try { if (w) w.close(); } catch (e) { /* já caiu */ } if (partida && partida.convidado) fimPartida(); aviso(txt || 'Conexão fraca. Reconectando...'); setTimeout(() => { if (!saiu && !ws) conectar(false); }, Math.min(6000, 600 * ++tent));
}
W.addEventListener && W.addEventListener('online', () => { if (!saiu && !ws && eu) conectar(mestre); });
const API = { envia(para, o) { if (para === eu) return setTimeout(() => chegou(eu, o), 0); manda(para, o); }, ouvir(t, f) { ouvir[t] = f; }, nomeDe, ligado, reconectar, aviso,
  devDe: k => (Object.entries(est).find(([id, e]) => e && e.chave === k && ligado(id)) || [])[0] || null,
  get eu() { return eu; }, get chave() { return chave; }, get nome() { return nome; }, get mestre() { return mestre; }, get gente() { return gente; }, get carreira() { return C; }, get conectado() { return !saiu && !!eu; }, get emJogo() { return !!partida; }, get ws() { return ws; } };
const R = { pode: PODE, api: API, get aqui() { return NET ? !codLink : AQUI; }, online: NET, local: { gala: false, plantoes: [] }, get ativa() { return ativa(); }, get mestre() { return mestre; }, get conectado() { return !saiu; }, get ocupado() { return !!partida; }, tela, salvou, pronto, comecar, amigosNo: jogo => candidatos(jogo).map(nomeDe), terminou, solta, viuHub, escolher, novoTecnico, pintar: pinta, get estado() { return { eu, mestre, codigo, gente, est, jogos, base, pend, girando, v: hist && hist.v, soma: C && X.soma(C), partida }; } };
try { nome = localStorage.getItem('wfm_nome_rede') || ''; } catch (e) { /* sem memória */ }
WF.Rede = R;
})(window);
