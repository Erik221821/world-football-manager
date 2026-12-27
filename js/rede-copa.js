/* EXTRAS DA SALA DE AMIGOS (tela + recados): Copa entre amigos (mata-mata), pênaltis cobrados de verdade entre dois
   aparelhos, desafio só de pênaltis, sinal da conexão (verde/amarelo/vermelho com ms), reconexão automática quando a
   conexão fica muda, frases rápidas ("Golaço!", "GG"...) e o ranking entre amigos guardado neste aparelho.
   As regras da Copa ficam em copa-amigos.js; a conexão é a de rede.js (WFM.Rede.api). */
(function (W) {
'use strict';
const WF = W.WFM, { Motor: M } = WF, U = () => WF.UI, V = () => WF.Visual, CA = () => WF.CopaAmigos, A = () => WF.Rede && WF.Rede.api;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const FRASES = ['⚽ Golaço!', '🍀 Que sorte!', '🤝 GG', '😂 Kkkkk', '👏 Boa!', '🔥 Tá pegando fogo!', '😱 Não acredito!', '⏳ Já volto'];
const ZONAS = ['↖ Alto esquerda', '⬆ Alto meio', '↗ Alto direita', '↙ Baixo esquerda', '⬇ Baixo meio', '↘ Baixo direita'], LADOS = ['⬅ Esquerda', '⏺ Meio', '➡ Direita'];
let copa = null, naTela = false, pen = null, lat = {}, ultPong = 0, ultPulso = 0, ultEmo = 0, aberto = false, novidade = false, duelo = null;
const paraMestre = o => { const a = A(); if (a.mestre) a.envia(a.eu, o); else a.envia('m', o); };
const espalha = () => { const a = A(); if (!a || !a.mestre || !copa) return; for (const g of a.gente) a.envia(g.id, { t: 'cpEstado', copa }); if (!a.gente.some(g => g.id === a.eu)) a.envia(a.eu, { t: 'cpEstado', copa }); };

// ---------- sinal e frases rápidas: um botãozinho no canto ----------
function widget() {
  const a = A(), on = !!(a && a.conectado); let w = $('.rc-w'); if (!on) { if (w) w.remove(); return; }
  if (!w) { w = document.createElement('div'); w.className = 'rc-w'; w.innerHTML = '<button type="button" class="rc-sinal" aria-label="Sinal da conexão e frases rápidas"><i></i><b></b></button><button type="button" class="rc-copa" hidden>🏆 Copa</button><div class="rc-emos" hidden></div>'; document.body.append(w);
    w.querySelector('.rc-sinal').onclick = () => { aberto = !aberto; desenhaEmos(); }; w.querySelector('.rc-copa').onclick = () => abrir(); }
  const ms = medida(), q = ms === null ? 'v' : ms < 150 ? 'g' : ms < 350 ? 'y' : 'r', s = w.querySelector('.rc-sinal'); s.className = 'rc-sinal ' + q; s.querySelector('b').textContent = a.mestre && !a.gente.some(g => g.id !== a.eu) ? 'Sala aberta' : ms === null ? 'sem sinal' : ms + ' ms';
  s.title = q === 'g' ? 'Conexão boa' : q === 'y' ? 'Conexão média' : 'Conexão ruim'; w.querySelector('.rc-copa').hidden = !(copa && !naTela && !copa.fim || novidade && !naTela);
}
function medida() { const a = A(), agora = performance.now(), v = Object.entries(lat).filter(([id, x]) => agora - x.t < 9000 && a.gente.some(g => g.id === id)).map(([, x]) => x.ms); if (a.mestre && !a.gente.some(g => g.id !== a.eu)) return 0; return v.length ? Math.max(...v) : null; }
function desenhaEmos() { const d = $('.rc-emos'); if (!d) return; d.hidden = !aberto; d.innerHTML = aberto ? FRASES.map((f, i) => `<button type="button" data-emo="${i}">${f}</button>`).join('') : ''; d.querySelectorAll('[data-emo]').forEach(b => b.onclick = () => emote(+b.dataset.emo)); }
function emote(i) { const a = A(), agora = Date.now(); if (agora - ultEmo < 1500) return; ultEmo = agora; aberto = false; desenhaEmos(); for (const g of a.gente) if (g.id !== a.eu) a.envia(g.id, { t: 'emo', k: i, nome: a.nome }); balao(a.nome + ' (você)', FRASES[i]); }
function balao(quem, txt) { const b = document.createElement('div'); b.className = 'rc-balao'; b.innerHTML = `<b>${esc(quem)}</b> ${esc(txt)}`; document.body.append(b); setTimeout(() => b.classList.add('vai'), 2600); setTimeout(() => b.remove(), 3200); }
let tp = 0;
function pulso() { // a cada 2,5 s: mede o tempo de ida e volta e confere se a conexão não ficou muda
  const a = A(); widget(); if (!a || !a.conectado) { ultPong = 0; return; } const q = Math.round(performance.now());
  if (a.mestre) { for (const g of a.gente) if (g.id !== a.eu) a.envia(g.id, { t: 'ping', q }); } else { a.envia('m', { t: 'ping', q }); const ag = Date.now(), J = a.partida && a.partida.J; if (!ultPong || ag - ultPulso > 6000) ultPong = ag; ultPulso = ag; ultPong = Math.max(ultPong, a.ouviu || 0); /* qualquer recado é sinal de vida; aparelho que travou montando o estádio não é queda */ if (ag - ultPong > (J && J.recebeu ? 15000 : 45000) && a.ws) { ultPong = Date.now(); a.reconectar('A conexão ficou muda. Reconectando...'); } }
  if (pen && pen.outro && !pen.fim) pen.checar();
}
function ligarRecados() {
  const a = A(); if (!a || ligarRecados.ja) return; ligarRecados.ja = 1;
  a.ouvir('ping', (de, o) => a.envia(de, { t: 'pong', q: o.q }));
  a.ouvir('pong', (de, o) => { const ms = Math.max(1, Math.round(performance.now() - (+o.q || 0))); if (ms < 60000) lat[de] = { ms, t: performance.now() }; ultPong = Date.now(); });
  a.ouvir('emo', (de, o) => { const f = FRASES[+o.k]; if (f) balao(a.nomeDe(de), f); });
  // copa: quem manda na sala guarda e espalha
  a.ouvir('cpEntrar', (de, o) => { if (!a.mestre || !copa || copa.fase !== 'insc' || !o.k) return; copa.insc = copa.insc.filter(x => x.k !== o.k); if (o.time && CA().time(o.time) && !copa.insc.some(x => x.time === o.time)) copa.insc.push({ k: String(o.k), nome: String(o.nome || a.nomeDe(de)).slice(0, 20), time: o.time }); espalha(); });
  a.ouvir('cpPen', (de, o) => { if (!a.mestre || !copa || copa.fase !== 'jogo') return; const f = +o.f, i = +o.i, x = copa.chave.fases[f] && copa.chave.fases[f][i]; if (!x || !x.res || !x.res.pen || !x.res.pen.pend || !Array.isArray(o.pl)) return; CA().penaltis(copa.chave, f, i, [+o.pl[0] || 0, +o.pl[1] || 0]); fecharFase(); espalha(); });
  a.ouvir('cpEstado', (de, o) => { if (!o.copa) return; copa = o.copa; anotar(); if (naTela && !pen) abrir(); else { novidade = true; widget(); } confereMeuPen(); });
  a.ouvir('cpRes', (de, o) => { if (!a.mestre || !copa || copa.fase !== 'jogo' || !Array.isArray(o.pl)) return; if (CA().resultado(copa.chave, +o.f, +o.i, o.pl)) { fecharFase(); espalha(); } });
  // pênaltis entre dois aparelhos: cada escolha vai direto para o outro
  a.ouvir('pc', (de, o) => { if (pen && pen.id === o.id) pen.chegou(+o.n, o.papel, o.v); });
  a.ouvir('duelo', (de, o) => { if (pen || a.emJogo) return a.envia(de, { t: 'dueloNao', id: o.id }); U().perguntar('🥅 Desafio de pênaltis', `<p><b>${esc(a.nomeDe(de))}</b> chamou você para uma disputa de pênaltis.</p>`, [['Agora não', () => a.envia(de, { t: 'dueloNao', id: o.id })], ['Aceitar', () => { a.envia(de, { t: 'dueloOk', id: o.id }); comecarDuelo(o, false, de); }, 'ouro']]); });
  a.ouvir('dueloOk', (de, o) => { if (duelo && duelo.id === o.id) comecarDuelo(duelo, true, de); });
  a.ouvir('dueloNao', (de, o) => { if (duelo && duelo.id === o.id) { duelo = null; U().avisar(`${a.nomeDe(de)} não pode agora.`); } });
}
function anotar() { // ranking: cada jogo entre dois amigos conta uma vez neste aparelho
  if (!copa || !copa.chave) return; copa.chave.fases.forEach((fase, f) => fase.forEach((x, i) => { if (!x.res || x.res.v === undefined || !x.a.k || !x.b.k) return; const p = x.res.pen && x.res.pen.pl; if (WF.Amigos) return void WF.Amigos.registrar({ id: `${copa.id}|${f}|${i}`, tipo: 'partida', a: x.a.nome, b: x.b.nome, ga: x.res.pl[0], gb: x.res.pl[1], pen: p || null }); CA().anotar(`${copa.id}|${f}|${i}`, x.a.nome, x.b.nome, x.res.pl[0], x.res.pl[1], p ? { pen: 1, venceu: x.res.v ? x.b.nome : x.a.nome } : null); }));
  if (copa.chave.fim && copa.chave.campeao && copa.chave.campeao.k) CA().campeao(copa.id + '|c', copa.chave.campeao.nome);
}

// ---------- copa: ações de quem manda na sala ----------
function novaCopa() { const a = A(); copa = { id: 'c' + Date.now().toString(36), fase: 'insc', insc: [], chave: null, dono: a.nome }; espalha(); abrir(); }
function comecarCopa() { if (copa.insc.length < 2) return U().avisar('Precisa de pelo menos duas pessoas inscritas.'); copa.chave = CA().nova(copa.insc, Math.floor(Math.random() * 4294967295)); copa.fase = 'jogo'; espalha(); }
function rodarFase(tudo) { // simula a fase; pênaltis entre humanos ficam para eles (se ninguém do jogo estiver na sala, o computador cobra)
  const f = copa.chave.fases.length - 1, a0 = A(), pend = CA().rodar(copa.chave, true, x => !tudo && !!(a0.devDe(x.a.k) && a0.devDe(x.b.k) && WF.RedeX1));
  for (const i of pend) { const x = copa.chave.fases[f][i]; if ([x.a.k, x.b.k].some(k => k && A().devDe(k))) continue; const { p } = CA().jogar(copa.chave, f, i), d = CA().disputa(p).simularAteFim(); CA().penaltis(copa.chave, f, i, [d.placar.CASA, d.placar.FORA]); }
  fecharFase(); espalha();
}
function fecharFase() { if (CA().avancar(copa.chave) && copa.chave.fim) copa.fase = 'fim'; }

// ---------- tela da copa ----------
const escudo = (id, n) => { const t = CA().time(id); return t ? V().escudo(t, n || 30) : ''; };
const nomeT = id => { const t = CA().time(id); return t ? t.nome : '?'; };
function abrir() {
  const a = A(); if (!a || !a.conectado) return U().avisar('Entre em uma sala de amigos primeiro.'); naTela = true; novidade = false; widget(); const u = U(), meu = copa && copa.insc ? copa.insc.find(x => x.k === a.chave) : null;
  let h = `<section class="proximo"><h2>🏆 Copa entre amigos</h2><p class="fraco">Mata-mata em jogo único. Amigo contra amigo se joga de verdade; contra o computador, o jogo é simulado. Cada um escolhe um clube; as vagas que sobram ficam com o computador. Empate vai para os pênaltis, e quem cobra e quem defende são vocês.</p></section>`;
  if (!copa) h += `<section class="painel"><h2>Nenhuma Copa aberta</h2>${a.mestre ? '<p>1. Toque em <b>Abrir a Copa</b>.<br>2. Cada amigo escolhe um clube no aparelho dele.<br>3. Toque em <b>Começar</b>.</p><button class="btn ouro" id="cpNova">🏆 Abrir a Copa</button>' : '<p class="fraco">Peça para quem abriu a sala tocar em “Copa entre amigos”.</p>'}</section>`;
  else if (copa.fase === 'insc') {
    const cl = CA().clubes(24); h += `<section class="painel"><h2>Inscritos (${copa.insc.length})</h2><ul class="rede-gente">${copa.insc.map(x => `<li class="ok">${escudo(x.time)}<span><b>${esc(x.nome)}${x.k === a.chave ? ' (você)' : ''}</b><small>${esc(nomeT(x.time))}</small></span></li>`).join('') || '<li><span class="fraco">Ninguém ainda.</span></li>'}</ul>${a.mestre ? `<div class="acoes"><button class="btn ouro" id="cpVai" ${copa.insc.length < 2 ? 'disabled' : ''}>Começar a Copa</button><button class="btn vermelho" id="cpFim">Cancelar</button></div>` : '<p class="fraco">Quem abriu a sala começa quando todos escolherem.</p>'}</section>
    <section class="painel"><h2>${meu ? 'Trocar de clube' : 'Escolha o seu clube'}</h2><div class="rede-times">${cl.map(c => { const usado = copa.insc.find(x => x.time === c.id && x.k !== a.chave); return `<button data-cp="${c.id}" ${usado ? 'disabled' : ''} aria-pressed="${!!(meu && meu.time === c.id)}">${escudo(c.id, 40)}<b>${esc(c.nome)}</b><small>${usado ? 'Com ' + esc(usado.nome) : 'Nível ' + c.nv}</small></button>`; }).join('')}</div>${meu ? '<button class="btn" id="cpSai">Sair da Copa</button>' : ''}</section>`;
  } else {
    const K = copa.chave, fz = K.fases.length - 1, atual = K.fases[fz], pend = atual.some(x => x.res && x.res.pen && x.res.pen.pend), jogou = atual.some(x => x.res || x.vivo), vivos = atual.filter(x => x.vivo).length;
    if (copa.fase === 'fim') h += `<section class="proximo centro"><p style="font-size:3rem;margin:0">🏆</p>${escudo(K.campeao.time, 80)}<h2>${esc(K.campeao.k ? K.campeao.nome : nomeT(K.campeao.time))} é campeão!</h2><p>${esc(nomeT(K.campeao.time))}</p>${a.mestre ? '<button class="btn ouro" id="cpNova">Outra Copa</button>' : ''}</section>`;
    else h += `<section class="painel"><h2>${esc(CA().nomeFase(atual.length))}</h2>${pend ? '<p>🥅 Tem jogo empatado: os pênaltis estão sendo cobrados.</p>' : ''}${vivos ? `<p>⚽ ${vivos === 1 ? 'Um jogo' : vivos + ' jogos'} entre amigos para jogar agora, cada um no seu aparelho.</p>` : ''}${a.mestre && !jogou ? '<button class="btn ouro" id="cpRoda">▶ Jogar esta fase</button>' : !jogou ? '<p class="fraco">Esperando quem abriu a sala dar o apito.</p>' : ''}</section>`;
    h += K.fases.map((fase, f) => `<section class="painel"><h3>${esc(CA().nomeFase(fase.length))}</h3><ul class="rc-jogos">${fase.map((x, i) => linhaJogo(x, f, i, a)).join('')}</ul></section>`).reverse().join('');
  }
  h += ranking();
  u.tela(u.cabecalho('Copa entre amigos', 'Sala') + `<main class="pagina rede">${h}</main>`); u.aoVoltar(() => { naTela = false; WF.Rede.tela(); });
  const b = (q, f) => { const x = $(q); if (x) x.onclick = f; }; b('#cpNova', novaCopa); b('#cpVai', comecarCopa); b('#cpRoda', () => rodarFase()); b('#cpFim', () => { copa = null; espalha(); abrir(); }); b('#cpSai', () => { paraMestre({ t: 'cpEntrar', k: a.chave, nome: a.nome, time: null }); });
  $$('[data-cp]').forEach(x => x.onclick = () => paraMestre({ t: 'cpEntrar', k: a.chave, nome: a.nome, time: x.dataset.cp }));
  $$('[data-ver]').forEach(x => x.onclick = () => assistir(+x.dataset.f, +x.dataset.ver)); $$('[data-pen]').forEach(x => x.onclick = () => confereMeuPen(true)); $$('[data-viva]').forEach(x => x.onclick = () => WF.RedeX1.copa(+x.dataset.f, +x.dataset.viva, copa.chave.fases[+x.dataset.f][+x.dataset.viva])); $$('[data-simula]').forEach(x => x.onclick = () => U().perguntar('Simular este jogo?', '<p>O computador joga pelos dois amigos.</p>', [['Esperar', () => {}, 'ouro'], ['Simular', () => { rodarFase(true); }]])); b('#cpZera', () => U().perguntar('Zerar o ranking?', '<p>Apaga o ranking deste aparelho.</p>', [['Manter', () => {}, 'ouro'], ['Zerar', () => { CA().zerarRanking(); abrir(); }]]));
  $$('[data-duelo]').forEach(x => x.onclick = () => desafiar(x.dataset.duelo));
}
function linhaJogo(x, f, i, a) {
  const quem = l => l.k ? `${esc(l.nome)}${l.k === a.chave ? ' (você)' : ''}` : '🖥️ Computador', r = x.res, meu = x.a.k === a.chave || x.b.k === a.chave;
  const pl = r ? `<b>${r.pl[0]} x ${r.pl[1]}</b>${r.pen && r.pen.pl ? ` <small>(pên. ${r.pen.pl[0]} x ${r.pen.pl[1]})</small>` : r.pen && r.pen.pend ? ' <small>🥅 pênaltis...</small>' : ''}` : '<span class="fraco">x</span>';
  const ganhou = l => r && r.v !== undefined && (r.v ? x.b : x.a) === l ? ' rc-vence' : '';
  return `<li class="${meu ? 'rc-meu' : ''}"><span class="rc-lado${ganhou(x.a)}">${escudo(x.a.time, 26)} ${esc(nomeT(x.a.time))}<small>${quem(x.a)}</small></span><span class="rc-pl">${pl}</span><span class="rc-lado dir${ganhou(x.b)}">${esc(nomeT(x.b.time))} ${escudo(x.b.time, 26)}<small>${quem(x.b)}</small></span>${x.vivo && meu ? `<button class="btn mini ouro" data-f="${f}" data-viva="${i}">⚽ Jogar</button>` : ''}${x.vivo && a.mestre ? `<button class="btn mini" data-f="${f}" data-simula="${i}">Simular</button>` : ''}${r && !r.pen && !r.real ? `<button class="btn mini" data-f="${f}" data-ver="${i}">📺 Ver</button>` : ''}${r && r.pen && r.pen.pend && meu ? '<button class="btn mini ouro" data-pen="1">🥅 Cobrar</button>' : ''}</li>`;
}
function ranking() {
  const R = CA().ranking(), a = A(), outros = a ? a.gente.filter(g => g.id !== a.eu) : [];
  return `<section class="painel"><h2>📊 Ranking entre amigos <small class="fraco">(neste aparelho)</small></h2>${R.length ? `<div class="rolar"><table class="lista"><thead><tr><th>#</th><th>Nome</th><th class="n">Pontos</th><th class="n">🏆</th><th class="n">J</th><th class="n">V</th><th class="n">E</th><th class="n">D</th><th class="n">Gols</th><th class="n">🥅</th></tr></thead><tbody>${R.map((x, i) => `<tr><td>${i + 1}º</td><td><b>${esc(x.nome)}</b></td><td class="n"><b>${x.pts}</b></td><td class="n">${x.copas}</td><td class="n">${x.j}</td><td class="n">${x.v}</td><td class="n">${x.e}</td><td class="n">${x.d}</td><td class="n">${x.gp}:${x.gc}</td><td class="n">${x.pen}</td></tr>`).join('')}</tbody></table></div><p class="pq fraco">Título vale 10 pontos, vitória 3, empate 1 e disputa de pênaltis ganha 1.</p><button class="btn mini" id="cpZera">Zerar o ranking</button>` : '<p class="fraco">Ainda sem jogos entre amigos. Joguem uma Copa ou um desafio de pênaltis.</p>'}
  ${outros.length ? `<h3>🥅 Desafio só de pênaltis</h3><div class="acoes">${outros.map(g => `<button class="btn" data-duelo="${esc(g.id)}">Desafiar ${esc(g.nome)}</button>`).join('')}</div>` : ''}</section>`;
}
function assistir(f, i) { const { cfg } = CA().jogar(copa.chave, f, i), u = U(); naTela = false; u.partida({ cfg, comandos: [], tl: 0, modo: 'melhores', humanos: null, titulo: 'Copa entre amigos', aoSair: abrir, aoFim: abrir }); }

// ---------- pênaltis de verdade entre dois aparelhos (usa a Disputa de penaltis.js, sem mexer na tela de pênaltis) ----------
function confereMeuPen(forca) {
  const a = A(); if (!copa || !copa.chave || pen) return; const f = copa.chave.fases.length - 1, fase = copa.chave.fases[f]; const i = fase.findIndex(x => x.res && x.res.pen && x.res.pen.pend && (x.a.k === a.chave || x.b.k === a.chave)); if (i < 0) return;
  if (a.emJogo && !forca) { novidade = true; return widget(); } const x = fase[i], { p } = CA().jogar(copa.chave, f, i), meuL = x.a.k === a.chave ? 'CASA' : 'FORA', outroK = meuL === 'CASA' ? x.b.k : x.a.k;
  disputar({ id: `${copa.id}|${f}|${i}`, p, meuL, outroK, nomes: { CASA: x.a.k ? x.a.nome : 'Computador', FORA: x.b.k ? x.b.nome : 'Computador' }, fim: pl => { paraMestre({ t: 'cpPen', f, i, pl }); abrir(); } });
}
function desafiar(dev) { const a = A(), cl = CA().clubes(12), r = M.criarRng(Date.now() >>> 0), ta = r.item(cl).id, tb = r.item(cl.filter(c => c.id !== ta)).id; duelo = { id: 'd' + Date.now().toString(36), seed: Math.floor(Math.random() * 4294967295), ta, tb, ka: a.chave, na: a.nome, kb: null, de: dev }; a.envia(dev, { t: 'duelo', ...duelo }); U().avisar(`Desafio enviado para ${a.nomeDe(dev)}. Esperando a resposta...`); }
function comecarDuelo(o, souA, dev) { // dev = o aparelho do outro
  const a = A(), nB = souA ? a.nomeDe(dev) : a.nome; duelo = null; const fake = { seed: o.seed >>> 0, fases: [[{ a: { k: o.ka, nome: o.na, time: o.ta }, b: { k: 'b', nome: nB, time: o.tb }, res: null }]] }, { p } = CA().jogar(fake, 0, 0);
  disputar({ id: o.id, p, meuL: souA ? 'CASA' : 'FORA', outroDev: dev, nomes: { CASA: o.na, FORA: nB }, fim: (pl, d) => { if (WF.Amigos) WF.Amigos.registrar({ id: 'duelo|' + o.id, tipo: 'penaltis', a: o.na, b: nB, ga: pl[0], gb: pl[1] }); else CA().anotar('duelo|' + o.id, o.na, nB, 0, 0, { pen: 1, venceu: d.vencedor === 'CASA' ? o.na : nB }); abrir(); } });
}
function disputar(o) {
  const a = A(), d = CA().disputa(o.p), cas = o.p.cfg.casa.time, fora = o.p.cfg.fora.time, rec = {}, u = U(); naTela = false;
  const devOutro = () => o.outroDev ? (a.gente.some(g => g.id === o.outroDev) ? o.outroDev : null) : o.outroK ? a.devDe(o.outroK) : null;
  pen = { id: o.id, outro: !!(o.outroK || o.outroDev), fim: false, chegou(n, papel, v) { rec[n + papel] = v; tenta(); }, checar() { if (!devOutro() && pen.outro) { pen.outro = false; U().avisar('O amigo saiu. O computador cobra por ele.'); tenta(); } } };
  let n = 0, minha = null; const L = o.meuL, eu = { CASA: L === 'CASA', FORA: L === 'FORA' };
  if (WF.PenaltisTela && u.tela) { // a disputa bonita de penaltis-tela.js: mira, força, goleiro na hora certa; as escolhas viajam no mesmo recado 'pc'
    const OL = L === 'CASA' ? 'FORA' : 'CASA', fimId = o.id; u.tela(u.cabecalho('🥅 Pênaltis entre amigos', 'Sair') + '<main class="pagina"><div id="rcPen"></div></main>');
    const tp = WF.PenaltisTela.abrir(document.getElementById('rcPen'), { cfg: o.p.cfg, disputa: d, humanos: { [L]: o.nomes[L], [OL]: pen.outro ? o.nomes[OL] : null }, remotos: pen.outro ? { [OL]: true } : {}, opcoes: Object.assign({}, u.op || {}, { penAvancado: false }),
      aoFim: () => { if (pen && pen.id === fimId) { pen.fim = true; pen = null; } o.fim([d.placar.CASA, d.placar.FORA], d); } });
    tp.onEscolhaLocal(x => { const dv = devOutro(); if (dv) a.envia(dv, { t: 'pc', id: o.id, n: x.n, papel: x.papel === 'cobrador' ? 'c' : 'g', v: x.escolha }); });
    pen.chegou = (k, papel, v) => tp.receberEscolhaRemota({ n: k, papel, escolha: v });
    pen.checar = () => { if (!devOutro() && pen.outro) { pen.outro = false; U().avisar('O amigo saiu. O computador cobra por ele.'); tp.semRemoto(); } };
    u.aoVoltar(() => U().perguntar('Sair dos pênaltis?', '<p>O computador cobra por você até o fim.</p>', [['Ficar', () => {}, 'ouro'], ['Sair', () => { tp.fechar(); while (!d.vencedor) { const ia = d.ia(); d.cobrar(ia.esc, ia.def); } if (pen && pen.id === fimId) { pen.fim = true; pen = null; } o.fim([d.placar.CASA, d.placar.FORA], d); }]]));
    return;
  }
  const placar = () => `<div class="rc-pen-pl"><span>${V().escudo(cas, 40)}<b>${esc(o.nomes.CASA)}</b><small>${esc(cas.nome)}</small></span><strong>${d.placar.CASA} x ${d.placar.FORA}</strong><span>${V().escudo(fora, 40)}<b>${esc(o.nomes.FORA)}</b><small>${esc(fora.nome)}</small></span></div><p class="rc-bolas">${d.hist.map(h => `<i class="${h.resultado === 'GOL' ? 'ok' : 'erro'}">${h.time === 'CASA' ? 'C' : 'F'}${h.resultado === 'GOL' ? '✓' : '✕'}</i>`).join('')}</p>`;
  const tela = (meio) => u.tela(u.cabecalho('🥅 Pênaltis entre amigos', 'Sair') + `<main class="pagina rede"><section class="proximo centro rc-pen">${placar()}${meio}</section></main>`);
  function proxima() {
    const p = d.proximo(); if (!p) return terminar(); n = d.hist.length; minha = null; const souC = eu[p.time], souG = eu[p.rival], cob = p.cobrador.j, gol = p.goleiro.j, info = `<p><b>${p.subita ? 'Morte súbita' : 'Cobrança ' + p.numero}</b>${p.decisiva ? ' · <em>decisiva!</em>' : ''}</p>`;
    if (souC) { tela(`${info}<h3>Você bate: ${esc(cob.nome)}</h3><p>Escolha onde chutar.</p><div class="rc-gol seis">${ZONAS.map((z, i) => `<button data-z="${i}">${z}</button>`).join('')}</div>`); $$('[data-z]').forEach(b => b.onclick = () => escolhe('c', { zona: +b.dataset.z, forca: 65, timing: null })); }
    else if (souG) { tela(`${info}<h3>Você defende: ${esc(gol.nome)}</h3><p>${esc(cob.nome)} vai bater. Para onde você pula?</p><div class="rc-gol tres">${LADOS.map((z, i) => `<button data-g="${i}">${z}</button>`).join('')}</div>`); $$('[data-g]').forEach(b => b.onclick = () => escolhe('g', { lado: +b.dataset.g, esperar: false })); }
    u.aoVoltar(() => U().perguntar('Sair dos pênaltis?', '<p>O computador cobra por você até o fim.</p>', [['Ficar', () => {}, 'ouro'], ['Sair', () => { while (!d.vencedor) { const ia = d.ia(); d.cobrar(ia.esc, ia.def); } terminar(); }]]));
  }
  function escolhe(papel, v) { if (rec[n + papel] !== undefined) return; rec[n + papel] = v; minha = papel; const dv = devOutro(); if (dv) a.envia(dv, { t: 'pc', id: o.id, n, papel, v }); tela(`<h3>Escolha feita ✅</h3><p class="fraco">Esperando ${esc(o.nomes[L === 'CASA' ? 'FORA' : 'CASA'])}...</p>`); tenta(); }
  function tenta() {
    if (pen.fim) return; const p = d.proximo(); if (!p) return; const k = d.hist.length; if (k !== n) return; const ia = d.ia(), cpu = !pen.outro, outro = eu[p.time] ? 'g' : 'c';
    if (cpu && rec[k + outro] === undefined) rec[k + outro] = outro === 'c' ? ia.esc : ia.def; if (rec[k + 'c'] === undefined || rec[k + 'g'] === undefined) return;
    const r = d.cobrar(rec[k + 'c'], rec[k + 'g']); WF.Som && (r.resultado === 'GOL' ? WF.Som.gol && WF.Som.gol() : WF.Som.uuh && WF.Som.uuh());
    tela(`<h2 class="rc-res ${r.resultado === 'GOL' ? 'ok' : 'erro'}">${{ GOL: 'GOL!', DEFENDIDO: 'DEFENDEU!', TRAVE: 'NA TRAVE!', FORA: 'PARA FORA!' }[r.resultado] || r.resultado}</h2><p>${esc(p.cobrador.j.nome)} bateu no ${esc(ZONAS[r.zona] ? ZONAS[r.zona].slice(2).toLowerCase() : 'gol')}.</p>`); setTimeout(proxima, 1600);
  }
  function terminar() { pen.fim = true; const v = d.vencedor, nome = o.nomes[v], pl = [d.placar.CASA, d.placar.FORA]; const id = o.id; tela(`<h2>🏆 ${esc(nome)} vence nos pênaltis!</h2><p class="grandao">${pl[0]} x ${pl[1]}</p><button class="btn ouro" id="rcOk">Continuar</button>`); $('#rcOk').onclick = () => { if (pen && pen.id === id) pen = null; o.fim(pl, d); }; }
  proxima();
}

// ---------- botões na tela da sala ----------
function botoes() { return `<section class="painel rc-extra"><h2>🎉 Brincar com quem está na sala</h2><div class="acoes"><button class="btn ouro" id="rcCopa">🏆 Copa entre amigos${copa && !copa.fim ? ' <b class="bolha">!</b>' : ''}</button></div><p class="pq fraco">Mata-mata rápido: cada um escolhe um clube, e o empate é decidido nos pênaltis cobrados por vocês. Lá também tem o ranking e o desafio só de pênaltis. Use o botão do sinal (no canto) para mandar frases rápidas como “Golaço!” e “GG”.</p></section>`; }
function ligar() { ligarRecados(); const b = $('#rcCopa'); if (b) b.onclick = abrir; naTela = false; widget(); }
setInterval(() => { try { if (A()) { ligarRecados(); pulso(); } } catch (e) { /* a sala segue sem os extras */ } }, 2500);
WF.RedeCopa = { botoes, ligar, abrir, disputar, meuResultado: (m, pl) => paraMestre({ t: 'cpRes', f: m.f, i: m.i, pl }), FRASES, get copa() { return copa; }, medida, emote };
})(window);
