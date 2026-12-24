/* CELULAR DO MUNDO ABERTO e painéis das missões: Missões, Bicos, Contatos, Banco, Negócios, Notícias e Progresso, mais os painéis de bico e de negócio.
   criar(Z) recebe o que js/mundo-missoes.js prepara e devolve { apps, bico(id), negocio(id), passos(), missoes(), retrato(quem) }. As regras ficam em js/missoes.js. */
(function (W) {
'use strict';
const WF = W.WFM; if (!WF || !WF.Missoes) return;
const M = WF.Missoes, TX = WF.MissoesTextos, esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), MED = ['', '🥉', '🥈', '🥇'];
const escuro = (c, k) => { const n = parseInt(String(c).slice(1), 16) || 0; return `rgb(${[16, 8, 0].map(s => Math.round((n >> s & 255) * k)).join()})`; };
function retrato(g) { // rosto desenhado: pele, cabelo, roupa e um detalhe de cada personagem
  const p = g.pele || '#c98f62', c = g.cab || '#1d1713', r = g.cor || '#1f5fb0', s = escuro(p, .82), e = g.est || 'curto', x = g.extra, velho = g.idade === 'idoso';
  const atras = { rabo: `<path d="M44 18q12 4 9 22q-2 8-7 9q3-14-4-24z" fill="${c}"/>`, coque: `<circle cx="32" cy="9" r="7" fill="${c}"/>`, longo: `<path d="M15 26q-1 22 3 26h28q4-4 3-26z" fill="${c}"/>` }[e] || '';
  const topo = { careca: `<path d="M16.500 30q-1.500-5 0-9l3 3v7zM47.500 30q1.500-5 0-9l-3 3v7z" fill="${c}"/>`, raspado: `<path d="M17 25q0-15 15-15t15 15q-4-8-15-8t-15 8z" fill="${c}" opacity=".75"/>`, bone: `<path d="M16 23q0-14 16-14t16 14z" fill="#d8231e"/><path d="M14 22h30q9 0 10 4h-18z" fill="#a81a16"/>`, lenco: `<path d="M15 29q-2-20 17-20t17 20q-4-11-17-11t-17 11z" fill="#e8a020"/><circle cx="24" cy="15" r="1.600" fill="#fff"/><circle cx="33" cy="13" r="1.600" fill="#fff"/><circle cx="41" cy="16" r="1.600" fill="#fff"/>`, topete: `<path d="M16 26q-2-13 8-15q12-9 22 0q4 6 2 15q-3-9-9-9q-14 2-19 1q-3 3-4 8z" fill="${c}"/>`, lado: `<path d="M16 27q-2-17 16-17t16 17q-2-7-6-9q-12 1-20-3q-4 5-6 12z" fill="${c}"/>`, coque: `<path d="M16 28q-1-17 16-17t16 17q-3-9-16-11q-13 2-16 11z" fill="${c}"/>`, rabo: `<path d="M16 27q-1-16 16-16t16 16q-4-9-16-10q-12 1-16 10z" fill="${c}"/>` }[e] || `<path d="M16 27q-2-17 16-17t16 17q-2-9-7-9h-18q-5 0-7 9z" fill="${c}"/>`;
  const det = { oculos: '<g fill="rgba(20,26,40,.25)" stroke="#15181d" stroke-width="1.500"><rect x="20" y="26" width="10" height="7" rx="3"/><rect x="34" y="26" width="10" height="7" rx="3"/><path d="M30 29h4"/></g>', bigode: `<path d="M24 38q8-5 16 0q-3 3-8 1q-5 2-8-1z" fill="${c}"/>`, cicatriz: '<path d="M42 24l-2 11" stroke="#a8553a" stroke-width="1.600"/>', distintivo: '<path d="M43 52l4-2 4 2-1 6-3 2-3-2z" fill="#f2c230"/>', gravata: '<path d="M30 50h4l1 3-2 11h-2l-2-11z" fill="#c8202a"/>' }[x] || '', boca = x === 'riso' ? '<path d="M25 38q7 8 14 0z" fill="#fff" stroke="#7a2f22" stroke-width="1"/>' : x === 'bigode' ? '' : '<path d="M27 40q5 2.500 10 0" stroke="#7a2f22" stroke-width="1.800" fill="none" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${escuro(r, .42)}"/><circle cx="32" cy="26" r="27" fill="${escuro(r, .68)}"/>${atras}<path d="M8 64q2-15 17-16h14q15 1 17 16z" fill="${r}"/><path d="M26 42h12v8q-6 5-12 0z" fill="${s}"/><ellipse cx="32" cy="29" rx="15" ry="17" fill="${p}"/><circle cx="17" cy="30" r="3" fill="${s}"/><circle cx="47" cy="30" r="3" fill="${s}"/><circle cx="25.500" cy="29.500" r="1.900" fill="#15181d"/><circle cx="38.500" cy="29.500" r="1.900" fill="#15181d"/><path d="M22 25q3-2 7 0M35 25q4-2 7 0" stroke="${escuro(c, .8)}" stroke-width="1.700" fill="none"/><path d="M32 30q-2 5 1 5" stroke="${s}" stroke-width="1.500" fill="none"/>${velho ? `<path d="M20 34q2 2 4 1M44 34q-2 2-4 1" stroke="${s}" fill="none"/>` : ''}${boca}${topo}${det}</svg>`;
}
function criar(Z) {
  const { api, X, CD, st, E, C } = Z, din = v => api.din(v), rosto = q => `<span class="mi-rt">${retrato(Z.gente(q))}</span>`;
  const faixa = (cor, ico, tit, txt) => `<div class="ma-faixa" style="background:${cor};color:#fff"><span class="ic">${ico}</span><div><h2>${esc(tit)}</h2><small>${esc(txt)}</small></div></div>`, saldo = () => `<div class="ma-saldo"><span>💰 Seu dinheiro</span><b>${din(api.saldo())}</b></div>`, aviso = m => m ? `<div class="ma-res">${esc(m)}</div>` : '';
  const abre = (html, mapa) => api.painel(html, p => { for (const k in mapa || {}) p.querySelectorAll(`[data-${k}]`).forEach(b => { b.onclick = () => mapa[k](b.getAttribute('data-' + k)); }); });
  const barra = (v, cor) => `<div class="mi-bar"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${cor || '#f2c230'}"></i></div>`, metros = p => { const d = Math.hypot(p[0] - st.x, p[1] - st.z) / 1.34; return d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m'; };
  const marca = (ico, nome, p) => { api.gps({ ico, nome, bx: p[0], bz: p[1] }); api.fecharPainel(); api.avisar(`GPS marcado: ${ico} ${nome}`); };
  const FORA = '<p class="pouco">A história, os bicos e os negócios ficam na sua cidade principal. Aqui você acha figurinhas, saltos, fotos, gente e confusão.</p>';

  // ---------- missões ----------
  function missoes() {
    const at = Z.atual(), px = M.proxima(X), n = M.feitasN(X), fim = M.final(X), cam = M.caminho(X), nome = id => { const m = TX.HISTORIA.find(q => q.id === id); return m ? m.nome : id; };
    let h = faixa('linear-gradient(90deg,#7a1f3d,#d8731e)', '📖', 'Missões', `${n} de ${M.TOTAL} da história`) + barra(n / M.TOTAL * 100);
    if (at) h += `<div class="ma-item"><b>🎯 Agora: ${esc(at.nome)}<br><small>${esc(at.txt || '')}</small></b><button class="btn mini" data-largar="1">Largar</button></div>`;
    else if (!Z.principal) h += FORA;
    else if (px) h += `<div class="ma-item mi-prox">${rosto(px.quem)}<b><small>${esc(TX.CAPITULOS[px.cap])}</small><br>${esc(px.nome)}<br><small>${esc(TX.GENTE[px.quem].nome)} · ${metros(Z.pt(px.onde))}</small></b><button class="btn ouro mini" data-ir="1">Começar</button></div>`;
    if (fim) h += `<div class="ma-res"><b>${TX.FINAIS[fim].ico} ${esc(TX.FINAIS[fim].nome)}</b><br>${esc(TX.FINAIS[fim].txt)}</div>`;
    const fe = cam.filter(m => X.feitas[m.id]); if (fe.length) h += `<h3 class="ma-sec">Já cumpridas</h3><div class="ma-lista">${fe.slice().reverse().map(m => `<div class="ma-item"><b>${MED[X.feitas[m.id]] || '✔'} ${esc(m.nome)}</b><small>Capítulo ${m.cap}</small></div>`).join('')}</div>`;
    abre(h, { largar: () => { api.fecharPainel(); Z.largar(); }, ir: () => { api.fecharPainel(); Z.aceitar(px); } }); void nome;
  }
  // ---------- bicos ----------
  function bicos() {
    const h = faixa('linear-gradient(90deg,#1d5f8a,#2aa88a)', '💼', 'Bicos', 'Trabalhe quando quiser. Quanto mais faz, melhor paga') + (Z.principal ? `<div class="ma-lista">${Object.entries(TX.BICOS).map(([id, b]) => `<div class="ma-item"><b>${b.ico} ${esc(b.nome)}<br><small>${esc(b.txt)}</small></b><small>${X.bico[id] || 0} feitos</small><button class="btn mini" data-gps="${id}">📍 ${metros(Z.PB[id])}</button></div>`).join('')}</div>` : FORA);
    abre(h, { gps: id => marca(TX.BICOS[id].ico, TX.BICOS[id].nome, Z.PB[id]) });
  }
  function bico(id) {
    const b = TX.BICOS[id], n = X.bico[id] || 0, cs = id === 'caminhao' && Z.cidades(), fx = [M.premioBico(id, { km: 300 }, 1, api.base(), n), M.premioBico(id, { km: 1300 }, 3, api.base(), n)];
    abre(faixa('linear-gradient(90deg,#1d5f8a,#2aa88a)', b.ico, b.nome, b.txt) + saldo() + `<p>Cada serviço paga de <b>${din(fx[0])}</b> a <b>${din(fx[1])}</b>, conforme a distância e a medalha. Você já fez <b>${n}</b>. O próximo começa sozinho; para parar, use o celular ou aperte T.</p><div class="acoes"><button class="btn ouro" data-vai="1">Começar</button>${cs ? cs.map(c => `<button class="btn" data-longe="${c.id}">🛣️ Carga para ${esc(c.nome)} (paga o dobro)</button>`).join('') : ''}</div>`, { vai: () => { api.fecharPainel(); Z.bico(id); }, longe: v => { api.fecharPainel(); Z.bico(id, { longe: +v }); } });
  }
  // ---------- negócios ----------
  const NEG = id => TX.NEGOCIOS.find(n => n.id === id);
  function negocios() {
    const tem = TX.NEGOCIOS.filter(n => X.neg[n.id]), total = tem.reduce((s, n) => s + M.rendaNeg(n, X.neg[n.id].n, api.base()), 0);
    abre(faixa('linear-gradient(90deg,#4a2a7a,#c23f8a)', '🏪', 'Negócios', tem.length ? `Rendem ${din(total)} por dia` : 'Compre um e receba todo dia') + (Z.principal ? `<div class="ma-lista">${TX.NEGOCIOS.map(n => { const q = X.neg[n.id]; return `<div class="ma-item"><b>${n.ico} ${esc(n.nome)}<br><small>${q ? q.p !== undefined && q.p !== null ? '⚠️ ' + esc(n.prob[q.p]) : `Nível ${q.n} · no caixa: ${din(q.cx || 0)}` : `${esc(n.txt)} · ${din(M.precoNeg(n, api.base()))}`}</small></b><button class="btn mini ${q && q.cx ? 'ouro' : ''}" data-gps="${n.id}">📍 ${metros(Z.PN[n.id])}</button></div>`; }).join('')}</div><p class="pouco">O caixa guarda até ${M.CAIXA} dias. Passe lá para recolher.</p>` : FORA), { gps: id => marca(NEG(id).ico, NEG(id).nome, Z.PN[id]) });
  }
  function negocio(id, msg) {
    const n = NEG(id), q = X.neg[id], b = api.base(); let h = faixa('linear-gradient(90deg,#4a2a7a,#c23f8a)', n.ico, n.nome, n.txt) + saldo() + aviso(msg);
    if (!q) { const p = M.precoNeg(n, b); h += `<p>À venda por <b>${din(p)}</b>. Rende <b>${din(M.rendaNeg(n, 1, b))}</b> por dia: se paga em uns ${Math.round(p / M.rendaNeg(n, 1, b))} dias.</p><div class="acoes"><button class="btn ouro" data-compra="1" ${api.saldo() < p ? 'disabled' : ''}>${api.saldo() < p ? 'Sem dinheiro' : 'Comprar'}</button></div>`; }
    else { const pr = q.p !== undefined && q.p !== null, ct = M.rendaNeg(n, q.n, b) * 1.5, pm = q.n < M.NIV ? M.precoMelhora(n, q.n, b) : 0;
      if (pr) h += `<div class="ma-res" style="background:#5a2f1c">⚠️ ${esc(n.prob[q.p])}<br><small>Enquanto isso, não entra dinheiro.</small></div><div class="acoes"><button class="btn ouro" data-mao="1">🧰 Resolver você mesmo</button><button class="btn" data-paga="1" ${api.saldo() < ct ? 'disabled' : ''}>Mandar alguém (${din(ct)})</button></div>`;
      h += `<div class="ma-lista"><div class="ma-item"><b>💵 No caixa: ${din(q.cx || 0)}<br><small>Rende ${din(M.rendaNeg(n, q.n, b))} por dia</small></b><button class="btn ouro mini" data-pega="1" ${q.cx > 0 ? '' : 'disabled'}>Recolher</button></div><div class="ma-item"><b>⭐ Nível ${q.n} de ${M.NIV}<br><small>${pm ? `Próximo nível rende ${din(M.rendaNeg(n, q.n + 1, b))} por dia` : 'No máximo!'}</small></b>${pm ? `<button class="btn mini" data-sobe="1" ${api.saldo() < pm ? 'disabled' : ''}>Melhorar (${din(pm)})</button>` : ''}</div></div>`; }
    abre(h, {
      compra: () => { const e = Z.gasta(M.precoNeg(n, b), `Compra: ${n.nome}`); if (e) return negocio(id, e); X.neg[id] = { n: 1, d: Z.dia(), cx: 0, p: null }; Z.news('🏪', `${Z.v.nome} é o novo dono do ${n.nome}`); if (api.som.fanfarra) api.som.fanfarra(3, .4); api.guardar(); negocio(id, 'É seu! Volte amanhã para ver o primeiro caixa.'); },
      pega: () => { const v = q.cx; q.cx = 0; Z.recebe(v, `Caixa: ${n.nome}`); api.guardar(); negocio(id, `Você recolheu ${din(v)}.`); },
      sobe: () => { const e = Z.gasta(M.precoMelhora(n, q.n, b), `Melhoria: ${n.nome}`); if (e) return negocio(id, e); q.n++; api.guardar(); negocio(id, 'Reforma pronta. O movimento já aumentou!'); },
      paga: () => { const e = Z.gasta(M.rendaNeg(n, q.n, b) * 1.5, `Conserto: ${n.nome}`); if (e) return negocio(id, e); q.p = null; q.d = Z.dia(); api.guardar(); negocio(id, 'Problema resolvido. Nem pergunte como.'); },
      mao: () => { api.fecharPainel(); Z.conserto(n); } });
  }
  // ---------- contatos ----------
  const AJUDA = { // quem pode dar uma força, e quando
    ferrugem: { se: () => X.feitas.c2, ico: '🚗', txt: 'Mandar um carro emprestado', k: .0008, faz: () => Z.carona('sedan', '#8a4b22') }, biel: { se: () => X.feitas.c1, ico: '🛵', txt: 'Trazer uma scooter', k: .0003, faz: () => Z.carona('scooter', '#f2a21b') },
    jussara: { se: () => (X.feitas.c11b || X.moral >= 25) && Z.policia() && Z.policia().nivel() > 0, ico: '🚔', txt: 'Pedir para acalmar a polícia', k: .006, dia: 1, faz: () => { const p = Z.policia(); if (p && p.limpar) p.limpar('Delegada Jussara'); } },
    kiko: { se: () => X.feitas.c8, ico: '📸', txt: 'Uma notinha simpática', k: .003, dia: 1, faz: () => { api.famar(.3); Z.news('📸', `Kiko Flash: "${Z.v.nome} foi visto sorrindo. Repito: sorrindo"`); } } };
  function contatos(msg) {
    const l = Object.keys(TX.GENTE).filter(k => k !== 'eu' && (['biel'].includes(k) || TX.HISTORIA.some(m => X.feitas[m.id] && (m.quem === k || JSON.stringify(m.ets).includes(`"${k}"`)))));
    abre(faixa('linear-gradient(90deg,#1f6f4a,#7ab02a)', '📇', 'Contatos', 'Ligue para jogar conversa fora ou pedir uma força') + aviso(msg) + `<div class="ma-lista">${l.map(k => { const g = TX.GENTE[k], a = AJUDA[k], ok = a && a.se(); return `<div class="ma-item">${rosto(k)}<b>${esc(g.nome)}<br><small>${esc(g.quem)}</small></b><button class="btn mini" data-liga="${k}">📞 Ligar</button>${ok ? `<button class="btn ouro mini" data-pede="${k}">${a.ico} ${esc(a.txt)} (${din(a.k * api.base())})</button>` : ''}</div>`; }).join('')}</div>`, {
      liga: k => { const px = Z.principal && !Z.atual() && M.proxima(X); api.fecharPainel(); if (px && px.quem === k) return Z.aceitar(px); Z.fala([[k, Z.r.item(TX.LIGA[k])]]); },
      pede: k => { const a = AJUDA[k], u = X.ajuda = X.ajuda || {}; if (a.dia && u[k] === Z.dia()) return contatos('Já ajudou hoje. Tente amanhã.'); const e = Z.gasta(a.k * api.base(), `Favor: ${TX.GENTE[k].nome}`); if (e) return contatos(e); u[k] = Z.dia(); api.fecharPainel(); a.faz(); api.avisar(`${a.ico} ${TX.GENTE[k].nome}: feito!`); api.guardar(); } });
  }
  // ---------- banco, notícias e progresso ----------
  function banco() {
    const ex = X.ext.slice().reverse(), renda = TX.NEGOCIOS.filter(n => X.neg[n.id]).reduce((s, n) => s + M.rendaNeg(n, X.neg[n.id].n, api.base()), 0);
    abre(faixa('linear-gradient(90deg,#14532d,#1f8a4a)', '🏦', 'Banco Cofrinho', 'Seu dinheiro na rua') + saldo() + `<div class="ma-lista"><div class="ma-item"><b>🏪 Renda dos negócios</b><span>${din(renda)} por dia</span></div><div class="ma-item"><b>💼 Ganho em bicos e missões</b><span>${din(X.ganho.t || 0)}</span></div></div><h3 class="ma-sec">Últimas contas</h3>` + (ex.length ? `<div class="ma-lista">${ex.map(([d, t, v]) => `<div class="ma-item"><b>${esc(t)}<br><small>${d === Z.dia() ? 'Hoje' : `Há ${Math.max(1, Z.dia() - d)} dia${Z.dia() - d > 1 ? 's' : ''}`}</small></b><span style="color:${v < 0 ? '#ff9a8a' : '#7af0a0'}">${v < 0 ? '-' : '+'} ${din(Math.abs(v))}</span></div>`).join('')}</div>` : '<p>Nada por aqui ainda. Aceite um bico ou uma missão.</p>'));
  }
  function noticias() {
    const l = X.news.slice().reverse(), r = WF.Motor.criarRng(WF.Motor.hash(E.seed || 7, Z.dia(), 'jornal')), com = TX.NOTICIAS.comuns.slice(), a = []; for (let k = 0; k < 3; k++) a.push(com.splice(r.int(com.length), 1)[0]);
    abre(faixa('#1b2a4a', '📰', `Diário de ${Z.v.cidade}`, 'O que a cidade está comentando') + `<div class="ma-lista">${l.map(([d, ico, t]) => `<div class="ma-item"><b>${ico} ${esc(t)}<br><small>${d === Z.dia() ? 'Hoje' : `Há ${Math.max(1, Z.dia() - d)} dia(s)`}</small></b></div>`).join('')}${a.map(t => `<div class="ma-item"><b>🗞️ ${esc(t)}</b></div>`).join('')}</div>`);
  }
  function progresso(msg) {
    const p = M.progresso(X, Z.cid), pr = X.premios = X.premios || {}, ch = m => Z.cid + ':' + m, mor = X.moral;
    abre(faixa('linear-gradient(90deg,#8a5a10,#f2c230)', '🏆', `${p.pct}% completo`, `Tudo o que há para fazer em ${Z.v.cidade}`) + barra(p.pct) + aviso(msg) + `<div class="ma-lista">${p.partes.map(([i, n, a, b]) => `<div class="ma-item"><b>${i} ${esc(n)}${barra(a / b * 100, '#4af07a')}</b><span>${a}/${b}</span></div>`).join('')}</div><h3 class="ma-sec">Prêmios</h3><div class="ma-lista">${M.MARCOS.map(([m, k, n]) => `<div class="ma-item"><b>${m}% · ${esc(n)}</b>${pr[ch(m)] ? '<span class="tag ouro">✔ Recebido</span>' : `<button class="btn mini ouro" data-pr="${m}" ${p.pct >= m ? '' : 'disabled'}>${din(k * api.base())}</button>`}</div>`).join('')}</div><h3 class="ma-sec">Seu jeito de ser</h3><div class="mi-bar mi-moral"><i style="left:${Math.max(2, Math.min(98, 50 + mor / 2))}%"></i></div><p class="pouco">${mor >= 25 ? '😇 A cidade confia em você.' : mor <= -20 ? '😈 Tem gente atravessando a rua quando você passa.' : '😐 Ninguém sabe ainda qual é a sua.'}</p>`, { pr: m => { const q = M.MARCOS.find(a => a[0] === +m); if (!q || pr[ch(m)] || p.pct < q[0]) return; pr[ch(m)] = 1; Z.recebe(q[1] * api.base(), `Prêmio ${m}%: ${q[2]}`); if (+m === 100) { api.famar(3); Z.news('🏆', `${Z.v.nome} vira "Dono da cidade" e pede desculpas pelo trânsito`); } if (api.som.fanfarra) api.som.fanfarra(+m / 25, .5); api.guardar(); progresso(`${q[2]}! Você recebeu ${din(q[1] * api.base())}.`); } });
  }
  const passos = () => { X.tut = 1; api.guardar(); abre(faixa('linear-gradient(90deg,#7a1f3d,#d8731e)', '👋', 'Primeiros passos', 'O que há de novo na cidade') + `<div class="ma-lista">${TX.PASSOS.map(([i, t, d]) => `<div class="ma-item"><span class="mi-ic">${i}</span><b>${esc(t)}<br><small>${esc(d)}</small></b></div>`).join('')}</div><div class="acoes"><button class="btn ouro" data-ok="1">Bora!</button></div>`, { ok: () => api.fecharPainel() }); };
  const alerta = TX.NEGOCIOS.some(n => X.neg[n.id] && X.neg[n.id].p != null) ? ' ⚠️' : '';
  return { retrato: q => retrato(Z.gente(q)), bico, negocio, passos, missoes, bicos, negocios, contatos, banco, noticias, progresso, alerta, apps: () => [{ ico: '📖', nome: 'Missões', abrir: missoes }, { ico: '💼', nome: 'Bicos', abrir: bicos }, { ico: '📇', nome: 'Contatos', abrir: () => contatos() }, { ico: '🏦', nome: 'Banco', abrir: banco }, { ico: '🏪', nome: 'Negócios', abrir: negocios }, { ico: '📰', nome: 'Notícias', abrir: noticias }, { ico: '🏆', nome: 'Progresso', abrir: () => progresso() }, { ico: '👋', nome: 'Primeiros passos', abrir: passos }] };
}
WF.MundoCelular = { criar, retrato };
})(typeof window !== 'undefined' ? window : globalThis);
