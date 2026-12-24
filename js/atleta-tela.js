/* TELAS NOVAS DO ATLETA: metas do técnico por partida (antes e depois do jogo), árvore de estilo com cartões e cadeado,
   rede social com posts e comentários, aposentadoria com jogo de despedida e cerimônia.
   Regras em metas-partida.js, arvore-estilo.js, rede-social.js e aposentadoria.js; aqui só tem tela.
   Entra no hub da carreira de jogador pelas abas de WFM.ExtrasTela. */
(function (W) {
'use strict';
const WF = W.WFM, { Motor: M, Carreira: K, Retrato: R, Visual: V } = WF, U = () => WF.UI, T = () => WF.TelaJogador, XT = WF.ExtrasTela;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), vg = n => String(n).replace('.', ',');
const $ = (s, p) => (p || document.getElementById('app')).querySelector(s), $$ = (s, p) => [...(p || document.getElementById('app')).querySelectorAll(s)];
const de = (aba, msg) => { U().salvar(); const y = window.scrollY; T().hub(aba); window.scrollTo(0, y); if (msg) U().avisar(msg); };
const ir = el => $$('[data-ir]', el).forEach(b => b.onclick = () => T().hub(b.dataset.ir));
const barra = (n, v, t, cls) => `<p class="medidor"><span>${n}</span><b>${t}</b></p><div class="conf-barra"><i class="${cls || ''}" style="width:${M.clamp(v, 0, 100)}%"></i></div>`;
const segFmt = n => n >= 1e6 ? vg((n / 1e6).toFixed(1)) + ' mi' : n >= 1e3 ? Math.round(n / 1e3) + ' mil' : String(n);
const REDE = () => !!(WF.Rede && WF.Rede.ativa);
const premioTxt = p => [p.xp ? `+${Math.round(p.xp)} experiência` : '', p.conf ? `técnico ${p.conf > 0 ? '▲' : '▼'} ${vg(Math.abs(p.conf))}` : '', p.moral ? `ânimo ${p.moral > 0 ? '▲' : '▼'} ${Math.abs(p.moral)}` : ''].filter(Boolean).join(' · ');

// ---------- metas do técnico ----------
function metasAntes(C, jogo) {
  const mp = K.metasPartidaEu(C, jogo); if (!mp) return ''; const P = WF.MetasPartida.PREMIO;
  return `<section class="painel mp-antes"><h2>📋 O técnico pede para este jogo</h2><ul class="mp-lista">${mp.metas.map((m, i) => `<li><span aria-hidden="true">${m.ico}</span><b>${i + 1}. ${esc(m.txt)}</b></li>`).join('')}</ul><p class="pq fraco">Cada meta cumprida vale +${P.xp} de experiência, ânimo e confiança do técnico. Cumprindo as três, tem bônus. Se não cumprir nenhuma, o técnico fica de cara feia.</p></section>`;
}
function metasDepois(C) {
  const u = C && C.eu && C.eu.ult, x = u && u.mp; if (!x) return ''; if (!x.j) return '<div class="mp-fim"><h3>📋 Metas do técnico</h3><p class="pq fraco">Você não entrou em campo: as metas não valeram.</p></div>';
  return `<div class="mp-fim"><h3>📋 Metas do técnico: ${x.n} de ${x.t}${x.n === x.t ? ' 🏅' : ''}</h3><ul class="mp-lista">${x.ok.map(m => `<li class="${m[3] ? 'ok' : 'nao'}"><span aria-hidden="true">${m[3] ? '✅' : '❌'}</span><b>${esc(m[1])}</b><small>você: ${m[4] === 'passes' ? (x.pt >= 5 ? m[2] + '%' : `${x.pt} passe${x.pt === 1 ? '' : 's'}`) : m[4] === 'limpo' ? (m[2] ? 'sem cartão' : 'levou cartão') : vg(m[2])}</small></li>`).join('')}</ul>${premioTxt(x.p) ? `<p class="mp-premio">${esc(premioTxt(x.p))}</p>` : ''}</div>`;
}

// ---------- árvore de estilo ----------
const EST = { tem: ['✅', 'Aprendida'], pode: ['✨', 'Aprender'], caro: ['💎', 'Faltam pontos'], antes: ['🔒', 'Abra a anterior'], pos: ['🔒', 'Só goleiro'] };
function arvore(el) {
  const C = U().C, A = K.arvoreEu(C);
  el.innerHTML = `<section class="proximo arv-topo"><div><span class="fut-comp">Árvore de estilo</span><h2>Nível ${A.nivel}</h2>${barra('Experiência para o próximo nível', A.pct, `faltam ${A.falta}`, 'ouro')}</div><div class="arv-pts"><b>${A.pontos}</b><span>ponto${A.pontos === 1 ? '' : 's'} de estilo</span></div></section>
  <section class="painel"><h2>Como funciona</h2><ol class="passos"><li>Jogue, treine e cumpra metas: a experiência sobe e, a cada nível, você ganha <b>1 ponto de estilo</b>.</li><li>Escolha um ramo e toque na primeira habilidade. Ela abre a próxima (🔒 = ainda fechada).</li><li>Cada habilidade dá bônus para sempre nas suas qualidades.</li></ol></section>
  <div class="arv-ramos">${A.ramos.map(r => `<section class="painel arv-ramo ${r.so && r.hab[0].est === 'pos' ? 'fechado' : ''}"><h2><span aria-hidden="true">${r.ico}</span> ${esc(r.nome)} <small>${r.feitas}/3</small></h2><p class="pq fraco">${esc(r.txt)}</p><div class="arv-cartas">${r.hab.map(h => { const s = EST[h.est] || EST.antes; return `<button type="button" class="arv-carta ${h.est}" data-hab="${h.id}" ${h.est === 'pode' ? '' : 'aria-disabled="true"'}><span class="arv-ico" aria-hidden="true">${h.est === 'antes' || h.est === 'pos' ? '🔒' : h.ico}</span><b>${esc(h.nome)}</b><small>${esc(K.bonusTxt(h))}</small><em>${s[0]} ${h.est === 'tem' ? s[1] : h.est === 'pode' ? `${s[1]} · ${h.c} pt` : h.est === 'caro' ? `custa ${h.c} pt` : s[1]}</em></button>`; }).join('<i class="arv-seta" aria-hidden="true">›</i>')}</div></section>`).join('')}</div>`;
  $$('[data-hab]', el).forEach(b => b.onclick = () => { const h = K.HAB_ESTILO[b.dataset.hab], er = K.aprenderEu(C, b.dataset.hab); if (er) return U().avisar(er); de('arvore', `${h.ico} ${h.nome}: ${K.bonusTxt(h)}`); });
}

// ---------- rede social ----------
function rede(el) {
  const C = U().C, j = K.eu(C), t = K.meuClube(C), S = K.redeSocialEu(C), seg = K.seguidoresEu ? K.seguidoresEu(C) : 0, novos = K.postsNovosRede(C); K.vistoRede(C); if (novos) U().salvar();
  const ef = x => K.efeitosRedeTxt(x).map(f => `<span class="vj-ef ${f.d > 0 ? 'pos' : 'neg'}">${esc(f.txt)}</span>`).join('') || '<span class="vj-ef">sem efeito</span>';
  const post = p => { const P = p.pede && K.PEDIDOS_REDE[p.pede], aberto = P && p.resp === undefined; return `<article class="rs-post ${aberto ? 'pede' : ''}"><header>${p.tipo === 'fofoca' ? '<span class="rs-av">📰</span>' : R.svg(j, t.cor, t.cor2)}<div><b>${p.tipo === 'fofoca' ? 'Imprensa' : esc(j.nome)}</b><small>${esc(p.q || '')}${p.pl ? ` · ${esc(K.time(C, p.casa) ? K.time(C, p.casa).sigla || K.time(C, p.casa).nome : '')} ${p.pl[0]} x ${p.pl[1]} ${esc(K.time(C, p.fora) ? K.time(C, p.fora).sigla || K.time(C, p.fora).nome : '')}` : ''}</small></div></header><p class="rs-txt"><span aria-hidden="true">${p.ico}</span> ${esc(p.txt)}</p><p class="rs-curt">❤️ ${segFmt(p.curt || 0)} curtidas · 💬 ${p.coms.length}</p><ul class="rs-coms">${p.coms.map(c => `<li class="${c.eu ? 'eu' : c.h > 0 ? 'bom' : c.h < 0 ? 'ruim' : ''}"><b>${c.eu ? esc(j.nome) : esc(c.quem)}</b> ${esc(c.txt)}</li>`).join('')}</ul>${aberto ? `<div class="rs-pede"><p><span aria-hidden="true">${P.ico}</span> <b>${esc(P.txt)}</b> O que você responde?</p><div class="vj-ops">${P.ops.map((o, i) => `<button type="button" class="vj-op" data-rs="${p.id}" data-i="${i}"><b>${esc(o[0])}</b>${o[1] ? `<span>${esc(o[1])}</span>` : ''}<small>${ef(o[2])}</small></button>`).join('')}</div></div>` : ''}</article>`; };
  el.innerHTML = `<section class="proximo rs-topo">${R.svg(j, t.cor, t.cor2)}<div><span class="fut-comp">Rede social</span><h2>@${esc(j.nome.toLowerCase().replace(/[^a-z0-9à-ú]+/g, ''))}</h2><p><b>${segFmt(seg)}</b> seguidores</p></div></section>
  <section class="painel"><p class="pq">Depois de cada jogo sai um post seu. A torcida, o rival e a imprensa comentam conforme a sua nota, os gols, a derrota, o clássico e as polêmicas. Alguns comentários pedem resposta: ela mexe no ânimo, na fama, na torcida, na imagem e nos seguidores.</p></section>
  <div class="rs-feed">${S.posts.length ? S.posts.map(post).join('') : '<section class="painel"><p class="fraco">Ainda nada por aqui. Jogue a primeira partida!</p></section>'}</div>`;
  $$('[data-rs]', el).forEach(b => b.onclick = () => { const o = K.responderRede(C, b.dataset.rs, +b.dataset.i); if (!o) return; de('redesocial', o[1] ? '📱 Resposta publicada.' : '📱 Você preferiu não responder.'); });
}

// ---------- aposentadoria ----------
function aposentadoria(el) {
  const C = U().C, A = K.aposentadoriaEu(C), j = K.eu(C); if (!A) return; const cor = ['', 'm', 'b'][A.nivel];
  el.innerHTML = `<section class="proximo"><span class="fut-comp">Aposentadoria</span><h2>${['💪 No auge', '⚠️ O físico começou a cair', '🕰️ Hora de pensar na despedida'][A.nivel]}</h2><p>${esc(A.txt)}</p><div class="numeros"><div class="numero"><b>${A.idade}</b><span>anos</span></div><div class="numero"><b>${A.fis}</b><span>físico agora</span></div><div class="numero"><b>${A.pico}</b><span>melhor físico</span></div></div>${barra('Físico (velocidade, fôlego e força)', A.fis, `${A.fis} de 100${A.queda ? ` · caiu ${A.queda}` : ''}`, cor)}</section>
  <div class="grade g2 duas"><section class="painel"><h2>O que dá para fazer</h2>${A.ultima ? `<p class="alerta">👋 Você anunciou: esta é a sua última temporada. Cada estádio aplaude você. No fim do ano vem a cerimônia.</p>${C.fim ? '<button class="btn ouro" id="apFaz">🎉 Fazer a despedida agora</button>' : '<button class="btn" id="apVolta">Mudei de ideia: quero continuar</button>'}` : A.pode ? `<ol class="passos"><li><b>Anunciar a última temporada:</b> a torcida faz festa e, no fim do ano, vem o jogo de despedida.</li><li>Ou, no fim de qualquer temporada, toque em <b>Pendurar as chuteiras</b>.</li></ol>${C.fim ? '<button class="btn ouro" id="apFaz">🎉 Fazer a despedida agora</button>' : '<button class="btn ouro" id="apAnuncia">📣 Anunciar a última temporada</button>'}` : `<p class="fraco">${C.eus && C.eus.length > 1 ? 'Com amigos na mesma carreira, ninguém se aposenta (para não sumir do mundo dos outros).' : 'A aposentadoria abre a partir dos 30 anos.'}</p>`}</section>
  <section class="painel"><h2>Depois da carreira</h2><ul class="vj-mini">${Object.values(K.PAPEIS_APOS).map(p => `<li><span aria-hidden="true">${p.ico}</span> <b>${esc(p.nome)}</b>: ${esc(p.txt)}</li>`).join('')}</ul><p class="pq fraco">Você escolhe na cerimônia de despedida.</p></section></div>`;
  const b = (q, f) => { const x = $(q, el); if (x) x.onclick = f; };
  b('#apAnuncia', () => U().perguntar('Anunciar a última temporada?', '<p>A torcida vai saber que é a sua despedida. No fim do ano vem o jogo de despedida e a cerimônia. Dá para voltar atrás até lá.</p>', [['Ainda não', () => {}], ['Anunciar', () => { const er = K.anunciarAposentadoriaEu(C); de('aposentadoria', er || '👋 Começou a turnê de despedida!'); }, 'ouro']]));
  b('#apVolta', () => { K.desistirAposentadoriaEu(C); de('aposentadoria', 'Você vai continuar jogando.'); }); b('#apFaz', () => cerimonia(C));
}
// jogo de despedida, cerimônia e a vida nova
function cerimonia(C) {
  if (REDE()) return U().avisar('Com amigos na sala, a despedida fica para quando jogar sozinho.'); const j = K.eu(C), t = K.meuClube(C), A = K.aposentadoriaEu(C), u = U();
  if (!K.podePendurar(C)) return u.avisar('A aposentadoria abre a partir dos 30 anos.');
  u.tela(u.cabecalho('Despedida', 'Voltar') + `<main class="pagina"><section class="proximo centro"><h2>🎉 A despedida de ${esc(j.nome)}</h2><div class="marco">${R.carta(j, t)}</div><ol class="passos" style="text-align:left;max-width:34rem;margin:1rem auto"><li><b>Jogo de despedida:</b> o ${esc(t.nome)} contra os “Amigos de ${esc(j.nome)}”, com estádio lotado.</li><li><b>Cerimônia:</b> homenagem, números da carreira e a última volta olímpica.</li><li><b>Vida nova:</b> técnico, comentarista de TV ou embaixador do clube.</li></ol>${A.jogo ? `<p>✅ Jogo de despedida: <b>${A.jogo.pl[0]} x ${A.jogo.pl[1]}</b>${A.jogo.gols ? ` · ${A.jogo.gols} gol${A.jogo.gols > 1 ? 's' : ''} seu${A.jogo.gols > 1 ? 's' : ''}` : ''}</p><button class="btn ouro grande" id="cfCer">Ir para a cerimônia</button>` : `<div class="acoes" style="justify-content:center">${WF.Arcade ? '<button class="btn ouro" id="cfJoga">🎮 Jogar a despedida</button>' : ''}<button class="btn" id="cfVer">📺 Assistir</button><button class="btn" id="cfSim">⏩ Só o resultado</button></div><p><button class="btn mini" id="cfPula">Pular o jogo e ir para a cerimônia</button></p>`}</section></main>`);
  u.aoVoltar(() => T().hub('inicio')); const volta = () => cerimonia(C), fim = p => { K.fimDespedida(C, p); u.salvar(); volta(); }, cfg = () => K.despedidaCfg(C, Date.now() % 1000), titulo = `Despedida de ${j.nome}`, b = (q, f) => { const x = $(q); if (x) x.onclick = f; };
  b('#cfJoga', () => u.controle({ cfg: cfg(), humanos: { CASA: j.nome, FORA: null }, trava: { L: 'CASA', id: j.id, entra: 0, nome: j.nome }, titulo, aoSair: volta, aoFim: fim }));
  b('#cfVer', () => u.partida({ cfg: cfg(), comandos: [], tl: 0, modo: 'melhores', euId: j.id, humanos: null, titulo, aoSair: volta, aoFim: fim })); b('#cfSim', () => fim(M.simular(cfg(), []))); b('#cfPula', festa); b('#cfCer', festa);
  function festa() { const r = K.resumoCarreira(C), seg = () => escolha(); if (!WF.TV) return seg(); WF.TV.plantao({ time: t, chapeu: 'ÚLTIMO CAPÍTULO', tom: 'bom', titulo: `${j.nome} pendura as chuteiras`, sub: r.nivel, figura: R.svg(j, t.cor, t.cor2), figura2: V.escudo(t, 100), tarja: `O adeus de ${j.nome}`, letreiro: u.letreiro(`${j.nome} se despede do futebol`), espera: true, botao: 'Dar a última volta olímpica', frases: [`Aos ${j.idade} anos, ${j.nome} se despede do futebol.`, `Foram ${r.jogos} jogos, ${r.gols} gols e ${r.titulos.length} títulos.`, 'O estádio inteiro está de pé, cantando o seu nome.'], aoFim: seg }); }
  function escolha() {
    const r = K.resumoCarreira(C), nu = (v, n) => `<div class="numero"><b>${v}</b><span>${n}</span></div>`;
    u.tela(`<main class="pagina"><section class="proximo centro"><h2>👏 Obrigado, ${esc(j.nome)}</h2><p class="grandao">${esc(r.nivel)}</p><div class="numeros">${nu(r.anos, 'temporadas')}${nu(r.jogos, 'jogos')}${nu(r.gols, 'gols')}${nu(r.assist, 'assistências')}${nu(r.titulos.length, 'títulos')}${nu(r.premios.length, 'prêmios')}</div><p>${r.clubes.map(esc).join(' → ')}</p></section>
    <section class="painel"><h2>E agora? Escolha a sua vida nova</h2><div class="ap-papeis">${Object.entries(K.PAPEIS_APOS).map(([k, p]) => `<button type="button" class="ap-papel" data-pp="${k}"><span aria-hidden="true">${p.ico}</span><b>${esc(p.nome)}</b><small>${esc(p.txt)}</small></button>`).join('')}</div><p class="pq fraco">Não dá para voltar atrás. A sua história fica guardada.</p></section></main>`);
    $$('[data-pp]').forEach(b2 => b2.onclick = () => { const k = b2.dataset.pp, P = K.PAPEIS_APOS[k]; u.perguntar(`${P.ico} ${P.nome}?`, `<p>${esc(P.txt)}</p>`, [['Pensar mais', () => {}], ['Confirmar', () => {
      const x = K.pendurarEu(C, k); if (!x) return u.avisar('Não deu para encerrar agora.'); if (k === 'tecnico') { if (WF.Cofre) WF.Cofre.apagar('wfm_jogador'); u.C = C; u.salvar(); return u.hub(); } u.salvar(); T().hub('inicio');
    }, 'ouro']]); });
  }
}
function aposentado(el, C) { // a carreira acabou: o Início vira a página da vida nova
  const A = K.aposentadoriaEu(C), x = C.eu.atl.apo.fim || {}, P = K.PAPEIS_APOS[A.papel], j = K.eu(C), t = K.meuClube(C), nu = (v, n) => `<div class="numero"><b>${v}</b><span>${n}</span></div>`;
  el.innerHTML = `<section class="proximo centro"><span class="fut-comp">Carreira encerrada em ${esc(x.ano || '')}</span><h2>${P.ico} ${esc(j.nome)}, ${esc(P.nome.charAt(0).toLowerCase() + P.nome.slice(1))}</h2><p>${A.papel === 'comentarista' ? 'Toda rodada, a sua opinião passa na TV. Os torcedores adoram ouvir quem já esteve lá dentro.' : `Você representa o ${esc(t.nome)} pelo mundo e ajuda os meninos da base.`}</p><p class="grandao">${esc(x.nivel || '')}</p><div class="numeros">${nu(x.jogos || 0, 'jogos')}${nu(x.gols || 0, 'gols')}${nu(x.assist || 0, 'assistências')}${nu(x.titulos || 0, 'títulos')}${nu(x.premios || 0, 'prêmios')}</div>${x.despedida ? `<p>🎉 Jogo de despedida: ${x.despedida.pl[0]} x ${x.despedida.pl[1]}</p>` : ''}<div class="acoes" style="justify-content:center"><button class="btn ouro" data-ir="historia">📖 Ver a história</button><button class="btn" id="apMenu">Voltar ao menu</button></div></section>`;
  ir(el); $('#apMenu', el).onclick = () => { U().salvar(); U().inicio(); };
}

// ---------- o que aparece no Início ----------
function depois(aba, el) {
  const C = U().C; if (!C || !C.eu || !el || aba !== 'inicio') return;
  if (K.aposentadoEu(C)) return aposentado(el, C);
  if (C.fim) { const f = $('#fimc', el); if (f && !REDE()) f.onclick = () => K.devePendurar(C) ? cerimonia(C) : U().perguntar('Pendurar as chuteiras?', '<p>Vem o jogo de despedida e a cerimônia. Depois você escolhe: técnico, comentarista de TV ou embaixador do clube. Não dá para voltar atrás.</p>', [['Jogar mais um ano', () => {}], ['Encerrar a carreira', () => cerimonia(C), 'ouro']]); return; }
  const jogo = K.jogosDaData(C).find(x => !x.res && K.euNoJogo(C, x)), cards = [];
  const A = K.aposentadoriaEu(C); if (A && A.aviso && !A.aviso.visto) cards.push(`<section class="painel recado ap-aviso"><h2>${A.aviso.n >= 2 ? '🕰️' : '⚠️'} O seu corpo mudou</h2><p>${esc(A.aviso.txt)} Físico: <b>${A.fis}</b> (o seu melhor foi ${A.pico}).</p><div class="acoes"><button class="btn ouro" data-ir="aposentadoria">Ver as opções</button><button class="btn" id="apOk">Entendi</button></div></section>`);
  const pede = K.pendenteRede(C); if (pede) cards.push(`<section class="painel recado rs-aviso"><h2>📱 Comentário esperando você</h2><p>${esc(K.PEDIDOS_REDE[pede.pede].txt)}</p><button class="btn ouro" data-ir="redesocial">Responder</button></section>`);
  const pts = K.pontosEstiloEu(C); if (pts) cards.push(`<section class="painel recado arv-aviso"><h2>✨ ${pts} ponto${pts > 1 ? 's' : ''} de estilo</h2><p class="pq">Você subiu de nível. Escolha uma habilidade nova na árvore de estilo.</p><button class="btn ouro" data-ir="arvore">Abrir a árvore</button></section>`);
  const h = (jogo ? metasAntes(C, jogo) : '') + cards.join(''); if (!h) return; const heroi = $('.fut-heroi', el);
  const h3 = el.querySelector('.hub3d'); if (h3) h3.insertAdjacentHTML('afterend', `<div class="atl-ini">${h}</div>`); else if (heroi) heroi.insertAdjacentHTML('afterend', `<div class="atl-ini">${h}</div>`); else el.insertAdjacentHTML('afterbegin', `<div class="atl-ini">${h}</div>`);
  const box = $('.atl-ini', el); ir(box); const ok = $('#apOk', box); if (ok) ok.onclick = () => { C.eu.atl.apo.aviso.visto = 1; de('inicio'); };
}

// ---------- encaixe no hub ----------
if (XT && T()) {
  const AB = T().ABAS, G = T().GRUPOS, poe = (g, k, depoisDe) => { const x = G.find(y => y[2].includes(depoisDe)) || G[g]; if (x && !x[2].includes(k)) x[2].splice(x[2].indexOf(depoisDe) + 1, 0, k); };
  if (AB && G) { Object.assign(AB, { arvore: 'Árvore de estilo', redesocial: 'Rede social', aposentadoria: 'Aposentadoria' }); poe(1, 'arvore', 'atleta'); poe(3, 'redesocial', 'minhavida'); poe(7, 'aposentadoria', 'historia'); }
  Object.assign(XT.abas, { arvore, redesocial: rede, aposentadoria });
  const d0 = XT.depois; XT.depois = (aba, el) => { if (d0) d0(aba, el); try { depois(aba, el); } catch (e) { /* tela extra nunca derruba o painel */ } };
}
WF.AtletaTela = { metasDepois, metasAntes, arvore, rede, aposentadoria, cerimonia };
})(window);
