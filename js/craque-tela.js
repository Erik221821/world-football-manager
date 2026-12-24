/* TELAS DO CRAQUE: loja, mídia (propagandas, entrevistas, seguidores e presentes), conversa do capitão com o técnico,
   a várzea do começo das carreiras, a pelada no campo de terra e os desafios. O motor fica em craque.js. */
(function (W) {
'use strict';
const WF = W.WFM, { Motor: M, Dados: D, Carreira: K, Visual: V } = WF, U = () => WF.UI, X = () => WF.CRAQUE;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const $ = (s, p) => (p || document.getElementById('app')).querySelector(s), $$ = (s, p) => [...(p || document.getElementById('app')).querySelectorAll(s)];
const vg = n => String(n).replace('.', ','), din = v => K.dinheiro(v), REDE = () => !!(WF.Rede && WF.Rede.ativa);
const segFmt = n => n >= 1e6 ? vg((n / 1e6).toFixed(1)) + ' mi' : n >= 1e3 ? Math.round(n / 1e3) + ' mil' : String(n);
const est3 = n => `<span class="est5">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>`;
let cat = 'chuteira';

// ---------- loja ----------
function loja(el) {
  if (WF.LojaTela) return WF.LojaTela.loja(el); // a loja com as imagens (js/loja-tela.js)
  const C = U().C, e = C.eu, L = K.LOJA; K.seguidoresEu(C); const cats = K.CATS_LOJA, usa = { chuteira: 1, visual: 1, comemora: 1 };
  const item = ([k, x]) => { const p = K.precoLoja(C, k), tem = e.loja[k], ok = e.din >= p, fig = x.cor ? `<span class="cr-cor" style="background:${x.cor}" aria-hidden="true"></span>` : `<span aria-hidden="true">${x.ico}</span>`;
    const b = tem && usa[x.cat] ? (e.usa[x.cat] === k ? '<i class="tag certo">Usando</i>' : `<button class="btn mini" data-usa="${k}">Usar</button>`) : tem ? '<i class="tag certo">É seu</i>' : `<button class="btn mini ${ok ? 'ouro' : ''}" data-cp="${k}" ${ok ? '' : 'disabled'}>${din(p)}</button>`;
    return `<div class="${tem ? 'tem' : ''}">${fig}<b>${esc(x.nome)}</b><small>${esc(x.txt)}</small>${b}</div>`; };
  el.innerHTML = `<section class="painel"><h2>🛍️ Loja</h2><p>Seu dinheiro: <b class="grandao">${din(e.din)}</b></p><p class="pq fraco">Chuteira e cabelo aparecem em campo. A comemoração aparece quando você marca. O resto ajuda na moral, no fôlego ou na fama.</p>
  <nav class="seg subabas">${Object.entries(cats).map(([k, [i, n]]) => `<button data-cat="${k}" aria-pressed="${k === cat}">${i} ${n}</button>`).join('')}</nav>
  <div class="compras">${Object.entries(L).filter(([, x]) => x.cat === cat).map(item).join('')}</div></section>
  ${e.presentes.length ? `<section class="painel"><h2>🎁 Presentes que você ganhou</h2><div class="compras">${e.presentes.map(p => { const x = L[p.k]; return x ? `<div class="tem"><span aria-hidden="true">${x.ico}</span><b>${esc(x.nome)}</b><small>Presente da ${esc(p.marca)}</small></div>` : ''; }).join('')}</div></section>` : ''}`;
  $$('[data-cat]', el).forEach(b => b.onclick = () => { cat = b.dataset.cat; loja(el); });
  $$('[data-cp]', el).forEach(b => b.onclick = () => { const k = b.dataset.cp, m = K.comprarLoja(C, k); U().salvar(); loja(el); U().avisar(m || `${L[k].ico} ${L[k].nome}: agora é seu.`); });
  $$('[data-usa]', el).forEach(b => b.onclick = () => { K.usarLoja(C, b.dataset.usa); U().salvar(); loja(el); });
}

// ---------- mídia ----------
function midia(el) {
  const C = U().C, e = C.eu, seg = K.seguidoresEu(C), pp = K.propagandasEu(C), q = K.entrevistaEu(C), cap = K.ehCapitao(C), d = C.temporada * 1000 + C.data;
  el.innerHTML = `<div class="grade g2 duas"><section class="painel"><h2>📱 ${segFmt(seg)} seguidores</h2><p>Gols, boas notas, entrevistas e propagandas trazem gente nova. Quanto mais fama, mais rápido cresce.</p>${e.patro && e.patro.fim >= C.temporada ? `<p>🤝 Patrocinador: <b>${esc(e.patro.marca)}</b>. De vez em quando a marca manda presentes.</p>` : '<p class="pq fraco">Sem patrocinador. Com mais fama, as marcas ligam (aba Vida).</p>'}</section>
  <section class="painel"><h2>©️ Capitão</h2>${cap ? '<p>A braçadeira é sua. Antes de cada jogo, o técnico ouve as suas ideias.</p>' : `<p>Para virar capitão falta: ${K.falta(C).map(esc).join(', ') || 'um pouco mais de tempo'}.</p>`}</section>
  <section class="painel"><h2>🎙️ Entrevista</h2>${q ? `<p>“${esc(q.p)}”</p><button class="btn ouro" id="crEnt">Responder</button>` : '<p class="pq fraco">Depois de cada jogo, os repórteres esperam você aqui.</p>'}</section>
  <section class="painel"><h2>📣 Propagandas</h2><p class="pq fraco">Uma por data. Dá dinheiro e fama, mas cansa. Propaganda demais irrita o técnico.</p><div class="compras">${pp.map(p => `<div><span aria-hidden="true">${p.ico}</span><b>${esc(p.nome)}</b><small>${p.pode ? `${esc(p.txt)} +${din(p.v)}${p.cond ? `, fôlego ${p.cond}` : ''}` : esc(p.motivo)}</small><button class="btn mini ${p.pode && e.propD !== d ? 'ouro' : ''}" data-pp="${p.k}" ${p.pode && e.propD !== d ? '' : 'disabled'}>Fazer</button></div>`).join('')}</div></section></div>`;
  const b = $('#crEnt', el); if (b) b.onclick = () => entrevista(() => midia(el));
  $$('[data-pp]', el).forEach(x => x.onclick = () => { const r = K.fazerPropaganda(C, x.dataset.pp); U().salvar(); midia(el); U().avisar(r.msg); });
}
function entrevista(volta) {
  const C = U().C, q = K.entrevistaEu(C); if (!q) return volta && volta(); if (WF.CasaTela && WF.CasaTela.entrevista(volta)) return;
  U().perguntar('🎙️ Entrevista', `<p class="grande">“${esc(q.p)}”</p><p class="pq fraco">A resposta sai no jornal e mexe com o técnico, a torcida e a sua fama.</p>${q.ops.map(o => `<p><b>${o[0]}</b>: ${esc(o[1])}</p>`).join('')}`, q.ops.map((o, i) => [o[0], () => { const h = K.responderEntrevistaEu(C, i); U().salvar(); U().avisar('📰 ' + h); if (volta) volta(); }, i ? '' : 'ouro']).concat([['Não falar', () => { C.eu.entrevista = C.eu.ult.jogo; U().salvar(); if (volta) volta(); }]]));
}

// ---------- início da carreira de jogador: técnico, capitão e presentes ----------
function depois(aba, el) {
  const C = U().C; if (!C || !C.eu || !el) return; const e = C.eu;
  if (e.novoPresente && K.LOJA[e.novoPresente]) { const x = K.LOJA[e.novoPresente]; delete e.novoPresente; U().salvar(); U().avisar(`🎁 A ${e.patro ? e.patro.marca : 'sua marca'} mandou: ${x.nome}!`); }
  if (aba !== 'inicio' || e.semClube) return; const s = K.estiloDe(C, e.clube), T = K.TREINOS_EU, q = K.entrevistaEu(C), cap = K.ehCapitao(C);
  const h3 = el.querySelector('.hub3d'); (h3 || el).insertAdjacentHTML(h3 ? 'afterend' : 'afterbegin', `<section class="painel craque-ini"><div><h3>🧢 ${esc(s ? s.tec : K.tecnico(C, e.clube))}</h3>${s ? `<p>${s.ico} <b>${esc(s.nome)}</b>: ${esc(s.txt)}<br><small class="fraco">Treino que ele mais valoriza: ${T[s.treino] ? T[s.treino].ico + ' ' + T[s.treino].nome : '-'}</small></p>` : ''}</div>
  <div><h3>${cap ? '©️ Você é o capitão' : '©️ Capitão'}</h3><p>${cap ? 'Antes dos jogos, você dá ideias ao técnico.' : `<small class="fraco">Falta: ${K.falta(C).map(esc).join(', ')}</small>`}</p></div>
  <div><h3>📱 ${segFmt(K.seguidoresEu(C))} seguidores</h3>${q ? '<button class="btn mini ouro" id="crEnt">🎙️ Dar entrevista</button>' : '<p><small class="fraco">Loja e propagandas na aba Vida.</small></p>'}</div></section>`);
  const b = $('#crEnt', el); if (b) b.onclick = () => entrevista(() => WF.TelaJogador.hub('inicio'));
}
function antesDoJogo(jogo, seguir) { // o capitão conversa com o técnico
  const C = U().C; if (REDE() || !C.eu || !K.ehCapitao(C) || C.eu.dica && C.eu.dica.jogo === jogo.id) return false; const s = K.estiloDe(C, C.eu.clube) || { ...K.ESTILO_TEC.Equilibrado, nome: 'Equilibrado', tec: K.tecnico(C, C.eu.clube) };
  U().tela(U().cabecalho('Conversa com o técnico', 'Pular') + `<main class="pagina"><section class="proximo"><h2>©️ ${esc(s.tec)} chama o capitão</h2><p>${s.ico} Estilo <b>${esc(s.nome)}</b>. “${esc(s.fala)}”</p><p>Qual a sua ideia para ${esc(K.nomeJogo(C, jogo))}? ${s.ouve ? 'Ele costuma ouvir o grupo.' : s.rigido ? 'Ele não gosta muito de palpite.' : ''}${s.dica ? ` Ele gosta de ${esc(K.DICAS_CAP[s.dica].nome.toLowerCase())}.` : ''}</p>
  <div class="compras">${Object.entries(K.DICAS_CAP).map(([k, d]) => `<div><span aria-hidden="true">${d.ico}</span><b>${esc(d.nome)}</b><button class="btn mini ${k === s.dica ? 'ouro' : ''}" data-dc="${k}">Sugerir</button></div>`).join('')}</div><p><button class="btn" id="crNada">Hoje não, confio no plano dele</button></p></section></main>`);
  U().aoVoltar(seguir); $('#crNada').onclick = seguir;
  $$('[data-dc]').forEach(b => b.onclick = () => { const r = K.dicaCapitao(C, jogo, b.dataset.dc); U().salvar(); U().perguntar(r.ok ? '👍 Ideia aceita' : '✋ Ideia recusada', `<p>${esc(r.fala)}</p>${r.ok ? '<p class="pq fraco">O time entra em campo com a sua ideia. Se der certo, a confiança do técnico sobe.</p>' : ''}`, [['Ir para o jogo', seguir, 'ouro']]); });
  return true;
}
// ---------- técnico rival no pré-jogo da carreira de técnico ----------
function tecRival(jogo) { const C = U().C; if (!C || C.eu) return ''; return [jogo.casa, jogo.fora].filter(id => !K.humano(C, id)).map(id => { const s = K.estiloDe(C, id); return s ? `<p class="pq" style="margin:.3rem 0">🧢 ${esc(K.time(C, id).nome)}: <b>${esc(s.tec)}</b>, ${s.ico} ${esc(s.nome.toLowerCase())}. ${esc(s.txt)}</p>` : ''; }).join(''); }

// ---------- várzea ----------
const escVz = (t, n) => V.escudo({ id: 'vz_' + t[1], nome: t[0], sigla: t[1], cor: t[2], cor2: t[3] }, n);
function varzea(fim) {
  const C = U().C, Z = C.varzea; if (!Z || Z.fim) return fim(); const eu = Z.quem === 'eu' ? K.eu(C) : null, nome = eu ? eu.nome : C.humanos[0].nome, i = Z.jogo, r = Z.rivais[i], casa = i !== 1;
  const linha = (t, k) => { const x = Z.res[k]; return `<tr><td>${k + 1}º jogo</td><td>${k === 1 ? 'fora' : 'em casa'}</td><td>${escVz(t, 22)} ${esc(t[0])}</td><td class="n">${x ? `<b>${x[0]} x ${x[1]}</b> ${x[0] > x[1] ? '✅' : x[0] < x[1] ? '❌' : '➖'}${Z.notas[k] !== undefined ? ` · nota ${vg(Z.notas[k])}` : ''}` : k === i ? '<span class="tag ouro">Agora</span>' : '-'}</td></tr>`; };
  U().tela(U().cabecalho('🏟️ Várzea: Copa do Bairro', 'Menu') + `<main class="pagina"><section class="proximo"><div class="acoes">${escVz(Z.time, 72)}<div><h2>${esc(Z.time[0])}</h2><p>${eu ? Z.livre ? `${esc(nome)} ainda não tem clube. Três jogos na Copa do Bairro e olheiros de vários clubes na beira do campo de terra: quanto melhor for a sua nota, maiores os clubes que vão te chamar.` : `Antes de assinar com o ${esc(K.meuClube(C).nome)}, ${esc(nome)} joga a Copa do Bairro. Olheiros estão na beira do campo de terra.` : `O professor ${esc(nome)} começa no ${esc(Z.time[0])}, no campo de terra do bairro. Três jogos para mostrar trabalho e ganhar moral.`}</p></div></div>
  <div class="rolar"><table><tbody>${Z.rivais.map(linha).join('')}</tbody></table></div>
  <h3>${i + 1}º jogo: ${casa ? `${esc(Z.time[0])} x ${esc(r[0])}` : `${esc(r[0])} x ${esc(Z.time[0])}`}</h3><p class="pq fraco">${i === 2 ? 'É a final do bairro. A rua inteira vai estar lá.' : 'Juiz do bairro, bola de capotão e torcida na grade.'}${eu ? ' Faça gols e tire nota alta.' : ' Vença para ganhar moral.'}</p>
  <div class="acoes"><button class="btn ouro" id="vzC">🎮 Jogar no controle</button><button class="btn" id="vzM">📺 Ver os melhores momentos</button><button class="btn" id="vzS">⏩ Simular</button></div><p><button class="btn mini" id="vzP">${Z.livre ? 'Pular a várzea e ver quem quer você' : 'Pular a várzea e ir direto para o clube'}</button></p></section></main>`);
  U().aoVoltar(() => U().inicio()); const volta = () => varzea(fim), acabou = p => { const v = K.varzeaFim(C, p); U().salvar(); if (v) return veredito(v, fim); const x = Z.res[Z.res.length - 1]; U().avisar(`${x[0] > x[1] ? '✅ Vitória' : x[0] < x[1] ? '❌ Derrota' : '➖ Empate'}: ${x[0]} x ${x[1]}`); volta(); };
  const cfg = () => K.varzeaCfg(C), titulo = `Copa do Bairro · ${i + 1}º jogo`;
  $('#vzC').onclick = () => { const c = cfg(), L = c.meuLado; U().controle({ cfg: c, humanos: { CASA: L === 'CASA' ? nome : null, FORA: L === 'FORA' ? nome : null }, trava: eu ? { L, id: eu.id, entra: 0, nome: eu.nome } : null, titulo, aoSair: volta, aoFim: acabou }); };
  $('#vzM').onclick = () => U().partida({ cfg: cfg(), comandos: [], tl: 0, modo: 'melhores', euId: eu ? eu.id : null, humanos: null, titulo, aoSair: volta, aoFim: acabou });
  $('#vzS').onclick = () => acabou(M.simular(cfg(), []));
  $('#vzP').onclick = () => U().perguntar('Pular a várzea?', '<p>Você começa direto no clube, sem o bônus dos olheiros.</p>', [['Continuar na várzea', () => {}, 'ouro'], ['Pular', () => { K.varzeaVeredito(C, true); U().salvar(); if (Z.livre) return ofertas(fim); fim(); }]]);
}
function ofertas(fim) { // os clubes escolhem o jogador pelo que ele fez na várzea; ele escolhe entre eles
  const C = U().C, Z = C.varzea, v = K.ofertasVarzea(C); U().salvar(); if (!v.length) return fim();
  U().tela(U().cabecalho('📞 Os clubes ligaram', 'Continuar') + `<main class="pagina"><section class="proximo"><h2>${v.length} clube${v.length === 1 ? '' : 's'} quer${v.length === 1 ? '' : 'em'} você</h2><p>${Z.bonus >= 10 ? 'Os olheiros saíram impressionados. Até clubes grandes ligaram.' : Z.bonus >= 4 ? 'Você chamou a atenção de alguns clubes.' : 'Poucos clubes ligaram. Quem sabe no clube você mostra mais.'} Escolha onde vai começar.</p></section><div class="grade g2">${v.map((p, i) => { const t = K.time(C, p.clube); return `<section class="painel oferta-vz"><div class="acoes">${V.escudo(t, 52)}<div><h3>${esc(t.nome)}</h3><p class="pq fraco">${esc((D.LIGAS[t.div] || {}).nome || '')} · nível ${Math.round(K.nivel(t))}</p></div></div><p>📋 <b>${esc(p.papel)}</b> · ${p.anos} anos</p><p>💰 ${K.dinheiro(p.sal)} por ano · luvas ${K.dinheiro(p.luvas)}</p><p class="pq fraco">O olheiro ${esc(p.olheiro)}.</p><button class="btn ${i ? '' : 'ouro'}" data-of="${i}">Assinar com o ${esc(t.nome)}</button></section>`; }).join('')}</div></main>`);
  U().aoVoltar(() => { K.escolherVarzea(C, 0); U().salvar(); fim(); }); document.querySelectorAll('[data-of]').forEach(b => b.onclick = () => { if (!K.escolherVarzea(C, +b.dataset.of)) return U().avisar('Essa proposta não vale mais.'); U().salvar(); fim(); });
}
function veredito(v, fim) {
  const C = U().C, Z = C.varzea;
  U().tela(U().cabecalho('🏟️ Fim da várzea', 'Continuar') + `<main class="pagina"><section class="proximo centro">${escVz(Z.time, 90)}<h2>${v.campeao ? '🏆 Campeão da Copa do Bairro!' : `${v.vit} vitória${v.vit === 1 ? '' : 's'} e ${v.emp} empate${v.emp === 1 ? '' : 's'}`}</h2>${Z.quem === 'eu' ? `<p class="grandao">Média ${vg(v.media)}</p><p>${Z.gols} gol${Z.gols === 1 ? '' : 's'} em 3 jogos.</p>` : ''}<p>${esc(v.txt)}</p><p><span class="tag ouro">📈 Moral +${v.bonus}</span></p><button class="btn ouro grande" id="vzF">${Z.quem === 'eu' ? Z.livre ? 'Ver as propostas' : 'Assinar com o clube' : 'Começar a carreira'}</button></section></main>`);
  const ir = Z.livre ? () => ofertas(fim) : fim; U().aoVoltar(ir); $('#vzF').onclick = ir;
}

// ---------- pelada e desafios ----------
function pelada() {
  const s = Math.floor(Math.random() * 1e9), r = M.criarRng(s), v = X().VZ.slice(); for (let i = v.length - 1; i > 0; i--) { const k = r.int(i + 1); [v[i], v[k]] = [v[k], v[i]]; }
  const C0 = { seed: s, varzea: { quem: 'pelada', seed: s, time: v[0], rivais: v.slice(1, 4), jogo: r.int(2) * 2, res: [], notas: [] } }, cfg = K.varzeaCfg(C0), L = cfg.meuLado;
  U().controle({ cfg, humanos: { CASA: L === 'CASA' ? 'Você' : null, FORA: L === 'FORA' ? 'Você' : null }, titulo: 'Pelada na várzea', aoSair: () => U().inicio(), aoFim: p => {
    const g = p.placar[L], o = p.placar[L === 'CASA' ? 'FORA' : 'CASA'], t2 = cfg[L === 'CASA' ? 'fora' : 'casa'].time, ot = [t2.nome, t2.sigla, t2.cor, t2.cor2]; U().tela(U().cabecalho('Pelada na várzea', 'Menu') + `<main class="pagina"><section class="proximo centro"><div class="acoes" style="justify-content:center">${escVz(v[0], 64)}<p class="grandao">${g} x ${o}</p>${escVz(ot, 64)}</div><h2>${g > o ? 'Ganhou a resenha!' : g < o ? 'Perdeu. Paga o refrigerante.' : 'Empate. Ninguém paga nada.'}</h2><div class="acoes" style="justify-content:center"><button class="btn ouro" id="plN">Outra pelada</button><button class="btn" id="plM">Menu</button></div></section></main>`);
    U().aoVoltar(() => U().inicio()); $('#plN').onclick = pelada; $('#plM').onclick = () => U().inicio(); } });
}
const DESAFIOS = [
  { id: 'virada', nome: 'Virada histórica', ico: '🔄', txt: 'Perdendo de 2 a 0, faltam 30 minutos. Vire o jogo.', p: [0, 2], per: 2, min: 15, meta: 'vencer', fraco: 1 },
  { id: 'segura', nome: 'Segura o placar', ico: '🧱', txt: 'Ganhando de 1 a 0 de um time mais forte. Faltam 15 minutos.', p: [1, 0], per: 2, min: 30, meta: 'naoPerder', fraco: 1 },
  { id: 'fim', nome: 'Gol no fim', ico: '⏱️', txt: '1 a 1 aos 38 do segundo tempo. Só a vitória serve.', p: [1, 1], per: 2, min: 38, meta: 'vencer' },
  { id: 'zebra', nome: 'Zebra', ico: '🦓', txt: 'Um time pequeno contra o maior do país. Segundo tempo, 0 a 0. Não perca.', p: [0, 0], per: 2, min: 0, meta: 'naoPerder', fraco: 2 },
  { id: 'goleada', nome: 'Goleada', ico: '🎯', txt: 'Contra um time mais fraco, vença por 3 gols de diferença em um tempo.', p: [0, 0], per: 2, min: 0, meta: 'por3', forte: 1 },
  { id: 'terra', nome: 'Final no terrão', ico: '🏟️', txt: 'Final da várzea: perdendo de 2 a 1 aos 20 do segundo tempo.', p: [1, 2], per: 2, min: 20, meta: 'vencer', vz: 1 }
];
const lerDes = () => { try { return JSON.parse(localStorage.getItem('wfm_desafios')) || {}; } catch (e) { return {}; } };
function desafios() {
  const st = lerDes(), tot = Object.values(st).reduce((s, n) => s + n, 0);
  U().tela(U().cabecalho('🎯 Desafios', 'Menu') + `<main class="pagina"><section class="painel"><h2>Situações de jogo · ${tot} de ${DESAFIOS.length * 3} estrelas</h2><p class="pq fraco">⭐ cumpra o objetivo · ⭐ marque 2 gols ou mais · ⭐ sem sofrer gol. Vale a dificuldade escolhida nas Opções (tente a Lenda!).</p><div class="compras">${DESAFIOS.map(d => `<div><span aria-hidden="true">${d.ico}</span><b>${esc(d.nome)}</b><small>${esc(d.txt)}</small>${est3(st[d.id] || 0)}<button class="btn mini ouro" data-ds="${d.id}">Jogar</button></div>`).join('')}</div></section></main>`);
  U().aoVoltar(() => U().inicio()); $$('[data-ds]').forEach(b => b.onclick = () => jogarDesafio(DESAFIOS.find(d => d.id === b.dataset.ds)));
}
function jogarDesafio(d) {
  let cfg; if (d.vz) { const v = X().VZ; cfg = K.varzeaCfg({ seed: 7, varzea: { quem: 'pelada', seed: 77, time: v[0], rivais: v.slice(1, 4), jogo: 2, res: [], notas: [] } }); }
  else { const ts = D.criarTimes(), a = ts.filter(t => t.div === 0 && t.jogadores.length).sort((x, y) => K.nivel(y) - K.nivel(x)), sd = ts.filter(t => t.div === 3 && t.jogadores.length).sort((x, y) => K.nivel(y) - K.nivel(x));
    const meu = d.fraco === 2 ? sd[0] : d.fraco ? a[Math.floor(a.length * .6)] : d.forte ? a[0] : a[3], ele = d.fraco ? a[0] : d.forte ? a[a.length - 1] : a[2], f = t => t.formacao && M.FORMACOES[t.formacao] ? t.formacao : '4-3-3';
    const lado = (t, ia) => JSON.parse(JSON.stringify({ time: t, formacao: f(t), titulares: M.escalar(t, f(t)), ia }));
    cfg = { seed: M.hash(d.id, Date.now() % 1000), casa: lado(meu, false), fora: lado(ele, true), clima: 'noite', arbitro: D.ARBITROS[M.hash(d.id) % D.ARBITROS.length], publico: .9, semSurpresas: true, var: true, comp: 'amistoso', visita: .6, quente: .5, temp: 22, tv: { f: 4, cameras: 11, canais: ['TV Grande Área'] }, regras: { desempate: false, maxSubs: 5 }, meuLado: 'CASA' }; }
  const L = cfg.meuLado, O = L === 'CASA' ? 'FORA' : 'CASA', ini = { [L]: d.p[0], [O]: d.p[1] };
  U().controle({ cfg, humanos: { CASA: L === 'CASA' ? 'Você' : null, FORA: L === 'FORA' ? 'Você' : null }, desafio: { placar: ini, periodo: d.per, min: d.min }, titulo: d.ico + ' ' + d.nome, aoSair: desafios, aoFim: p => {
    const g = p.placar[L], o = p.placar[O], ok = d.meta === 'vencer' ? g > o : d.meta === 'naoPerder' ? g >= o : g - o >= 3, n = ok ? 1 + (g - ini[L] >= 2 ? 1 : 0) + (o === ini[O] ? 1 : 0) : 0, st = lerDes();
    if (n > (st[d.id] || 0)) { st[d.id] = n; try { localStorage.setItem('wfm_desafios', JSON.stringify(st)); } catch (e) { /* sem espaço */ } }
    U().tela(U().cabecalho(d.nome, 'Desafios') + `<main class="pagina"><section class="proximo centro"><p class="grandao">${g} x ${o}</p><h2>${ok ? '✅ Desafio cumprido!' : '❌ Não deu desta vez'}</h2><p style="font-size:2rem">${est3(n)}</p><div class="acoes" style="justify-content:center"><button class="btn ouro" id="dsN">Tentar de novo</button><button class="btn" id="dsL">Outros desafios</button></div></section></main>`);
    U().aoVoltar(desafios); $('#dsN').onclick = () => jogarDesafio(d); $('#dsL').onclick = desafios; } });
}

WF.CraqueTela = { loja, midia, entrevista, depois, antesDoJogo, tecRival, varzea, ofertas, pelada, desafios, DESAFIOS };
})(window);
