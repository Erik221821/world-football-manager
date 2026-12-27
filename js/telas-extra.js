/* TELAS DO CLUBE E DA TV: metas da diretoria, prioridades do auxiliar, vagas e dança dos técnicos, prêmios da temporada e as notícias que passam na TV.
   Usa as ferramentas que a interface principal deixa em WFM.UI. */
(function (W) {
'use strict';
const WF = W.WFM, { Motor: M, Dados: D, Carreira: K, Visual: V, Retrato: R } = WF, U = () => WF.UI, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ultimo = n => String(n).split(' ').pop(), corDe = t => t && /^#/.test(t.cor) ? t : { cor: '#56616e', cor2: '#ffffff' };
const rosto = (C, o, t) => R.svg(K.jogador(C, o.id) && K.jogador(C, o.id).nome === o.nome ? K.jogador(C, o.id) : { nome: o.nome, idade: o.idade || 27, pele: M.hash(o.nome, 'pele') % 5, cabelo: M.hash(o.nome, 'cab') % 4 }, corDe(t).cor, corDe(t).cor2), rostoTec = n => R.svg({ nome: n, idade: 48, pele: M.hash(n, 'pele') % 4, cabelo: M.hash(n, 'cab') % 4 }, '#1d2a38', '#f4f6f8');
const bone = '<span class="bone-tec" aria-hidden="true">🧢</span>'; // quem joga não ganha rosto inventado
const artigo = t => `o ${t.nome}`;

// ---------- diretoria ----------
const linhaMeta = m => `<li class="meta ${m.ok ? 'ok' : ''} ${m.p ? 'p' : ''}"><span aria-hidden="true">${m.ico}</span><div><b>${esc(m.txt)}</b><small>${esc(m.diz || '')}</small><div class="conf-barra"><i class="${m.ok ? '' : 'ouro'}" style="width:${M.clamp(Math.round(m.ok ? 100 : m.pct || 0), 0, 100)}%"></i></div></div><em>${m.ok ? '✔' : ''}</em></li>`;
const listaMetas = v => { const a = v.filter(m => m.p), b = v.filter(m => !m.p); return `<h3>🎯 Meta principal</h3><ul class="metas">${a.map(linhaMeta).join('')}</ul>${b.length ? `<h3>➕ Metas secundárias</h3><ul class="metas">${b.map(linhaMeta).join('')}</ul>` : ''}`; };
const balanco = h => (h.balanco || []).length ? `<h3>📋 Prestação de contas</h3><ul class="metas">${h.balanco.map(m => `<li class="meta ${m.ok ? 'ok' : 'nao'}"><span aria-hidden="true">${m.ico}</span><div><b>${esc(m.txt)}</b><small>${esc(m.diz || '')}</small></div><em>${m.ok ? '✔' : '✘'}</em></li>`).join('')}</ul>${h.bonus ? `<p class="pos">💰 A diretoria promete mais ${K.dinheiro(h.bonus)} para a próxima temporada.</p>` : ''}` : '';
function telaDiretoria(el) { // aba Diretoria do clube
  const { C } = U(), h = U().H(), t = U().meu(), pr = K.presidente(C, t), v = K.metasDe(C, h), P = [['reforco', '✍️ Contratar reforços'], ['obra', '🏗️ Melhorar a estrutura'], ['contas', '🧾 Pagar as contas']];
  el.innerHTML = `<div class="grade g2"><section class="painel"><div class="pres">${rostoTec(pr)}<div><h2>${esc(pr)}</h2><small>Presidente do ${esc(t.nome)}</small><p>“${esc(K.falaPresidente(C, h))}”</p></div></div>${U().confBarra(h)}<h3>💰 Pedir dinheiro</h3><p class="pq fraco">A diretoria olha os seus resultados antes de responder. Dá para pedir uma vez em cada metade do ano.</p><div class="acoes">${P.map(([k, n]) => `<button class="btn mini" data-pede="${k}" ${C.fim ? 'disabled' : ''}>${n}</button>`).join('')}</div>${h.aporte ? `<p class="pq">Último dinheiro extra: <b>${K.dinheiro(h.aporte.v)}</b>. Motivo: ${esc(h.aporte.motivo)}.</p>` : ''}</section><section class="painel"><h2>O que a diretoria espera</h2>${C.fim && h.balanco ? balanco(h) : listaMetas(v)}</section></div>`;
  el.querySelectorAll('[data-pede]').forEach(b => b.onclick = () => { const r = K.pedirDinheiro(C, h, b.dataset.pede); U().salvar(); U().perguntar(r.ok ? `A diretoria liberou ${K.dinheiro(r.v)}` : 'A diretoria disse não', `<div class="pres">${rostoTec(pr)}<p>“${esc(r.msg)}”</p></div>`, [['Entendi', () => U().hub('clube'), 'ouro']]); });
}
const cartaoMetas = (C, h) => { const v = K.metasDe(C, h); return `<ul class="metas curta">${v.slice(0, 4).map(linhaMeta).join('')}</ul>`; };

// ---------- auxiliar ----------
function prioridades(C, h, cheio) { // o que o clube precisa agora
  const P = K.prioridades(C, h); if (!P || !P.lista.length) return ''; const cor = n => /urg/i.test(n) ? 'ruim' : /import/i.test(n) ? 'meio' : 'bom', v = P.lista.slice(0, cheio ? 5 : 3);
  return `<section class="painel prior"><h2>🧠 O que o auxiliar contrataria</h2><p>${esc(P.conselho)}</p><div class="prior-l">${v.map((x, i) => { const n = x.nivel; return `<button type="button" data-prior="${x.p}" class="${i ? '' : 'um'}"><span class="prior-n">${i + 1}</span><b>${esc(x.nome[0].toUpperCase() + x.nome.slice(1))}</b><i class="tag ${cor(String(n))}">${esc(n)}</i><small>${x.por.length ? x.por.map(p => esc(p[0].toUpperCase() + p.slice(1))).join('. ') + '.' : 'Você está bem servido aqui.'}</small></button>`; }).join('')}</div><p class="pq fraco">Toque em uma posição para procurar.${P.teto ? ` Dá para gastar até ${K.dinheiro(P.teto)} em um jogador.` : ''}</p></section>`;
}
const CARA = { sim: ['👍', 'Eu contrataria', 'bom'], talvez: ['🤔', 'Tenho dúvidas', 'meio'], nao: ['👎', 'Eu não contrataria', 'ruim'], vende: ['🤝', 'Eu venderia', 'bom'], pede: ['💬', 'Eu pediria mais', 'meio'], segura: ['✋', 'Eu seguraria', 'ruim'] };
const opiniao = o => { const c = CARA[o.v] || CARA.talvez; return `<p class="opiniao ${c[2]}"><span aria-hidden="true">${c[0]}</span><span><b>Auxiliar: ${c[1]}.</b> ${esc(o.txt)}</span></p>`; };

// ---------- técnicos ----------
let tecLiga = null;
function telaTecnicos(el) {
  const { C } = U(), h = C.eu ? null : U().H(), d = tecLiga === null ? U().meu().div : tecLiga, ts = C.times.filter(t => t.div === d).sort((a, b) => K.nivel(b) - K.nivel(a)), dz = (C.danca || []).slice(0, 14), vg = h && K.vagasTec ? K.vagasTec(C, h).slice(0, 8) : [];
  const est = n => `<span class="est5">${'★'.repeat(Math.max(1, Math.min(5, Math.round(n))))}</span>`;
  el.innerHTML = `<div class="grade g2"><section class="painel"><h2>🧢 Técnicos da liga</h2>${U().seletorLiga(d)}<div class="tecs">${ts.map(t => { const f = K.fichaTec(C, t.id) || {}, eu = !!K.humano(C, t.id), n = K.tecnico(C, t.id); return `<div class="${eu ? 'eu' : ''}">${eu ? bone : rostoTec(n)}<div><b>${esc(n)}</b><small>${esc(t.nome)}${f.estilo ? ' · ' + esc(f.estilo) : ''}</small>${f.int ? '<small class="tag">Interino</small>' : f.q ? est(f.q) : ''}</div>${V.escudo(t, 28)}</div>`; }).join('')}</div></section>
  <div>${vg.length ? `<section class="painel" style="margin-bottom:1rem"><h2>📋 Clubes sem técnico</h2><p class="pq fraco">Você pode trocar de clube durante a temporada uma vez por ano.</p>${vg.map(x => `<div class="porta-clube ${x.ok ? '' : 'fechada'}">${V.escudo(x.t, 26)}<b>${esc(x.t.nome)}</b><small>${esc(K.nomeDiv(x.t.div))}${x.pos ? `, ${x.pos}º` : ''}</small>${x.ok ? `<button class="btn mini ouro" data-vg="${x.t.id}">Assumir</button>` : `<span class="tag">🔒 moral ${x.exige}</span>`}</div>`).join('')}</section>` : ''}
  <section class="painel"><h2>🔄 Dança dos técnicos</h2>${dz.length ? `<div class="danca">${dz.map(x => { const t = K.time(C, x.clube); return t ? `<div>${V.escudo(t, 30)}<p><b>${esc(t.nome)}</b><br>${x.sai ? `<span class="neg">Sai ${esc(x.sai)}</span> · ` : ''}<span class="pos">Entra ${esc(x.entra)}</span><small>${WF.ANOS.primeiro + x.t - 1}</small></p></div>` : ''; }).join('')}</div>` : '<p class="fraco">Ninguém caiu ainda. Espere os primeiros tropeços.</p>'}</section></div></div>`;
  U().ligarLiga(el, v => { tecLiga = v; telaTecnicos(el); });
  el.querySelectorAll('[data-vg]').forEach(b => b.onclick = () => { const t = K.time(C, b.dataset.vg); U().perguntar(`Assumir o ${t.nome}?`, `<p>Você deixa o ${esc(U().meu().nome)} agora, no meio do trabalho. A torcida de lá não vai gostar.</p>`, [['Ficar', () => {}], ['Assumir agora', () => { const e = K.pedirEmprego(C, h, t.id); U().salvar(); U().hub(); if (e) U().avisar(e); }, 'ouro']]); });
}

// ---------- prêmios ----------
let preAno = 0;
const clubeNome = (C, id) => { const t = K.time(C, id); return t ? t.nome : ''; };
function telaPremios(el) {
  const { C } = U(), L = C.premios || [], p = L[preAno] || L[0]; if (!p) { el.innerHTML = '<section class="proximo centro"><h2>🏆 Os prêmios saem no fim da temporada</h2><p>Melhor do mundo, Bola de Ouro, Puskás, artilheiros, seleções do ano, prêmios da CONMEBOL, da UEFA e da sua liga.</p></section>' + corrida(C); return; }
  const gs = [...new Set(p.it.map(x => x.g))], meuId = C.eu ? C.eu.clube : U().H().clube, meu = x => C.eu && x.id === K.idEu(C) || x.clube === meuId, um = (x, i) => `<li class="${meu(x) ? 'meu' : ''}">${i ? `<b>${i + 1}º</b>` : ''} ${esc(x.nome)}${clubeNome(C, x.clube) !== x.nome ? ` <small>${esc(clubeNome(C, x.clube))}</small>` : ''}</li>`;
  el.innerHTML = `<div class="acoes" style="margin-bottom:1rem">${L.length > 1 ? `<label class="campo" style="margin:0">Temporada<select id="pano">${L.map((x, i) => `<option value="${i}" ${x === p ? 'selected' : ''}>${x.ano}</option>`).join('')}</select></label>` : `<h2 style="margin:0">Prêmios de ${p.ano}</h2>`}<button class="btn" id="pgala">📺 Ver a festa na TV</button></div>${C.fim ? '' : corrida(C)}
  ${gs.map(g => `<section class="painel premios"><h2>${esc(g)}</h2><div class="premios-l">${p.it.filter(x => x.g === g).map(x => x.onze ? `<article class="onze"><h3>${x.ico} ${esc(x.nome)}</h3><p>${x.onze.map(y => `<span class="${meu(y) ? 'meu' : ''}"><b>${y.pos}</b> ${esc(y.nome)}</span>`).join(' ')}</p></article>` : `<article class="${meu(x.v[0]) ? 'meu' : ''}">${figura(C, x.v[0])}<div><h3>${x.ico} ${esc(x.nome)}</h3><strong>${esc(x.v[0].nome)}</strong><small>${clubeNome(C, x.v[0].clube) !== x.v[0].nome ? esc(clubeNome(C, x.v[0].clube)) + ' · ' : ''}${esc(x.v[0].ex || '')}</small>${x.v.length > 1 ? `<ol>${x.v.slice(1).map((y, i) => um(y, i + 1)).join('')}</ol>` : ''}</div></article>`).join('')}</div></section>`).join('')}`;
  const s = el.querySelector('#pano'); if (s) s.onchange = () => { preAno = +s.value; telaPremios(el); }; el.querySelector('#pgala').onclick = () => gala(C, p, () => {});
}
function corrida(C) { // como está a disputa durante o ano
  const v = []; C.times.forEach(t => t.jogadores.forEach(j => { if (j.st && j.st[0] >= 5) v.push({ j, t, n: K.pontosPremio(C, j, t, 0) }); })); if (v.length < 10) return ''; v.sort((a, b) => b.n - a.n); const s = j => K.numeros(j), L = (n, x, f) => `<div><h3>${n}</h3><ol>${x.slice(0, 5).map(({ j, t }) => `<li class="${j.eu ? 'meu' : ''}">${esc(j.nome)} <small>${esc(t.nome)} · ${f(j)}</small></li>`).join('')}</ol></div>`;
  return `<section class="painel corrida"><h2>🏁 Corrida pelos prêmios deste ano</h2><div>${L('🌍 Melhor do mundo', v, j => `nota ${String(s(j).nota).replace('.', ',')}`)}${L('⚽ Mais gols', v.slice().sort((a, b) => s(b.j).gols - s(a.j).gols), j => `${s(j).gols} gols`)}${L('👟 Mais assistências', v.slice().sort((a, b) => s(b.j).assist - s(a.j).assist), j => `${s(j).assist} passes`)}${L('🌟 Até 21 anos', v.filter(x => x.j.idade <= 21), j => `${j.idade} anos`)}</div></section>`;
}
const figura = (C, x) => { const t = K.time(C, x.clube); if (x.tec) return C.humanos.some(h => h.nome === x.nome) ? bone : rostoTec(x.nome); if (!x.id && t) return V.escudo(t, 74); return rosto(C, x, t); };
function gala(C, p, fim, aberto) { // os principais prêmios viram uma festa na TV; o que tem você ou o clube entre os três abre antes, no envelope (js/cenas-tela.js)
  if (aberto === undefined && p === C.premios[0] && WF.CenasTela && !(WF.Rede && WF.Rede.ativa)) { const k = WF.CenasTela.envelope(C, C.eu ? null : U().H(), U().op, () => gala(C, p, fim, k)); if (k) return; }
  const meuT = C.eu ? K.meuClube(C) : U().meu(), d = meuT.div, meu = x => x && (C.eu && x.id === K.idEu(C) || x.clube === meuT.id), quer = x => /FIFA The Best|Bola de Ouro/.test(x.g) && x.g !== 'x' ? !['fair', 'clube', 'chuteira'].includes(x.k) : x.g === 'CONMEBOL' ? x.k === 'rei' : /^Copa do Mundo/.test(x.g) ? /j$|g$/.test(x.k) : new RegExp('^l' + d + '[jgrx]$').test(x.k) || /^craque/.test(x.k), v = p.it.filter(x => x.k !== aberto && (quer(x) || (x.v && meu(x.v[0])))).slice(0, 20); if (!v.length) return fim();
  WF.TV.gala({ time: meuT, ano: p.ano, letreiro: U().letreiro(`Prêmios de ${p.ano}`), premios: v.map(x => x.onze ? { g: x.g, ico: x.ico, nome: x.nome, onze: x.onze.map(y => ({ nome: ultimo(y.nome), pos: y.pos, figura: rosto(C, y, K.time(C, y.clube)), meu: meu(y) })) } : { g: x.g, ico: x.ico, nome: x.nome, venc: { nome: x.v[0].nome, sub: clubeNome(C, x.v[0].clube) === x.v[0].nome ? '' : clubeNome(C, x.v[0].clube), figura: figura(C, x.v[0]), ex: x.v[0].ex, meu: meu(x.v[0]) }, outros: x.v.slice(1).map(y => `${y.nome}${clubeNome(C, y.clube) !== y.nome ? ', ' + clubeNome(C, y.clube) : ''}`) }), aoFim: fim });
}

// ---------- o que passa na TV ----------
const TV = {
  contratou(j, t, de, valor, fim) { // a sua contratação
    const C = U().C, g = M.geral(j); if (!U().op.plantao) return fim(); const rival = de && K.rivais && K.rivais(t, de); WF.TV.plantao({ time: t, chapeu: g >= 84 ? 'BOMBA NO MERCADO' : 'CONTRATADO', tom: 'bom', titulo: j.nome, sub: `${K.funcao(j)}, ${j.idade} anos, geral ${g}`, figura: de ? V.escudo(de, 84) : R.svg(j, t.cor, t.cor2), figura2: de ? R.svg(j, t.cor, t.cor2) + V.escudo(t, 84) : V.escudo(t, 84), tarja: `${t.nome} contrata ${j.nome}`, letreiro: U().letreiro(`${j.nome} é do ${t.nome}`), frases: [`Negócio fechado: ${j.nome} vai jogar no ${t.nome}${valor ? `, por ${K.dinheiro(valor)}` : ', sem custo'}.`, rival ? 'E vem do maior rival! Vai ter barulho na cidade.' : de ? `Ele deixa o ${de.nome}.` : 'Ele estava sem clube.', `O técnico ${K.tecnico(C, t.id)} pediu e a diretoria atendeu.`], aoFim: fim });
  },
  demitido(h, d, fim) { // quando a pessoa perde o emprego
    const C = U().C, t = C.times.find(x => x.id === d.id) || C.times.find(x => x.nome === d.clube) || C.times[0]; WF.TV.plantao({ time: t, chapeu: 'CAIU', tom: 'mau', titulo: `${h.nome} está fora do ${t.nome}`, sub: d.motivo, figura: V.escudo(t, 100), figura2: bone, tarja: `${t.nome} demite ${h.nome}`, letreiro: U().letreiro(`${t.nome} procura técnico`), botao: 'Continuar', espera: true, frases: [`A decisão saiu agora há pouco: ${h.nome} está fora do ${t.nome}.`, `“${d.motivo}”, disse o presidente ${K.presidente(C, t)}.`, d.novo ? `${d.novo} já assinou e assume o time.` : 'O clube promete anunciar o substituto logo.'], aoFim: fim });
  },
  reuniao(C, h, fim) { // a diretoria diz o que quer
    const t = K.time(C, h.clube), v = K.metasDe(C, h), pr = h.reuniao.quem || K.presidente(C, t); WF.TV.diretoria({ time: t, escudo: V.escudo(t, 56), presidente: pr, figura: rostoTec(pr), fala: `“${K.falaPresidente(C, h)}”`, metas: listaMetas(v) + '<p class="pq">Cumprir as metas traz confiança e dinheiro. Você acompanha tudo em Clube, Diretoria.</p>', letreiro: U().letreiro(`${t.nome} define as metas do ano`), aoFim: fim });
  },
  tecnico(C, x, fim) { // outro clube trocou de técnico
    const t = K.time(C, x.clube), n = C.danca.find(d => d.clube === x.clube && d.t === C.temporada); WF.TV.plantao({ time: t, chapeu: 'TROCA DE TÉCNICO', tom: 'mau', titulo: `${t.nome} demite ${x.nome}`, sub: n && n.entra ? `${n.entra} assume` : '', figura: rostoTec(x.nome), figura2: n && n.entra ? rostoTec(n.entra) + V.escudo(t, 84) : V.escudo(t, 84), tarja: `Mudança no ${t.nome}`, letreiro: U().letreiro(`${t.nome} muda o comando`), frases: [`${x.nome} não resistiu. ${x.motivo || ''}`, n && n.entra ? `${n.entra} é o novo técnico do ${t.nome}.` : 'O clube ainda procura um substituto.'], aoFim: fim });
  },
  negocio(C, n, fim) { // grande contratação no mundo
    const t = K.time(C, n.para), de = n.de && K.time(C, n.de); WF.TV.plantao({ time: t, chapeu: 'VAI E VEM', tom: 'bom', titulo: `${n.nome} no ${t.nome}`, sub: `${K.dinheiro(n.valor)} · geral ${n.g}`, figura: de ? V.escudo(de, 84) : '', figura2: rosto(C, { id: '', nome: n.nome, idade: n.idade }, t) + V.escudo(t, 84), tarja: 'Transferência confirmada', letreiro: U().letreiro(`${n.nome} troca de clube`), frases: [`${n.nome}, de ${n.idade} anos, é o novo reforço do ${t.nome}.`, de ? `O ${de.nome} recebe ${K.dinheiro(n.valor)}.${n.rival ? ' E os dois são rivais!' : ''}` : 'Ele estava sem clube.'], aoFim: fim });
  }
};
const chNeg = n => n ? n.nome + '|' + n.para + '|' + n.valor : '';
function fila(segue) { // devolve true se abriu alguma coisa; ao terminar, chama segue
  const { C, op, salvar } = U(); if (!C || C.soCopa) return false;
  if (!C.eu && !C.fim) for (const h of WF.Rede && WF.Rede.ativa ? [U().H()] : C.humanos) if (h.reuniao && !h.reuniao.visto && h.clube) { h.reuniao.visto = 1; salvar(); TV.reuniao(C, h, segue); return true; }
  const rd = WF.Rede && WF.Rede.ativa ? WF.Rede.local : null, L = rd || C; if (L.gala) { L.gala = false; if (!rd) salvar(); if (C.premios && C.premios[0]) { gala(C, C.premios[0], segue); return true; } }
  const pl = L.plantoes || [], ng = C.negocios || [], k = L.negVisto, i = k === undefined ? ng.length : ng.findIndex(n => chNeg(n) === k), novos = i < 0 ? ng.slice(0, 12) : ng.slice(0, k === undefined ? 0 : i), agora = C.temporada * 1000 + C.data; L.negVisto = chNeg(ng[0]).replace(/["<>]/g, ''); L.plantoes = [];
  if (!op.plantao || L.ultPlantao && agora - L.ultPlantao < 3 && agora >= L.ultPlantao) return false; const meus = new Set(C.eu ? [C.eu.div] : C.humanos.filter(h => h.clube).map(h => K.time(C, h.clube).div)), eu = id => C.eu ? id === C.eu.clube : !!K.humano(C, id);
  const tec = pl.filter(x => K.time(C, x.clube) && !eu(x.clube) && (x.n >= 79 || meus.has(K.time(C, x.clube).div))).sort((a, b) => b.n - a.n)[0], neg = novos.filter(n => n.para && !eu(n.para) && !eu(n.de) && n.valor && K.time(C, n.para) && (n.g >= 85 || n.g >= 79 && n.rival)).sort((a, b) => b.g - a.g)[0];
  if (!tec && !neg) return false; L.ultPlantao = agora; if (!rd) salvar(); if (neg && (!tec || neg.g >= 86)) TV.negocio(C, neg, segue); else TV.tecnico(C, tec, segue); return true;
}
// ---------- comissão técnica ----------
let cargoVer = '';
function telaEquipe(el) {
  const { C, H, meu, salvar, avisar } = U(), h = H(), t = meu(), re = () => { const y = window.scrollY; U().hub('equipe'); window.scrollTo(0, y); }, est = q => R.estrelas(q, 'Nível'), CG = K.CARGOS, falta = K.faltaEquipe(C, h), tem = t.comissao || {}, folha = K.folhaEquipe(t), n = Object.keys(tem).length, media = n ? Object.values(tem).reduce((s, x) => s + x.q, 0) / n : 0;
  if (cargoVer && CG[cargoVer]) {
    const g = CG[cargoVer], a = tem[cargoVer], v = K.candidatosEquipe(C, h, cargoVer), mr = K.moral(C, h);
    el.innerHTML = `<button class="btn mini" id="eqv">← Toda a comissão</button><section class="painel" style="margin:1rem 0"><h2>${g[0]} ${g[1]}</h2>${a ? `<div class="pres">${rostoTec(a.n)}<div><h3>${esc(a.n)}</h3>${est(a.q)}<p>${g[3](a.q)}. Ganha ${K.dinheiro(a.sal)} por temporada.</p><button class="btn mini" id="eqd">Dispensar (multa de ${K.dinheiro(K.multaEquipe(a))})</button></div></div>` : `<p>${g[2]}. O cargo está vago.</p>`}</section><h3>Quem está disponível</h3><div class="equipe">${v.map(x => { const ok = mr >= x.pede, custo = x.luva + (a ? K.multaEquipe(a) : 0); return `<div class="${ok ? '' : 'nega'}"><span class="retrato">${rostoTec(x.n)}</span><b>${esc(x.n)}</b>${est(x.q)}<p>${g[3](x.q)}</p><small>${+x.i} anos · salário de ${K.dinheiro(x.sal)} por temporada</small><button class="btn ${ok ? 'ouro' : ''}" data-ctr="${esc(x.n)}" ${ok && t.caixa >= custo ? '' : 'disabled'}>${!ok ? `Pede moral ${x.pede} (a sua é ${Math.round(mr)})` : t.caixa < custo ? 'Falta ' + K.dinheiro(custo - t.caixa) : 'Contratar por ' + K.dinheiro(custo)}</button></div>`; }).join('')}</div><p class="pq fraco">A lista muda a cada seis datas.${a ? ' O preço já inclui a multa de quem sai.' : ''}</p>`;
    el.querySelector('#eqv').onclick = () => { cargoVer = ''; re(); }; const d = el.querySelector('#eqd'); if (d) d.onclick = () => { const e = K.dispensarEquipe(C, h, cargoVer); if (e) return avisar(e); salvar(); re(); };
    el.querySelectorAll('[data-ctr]').forEach(b => b.onclick = () => { const e = K.contratarEquipe(C, h, cargoVer, b.dataset.ctr); if (e) return avisar(e); salvar(); avisar(`${b.dataset.ctr} chegou para ajudar.`); cargoVer = ''; re(); }); return;
  }
  el.innerHTML = `<section class="painel" style="margin-bottom:1rem"><div class="numeros"><div class="numero"><b>${n} de ${Object.keys(CG).length}</b><span>Cargos ocupados</span></div><div class="numero"><b>${n ? est(media) : '–'}</b><span>Nível médio</span></div><div class="numero"><b>${K.dinheiro(folha)}</b><span>Salários por temporada</span></div></div>${falta ? `<p class="dica-ag">🧢 <b>Mais urgente: ${CG[falta.k][1].toLowerCase()}.</b> ${falta.txt}</p>` : ''}</section><div class="equipe">${Object.entries(CG).map(([k, g]) => { const a = tem[k]; return `<button type="button" data-cargo="${k}" class="${a ? 'tem' : ''}"><span class="ico-c" aria-hidden="true">${g[0]}</span><b>${g[1]}</b>${a ? `${est(a.q)}<p>${esc(a.n)}</p><small>${g[3](a.q)}</small>` : `<p>${g[2]}</p><small>Vago. Toque para contratar</small>`}</button>`; }).join('')}</div>`;
  el.querySelectorAll('[data-cargo]').forEach(b => b.onclick = () => { cargoVer = b.dataset.cargo; re(); });
}
// ---------- conselhos da comissão, cada um com o botão "Aplicar" ----------
function conselhos(C, h, jogo, max) {
  const v = K.conselhosComissao ? K.conselhosComissao(C, h, jogo).slice(0, max || 8) : []; if (!v.length) return '';
  return `<section class="painel conselhos"><h2>🗣️ Conselhos da comissão</h2><ul class="cons-lista">${v.map((c, i) => `<li><span class="cons-ico" aria-hidden="true">${c.ico}</span><div><b>${esc(c.tit)}</b><p>${esc(c.txt)}</p></div><button class="btn mini ouro" data-cons="${i}">${esc(c.botao)}</button></li>`).join('')}</ul></section>`;
}
function ligarConselhos(el, h, jogo, re, abrir) {
  const { C, salvar, avisar } = U(), v = K.conselhosComissao ? K.conselhosComissao(C, h, jogo) : [];
  el.querySelectorAll('[data-cons]').forEach(b => b.onclick = () => { const c = v[+b.dataset.cons]; if (!c) return; const r = K.aplicarConselho(C, h, c); salvar(); if (r.abrir) return abrir ? abrir(r.abrir) : null; re(); avisar(r.msg); });
}
WF.Extra = { conselhos, ligarConselhos, telaEquipe, fila, TV, gala, telaDiretoria, cartaoMetas, balanco, listaMetas, linhaMeta, prioridades, opiniao, telaTecnicos, telaPremios, rosto, rostoTec, artigo };
})(window);
