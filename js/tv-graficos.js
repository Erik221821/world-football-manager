/* GRAFISMO DA TRANSMISSÃO: as artes que aparecem na TV durante o jogo, como nas transmissões de hoje.
   Abertura com escalações e informações do jogo, escalação animada no campinho (antes do jogo), faixa inferior do jogador
   (gol, cartão, substituição, destaque), painel de estatísticas de tempos em tempos e, no intervalo e no fim, o painel grande do canal.
   Só desenha: quem chama passa os dados. Cada emissora (inventada, ver transmissao.js) tem placar, logotipo de canto,
   tarja de AO VIVO, vinhetas próprias (também na entrada e na saída do replay) e os textos no idioma dela. */
(function (W) {
'use strict';
const WF = W.WFM, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const contraste = c => WF.Visual && WF.Visual.contraste ? WF.Visual.contraste(c) : '#fff';
const calmo = () => W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const PT = { gol: 'GOL', amarelo: 'AMARELO', expulso: 'EXPULSO', troca: 'TROCA', defesa: 'DEFESAÇA', destaque: 'DESTAQUE', depois: 'DEPOIS DO GOL', posse: 'Posse de bola', fin: 'Finalizações', alvo: 'No alvo', passes: 'Passes', des: 'Desarmes', faltas: 'Faltas', cartoes: 'Cartões', melhor: 'Destaque', nota: 'nota', escal: 'ESCALAÇÃO', gols: 'Gols', titulares: 'Titulares', tec: 'Técnico', res: 'Reservas', classif: 'Classificação', pts: 'P', jogos: 'J', saldo: 'SG' };
const nomeCurto = n => { n = String(n || ''); if (n.length <= 12) return n; const p = n.split(' '); return p.length > 1 ? p[p.length - 1] : n; }; // nome que cabe no cartão

/* o = { A, B (times), kit, cfg, nome(id), num(id), minuto(e), resumo(), comp, clima, estadio, form: { CASA, FORA }, entrada (só a cara do canal, sem placar), tecnico(L) } */
function TVG(palco, o) {
  const EM = WF.Transmissao ? WF.Transmissao.escolher(o.cfg) : null, temPlacar = !!palco.querySelector('.tv-placar'), TX = WF.Transmissao && WF.Transmissao.textos ? WF.Transmissao.textos(EM) : PT;
  const el = document.createElement('div'); el.className = 'tvg' + (EM ? ' tvem em-' + EM.id : ''); el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="tvg-terco" hidden></div><div class="tvg-stats" hidden></div><div class="tvg-abre" hidden></div><div class="tvg-vin" hidden></div><div class="tvg-esc" hidden></div><div class="tvg-tab" hidden></div>'; palco.appendChild(el);
  const terco = el.children[0], painel = el.children[1], abre = el.children[2], vin = el.children[3], escP = el.children[4], tabP = el.children[5], fila = [];
  let tT = 0, tS = 0, tA = 0, tE = 0, tB = 0, ultMin = 0, ultDest = 0, vivo = true, depoisGol = 0, tPl = 0, plTxt = '', obs = null;
  const cor = L => o.kit[L].camisa, time = L => L === 'CASA' ? o.A : o.B, nome = id => o.nome(id) || '', num = id => o.num ? o.num(id) : '';
  const entrar = (n, html, seg) => { n.innerHTML = html; n.hidden = false; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on'); return seg; };
  const sair = n => { n.classList.remove('on'); setTimeout(() => { if (vivo && !n.classList.contains('on')) n.hidden = true; }, 450); };
  const E = (t, tam) => WF.Visual && WF.Visual.escudo ? WF.Visual.escudo(t, tam) : '';
  // ---------- a cara da emissora: cores, logotipo no canto, placar e replay ----------
  let pl = null;
  if (EM) {
    for (const [k, v] of [['--em-a', EM.a], ['--em-b', EM.b], ['--em-c', EM.c], ['--em-at', contraste(EM.a)], ['--em-bt', contraste(EM.b)]]) { el.style.setProperty(k, v); palco.style.setProperty(k, v); }
    palco.classList.add('tvem', 'em-' + EM.id); palco.querySelectorAll('.selo-tv').forEach(x => x.remove()); // o selo antigo dá lugar ao logotipo do canal
    el.insertAdjacentHTML('beforeend', `<div class="tvg-bug" aria-label="Transmissão: ${esc(EM.nome)}">${EM.logo(30)}<span class="tvg-vivo"><i></i>${esc(EM.vivo)}</span></div>`);
    if (!temPlacar && !o.entrada) { el.insertAdjacentHTML('beforeend', `<div class="tv-placar tvg-pl" aria-hidden="true"><i style="background:${esc(cor('CASA'))}"></i><b>${esc(o.A.sigla)}</b><strong>0 - 0</strong><b>${esc(o.B.sigla)}</b><i style="background:${esc(cor('FORA'))}"></i><time>0'</time></div>`); pl = el.querySelector('.tvg-pl'); palco.classList.add('tem-tvpl'); }
    if (W.MutationObserver && !o.entrada) { // replay: a vinheta do canal abre e fecha, e a tarja de replay ganha o logotipo
      obs = new MutationObserver(ms => { for (const m of ms) { const r = m.target; if (m.attributeName !== 'hidden' || !r.matches('.replay,.arc-replay')) continue;
        if (r.hidden) { if (r.emVisto) { r.emVisto = false; vinheta('', true); } continue; } if (r.emVisto) continue; r.emVisto = true;
        if (WF.ReplayGol && WF.ReplayGol.ativo) continue; // o replay do gol (replay-gol.js) já abre com a vinheta do canal; aqui só a de volta ao vivo
        if (r.classList.contains('replay')) r.innerHTML = `${EM.logo(15)}<span>${esc(EM.replay)}</span>`; else if (r.firstChild && r.firstChild.nodeType === 3) r.firstChild.nodeValue = EM.replay + ' '; vinheta(EM.replay, true); } });
      obs.observe(palco, { attributes: true, attributeFilter: ['hidden'], subtree: true }); if (palco.parentNode) obs.observe(palco.parentNode, { attributes: true, attributeFilter: ['hidden'], subtree: true });
    }
  }
  let tVin = 0, intv = null; // intv: painel do intervalo, que some assim que o segundo tempo começa
  function vinheta(txt, curta) { // a vinheta: faixas nas cores do canal cruzam a tela com o logotipo no meio
    if (!EM) return 0; if (!curta && WF.Musica) WF.Musica.vinheta(); if (calmo()) return 0; clearTimeout(tVin); vin.hidden = false; vin.className = 'tvg-vin' + (curta ? ' curta' : ''); vin.innerHTML = `<i></i><i></i><i></i><div class="tv-vl">${EM.logo(curta ? 46 : 64)}${txt ? `<b>${esc(txt)}</b>` : ''}</div>`; void vin.offsetWidth; vin.classList.add('on');
    tVin = setTimeout(() => { if (vivo) { vin.hidden = true; vin.classList.remove('on'); } }, curta ? 1100 : 2000); return curta ? 700 : 1500;
  }
  function faixa(x, seg) { fila.push([x, seg || 4.6]); if (tT <= 0) proxima(); }
  function proxima() { const p = fila.shift(); if (!p) return; const [x, seg] = p, c = x.cor || '#1f6fd1';
    tT = entrar(terco, `<div class="tg-tag" style="background:${esc(c)};color:${contraste(c)}">${esc(x.tag)}</div>${x.num !== undefined && x.num !== '' ? `<div class="tg-num" style="--c:${esc(c)}">${esc(x.num)}</div>` : ''}<div class="tg-txt"><b>${esc(x.titulo)}</b><span>${x.sub || ''}</span></div>${x.sigla ? `<div class="tg-sig" style="background:${esc(c)};color:${contraste(c)}">${esc(x.sigla)}</div>` : ''}`, seg); }
  function stats(titulo, seg, curto) { // curto: só posse, finalizações e no alvo, no canto; o grande (intervalo e fim) tem a cara do canal
    const r = o.resumo(); if (!r) return; if (tA > 0) { tA = 0; sair(abre); } const linhas = [[TX.posse, r.CASA.posse, r.FORA.posse, '%'], [TX.fin, r.CASA.finalizacoes, r.FORA.finalizacoes], [TX.alvo, r.CASA.noAlvo, r.FORA.noAlvo], [TX.passes, r.CASA.passes, r.FORA.passes], [TX.des, r.CASA.desarmes, r.FORA.desarmes], [TX.faltas, r.CASA.faltas, r.FORA.faltas], [TX.cartoes, r.CASA.amarelos + r.CASA.vermelhos, r.FORA.amarelos + r.FORA.vermelhos]].slice(0, curto ? 3 : 99); painel.classList.toggle('curto', !!curto);
    const grande = !curto && !!EM; painel.classList.toggle('grande', grande);
    const best = Object.values(r.jogadores || {}).filter(j => j.nota).sort((a, b) => b.nota - a.nota)[0], barras = linhas.map(([n, a, b, s]) => { a = Math.round(a || 0); b = Math.round(b || 0); const t = a + b || 1; return `<div class="ts-l"><b>${a}${s || ''}</b><div class="ts-b"><i style="width:${a / t * 100}%;background:${esc(cor('CASA'))}"></i><i style="width:${b / t * 100}%;background:${esc(cor('FORA'))}"></i></div><b>${b}${s || ''}</b><small>${esc(n)}</small></div>`; }).join('');
    const pe = best && !curto ? `<footer>⭐ ${esc(TX.melhor)}: <b>${esc(nome(best.id))}</b> · ${esc(TX.nota)} ${String(best.nota.toFixed(1)).replace('.', ',')}</footer>` : '';
    if (grande) { // painel do intervalo e do fim: faixa do canal, placar com escudos e quem marcou
      const gols = L => Object.values(r.jogadores || {}).filter(j => j.gols && j.time === L).map(j => `${esc(nomeCurto(nome(j.id)))}${j.gols > 1 ? ' ×' + j.gols : ''}`).join(', ');
      tS = entrar(painel, `<div class="ts-faixa"><span class="ts-logo">${EM.logo(22)}</span><em>${esc(titulo)}</em></div><div class="ts-pl"><div>${E(o.A, 34)}<b>${esc(o.A.sigla || o.A.nome)}</b></div><strong>${r.CASA.gols} - ${r.FORA.gols}</strong><div><b>${esc(o.B.sigla || o.B.nome)}</b>${E(o.B, 34)}</div></div>${r.CASA.gols + r.FORA.gols ? `<div class="ts-gols"><span>${gols('CASA') || '&nbsp;'}</span><i>⚽</i><span>${gols('FORA') || '&nbsp;'}</span></div>` : ''}${barras}${pe}`, seg || 6); return;
    }
    tS = entrar(painel, `${EM && !curto ? `<div class="ts-em">${EM.logo(20)}</div>` : ''}<header><span style="background:${esc(cor('CASA'))}"></span><b>${esc(o.A.sigla || o.A.nome)}</b><em>${esc(titulo)}</em><b>${esc(o.B.sigla || o.B.nome)}</b><span style="background:${esc(cor('FORA'))}"></span></header>${barras}${pe}`, seg || 6);
  }
  function abertura() {
    const inf = [o.estadio && '🏟️ ' + o.estadio, o.clima && (/^\p{L}/u.test(o.clima) ? '🌤️ ' : '') + o.clima, o.cfg && o.cfg.arbitro && o.cfg.arbitro.nome && '🟨 Árbitro: ' + o.cfg.arbitro.nome].filter(Boolean);
    const mostra = () => { if (!vivo || tE > 0) return; tA = entrar(abre, `${EM ? `<div class="ta-em">${EM.logo(24)}<span>${esc(EM.slogan)}</span></div>` : ''}${o.comp ? `<div class="ta-comp">${esc(o.comp)}</div>` : ''}<div class="ta-times"><div>${E(o.A, 46)}<b>${esc(o.A.nome)}</b><small>${esc((o.form || {}).CASA || '')}</small></div><span>x</span><div>${E(o.B, 46)}<b>${esc(o.B.nome)}</b><small>${esc((o.form || {}).FORA || '')}</small></div></div>${inf.length ? `<div class="ta-inf">${inf.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}`, 5.5); };
    const d = EM ? vinheta(EM.vinheta) : 0; if (d) setTimeout(mostra, d); else mostra();
  }
  /* escalação animada, como na TV: o campinho com os 11 na formação, um cartão de cada vez */
  function escalacao(L, seg) {
    const M = WF.Motor, c = o.cfg && o.cfg[L.toLowerCase()]; if (!M || !c) return; const t = c.time, f = M.FORMACOES[c.formacao] ? c.formacao : '4-3-3', S = M.FORMACOES[f], ids = c.titulares ? M.completar(t, c.titulares, f) : M.escalar(t, f), k = o.kit[L], cam = k.camisa, tinta = contraste(cam);
    if (tA > 0) { tA = 0; sair(abre); } let i = 0; const tec = o.tecnico ? o.tecnico(L) : '', res = t.jogadores.filter(j => !ids.includes(j.id) && (!M.disponivel || M.disponivel(j))).sort((a, b) => M.geral(b) - M.geral(a)).slice(0, 7).map(j => nomeCurto(j.nome));
    const cartoes = S.map((s, n) => { const j = t.jogadores.find(x => x.id === ids[n]); if (!j) return ''; const gol = s[0] === 'GOL', x = 4 + s[1] / 74 * 86, y = 8 + s[2] / 68 * 84, fundo = gol ? k.gol || '#1d2630' : cam; return `<div class="te-j" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--d:${(.35 + i++ * .09).toFixed(2)}s"><i style="background:${esc(fundo)};color:${contraste(fundo)};border-color:${esc(k.detalhe || '#fff')}">${esc(j.num || '')}</i><b>${esc(nomeCurto(j.nome))}</b></div>`; }).join('');
    tE = entrar(escP, `<div class="te-topo" style="--tc:${esc(cam)};--tt:${esc(tinta)}">${E(t, 40)}<div><small>${esc(TX.escal)}${EM ? ' · ' + esc(EM.nome) : ''}</small><b>${esc(t.nome)}</b></div><span class="te-form">${esc(M.nomeFormacao(f))}</span></div><div class="te-campo">${cartoes}<span class="te-meio"></span><span class="te-area"></span></div>${tec || res.length ? `<div class="te-pe">${tec ? `<span>📋 ${esc(TX.tec)}: <b>${esc(tec)}</b></span>` : ''}${res.length ? `<span>🪑 ${esc(TX.res)}: ${res.map(esc).join(', ')}</span>` : ''}</div>` : ''}${EM ? `<div class="te-em">${EM.logo(18)}</div>` : ''}`, seg || 6);
  }
  /* tabela do campeonato: d = { titulo, sub, linhas: [{ pos, time, p, j, sg, eu }] } ou { titulo, sub, chave: [{ a, b, v, eu }] } (times são objetos) */
  function tabela(d, seg) {
    if (!d) return; if (tA > 0) { tA = 0; sair(abre); } const nm = t => esc(t ? t.nome : '?'), lin = d.linhas ? `<div class="tb-cab"><span></span><span></span><span>${esc(TX.pts)}</span><span>${esc(TX.jogos)}</span><span>${esc(TX.saldo)}</span></div>` + d.linhas.map((l, i) => l.gap ? '<div class="tb-gap">···</div>' : `<div class="tb-l${l.eu ? ' eu' : ''}" style="--d:${(.25 + i * .06).toFixed(2)}s"><b>${l.pos}</b><span>${E(l.time, 20)}<i>${nm(l.time)}</i></span><strong>${l.p}</strong><span>${l.j}</span><span>${l.sg > 0 ? '+' : ''}${l.sg}</span></div>`).join('')
      : d.chave.map((c, i) => `<div class="tb-c${c.eu ? ' eu' : ''}" style="--d:${(.25 + i * .07).toFixed(2)}s"><span class="${c.v && c.v === (c.a || {}).id ? 'vence' : ''}">${E(c.a, 20)}<i>${nm(c.a)}</i></span><em>x</em><span class="${c.v && c.v === (c.b || {}).id ? 'vence' : ''}"><i>${nm(c.b)}</i>${E(c.b, 20)}</span></div>`).join('');
    tB = entrar(tabP, `<div class="ts-faixa">${EM ? `<span class="ts-logo">${EM.logo(22)}</span>` : ''}<em>${esc(d.titulo)}</em></div><div class="tb-sub">${esc(d.sub || TX.classif)}</div><div class="tb-corpo">${lin}</div>`, seg || 7);
  }
  function evento(e) {
    const L = e.time, m = o.minuto ? o.minuto(e) : ''; if (!L && e.tipo !== 'PERIODO') return;
    if (e.tipo === 'GOL') { depoisGol = 1; tPl = 0; const r = o.resumo(), j = r && r.jogadores[e.autor], g = j ? j.gols : 1; faixa({ tag: '⚽ ' + TX.gol, cor: cor(L), num: num(e.autor), titulo: nome(e.autor), sub: `${esc(m)} · ${g > 2 ? `${g}º gol no jogo: HAT-TRICK!` : g === 2 ? '2º gol dele no jogo' : esc(TX.golDe || 'Gol de') + ' ' + esc(time(L).nome)}${e.assistencia ? ` · ${esc(TX.assist || 'Assistência')}: ${esc(nome(e.assistencia))}` : ''}`, sigla: `${e.placar[0]} - ${e.placar[1]}` }, 5.5); if (pl) pl.classList.add('gol'); }
    else if (e.tipo === 'CARTAO') { const v = e.resultado !== 'AMARELO'; faixa({ tag: v ? '🟥 ' + TX.expulso : '🟨 ' + TX.amarelo, cor: v ? '#c22a20' : '#f2d21b', num: num(e.autor), titulo: nome(e.autor), sub: `${esc(m)} · ${esc(time(L).nome)}${e.segundoAmarelo ? ' · segundo amarelo' : ''}`, sigla: time(L).sigla }, 3.8); }
    else if (e.tipo === 'SUBSTITUICAO') faixa({ tag: '🔁 ' + TX.troca, cor: cor(L), titulo: `⬆ ${nome(e.alvo)}`, sub: `⬇ ${esc(nome(e.autor))} · ${esc(m)}`, sigla: time(L).sigla }, 3.8);
    else if (e.tipo === 'DEFESA' && e.resultado === 'DIFICIL' && Math.random() < .5) faixa({ tag: '🧤 ' + TX.defesa, cor: cor(L), num: num(e.autor), titulo: nome(e.autor), sub: esc(time(L).nome) }, 3);
    else if (e.tipo === 'PERIODO' && e.resultado === 'INTERVALO') { const d = EM ? vinheta(EM.intervalo) : 0; intv = { em: Date.now(), min: null }; const eu = intv; setTimeout(() => vivo && intv === eu && stats(EM ? EM.intervalo : 'INTERVALO', 5), d); }
    else if (e.tipo === 'PERIODO' && (e.resultado === 'FIM' || e.resultado === 'FIM90')) { const d = EM && e.resultado === 'FIM' ? vinheta(EM.fim) : 0; setTimeout(() => vivo && stats(EM && e.resultado === 'FIM' ? EM.fim : 'FIM DE JOGO', 9), d); }
  }
  function placar(min) { // o placar do canal, no canto de cima (quando a tela ainda não tem um)
    const r = o.resumo(); if (!r) return; const m = Math.max(0, Math.floor(min)), t = `${r.CASA.gols} - ${r.FORA.gols}|${m}`; if (t === plTxt) return; plTxt = t;
    pl.querySelector('strong').textContent = `${r.CASA.gols} - ${r.FORA.gols}`; pl.querySelector('time').textContent = m + "'"; setTimeout(() => pl && pl.classList.remove('gol'), 2500);
  }
  function tick(dt, min) { // min: minuto de jogo, para o painel de números a cada 15 minutos e o destaque
    if (tT > 0 && (tT -= dt) <= 0) { sair(terco); setTimeout(() => { if (vivo && tT <= 0) proxima(); }, 500); }
    if (tS > 0 && (tS -= dt) <= 0) sair(painel); if (tA > 0 && (tA -= dt) <= 0) sair(abre); if (tE > 0 && (tE -= dt) <= 0) sair(escP); if (tB > 0 && (tB -= dt) <= 0) sair(tabP);
    if (intv && min !== undefined) { if (intv.min === null) intv.min = min; else if (min !== intv.min) { const parou = Date.now() - intv.em > 2500; if (parou || Date.now() - intv.em > 5500) { intv = null; if (parou) fechaIntervalo(); } } } // a bola voltou a rolar
    if (min === undefined) return; if (pl && (tPl -= dt) <= 0) { tPl = 1; placar(min); }
    const q = Math.floor(min / 10); if (q > ultMin && min % 45 > 2 && tS <= 0 && tT <= 0) { ultMin = q; stats(`${q * 10}'`, 6, true); }
    if (depoisGol && tT <= 0 && !fila.length && tS <= 0) { depoisGol = 0; stats(TX.depois, 6, true); }
    if (min - ultDest >= 22 && tT <= 0 && tS <= 0 && min > 10) { ultDest = min; const r = o.resumo(), j = r && Object.values(r.jogadores).filter(x => x.nota).sort((a, b) => b.nota - a.nota)[0]; if (j && j.nota >= 6.8) faixa({ tag: '⭐ ' + TX.destaque, cor: cor(j.time), num: num(j.id), titulo: nome(j.id), sub: `Nota ${String(j.nota.toFixed(1)).replace('.', ',')}${j.gols ? ` · ${j.gols} gol${j.gols > 1 ? 's' : ''}` : ''}${j.assist ? ` · ${j.assist} assist.` : ''}${j.desarmes ? ` · ${j.desarmes} desarmes` : ''}${j.passes ? ` · ${j.passes} passes` : ''}`, sigla: time(j.time).sigla }, 4.5); }
  }
  function fechar() { vivo = false; clearTimeout(tVin); if (obs) obs.disconnect(); el.remove(); if (EM) palco.classList.remove('tvem', 'em-' + EM.id, 'tem-tvpl'); }
  function fechaIntervalo() { intv = null; depoisGol = 0; fila.length = 0; if (tT > 0) { tT = 0; sair(terco); } if (tS > 0) { tS = 0; sair(painel); } clearTimeout(tVin); vin.hidden = true; vin.classList.remove('on'); limpa(); } // segundo tempo: tela livre
  function limpa() { if (tE > 0) { tE = 0; sair(escP); } if (tB > 0) { tB = 0; sair(tabP); } }
  return { faixa, stats, abertura, escalacao, tabela, limpa, fechaIntervalo, evento, tick, vinheta, emissora: EM, textos: TX, fechar, el };
}
// faixa "MERCADO DA BOLA" que corre embaixo da tela, com as contratações do dia: lista = [{ nome, para, valorTxt }]
TVG.faixaMercado = lista => lista.length ? `<div class="tvg-mercado" role="marquee" aria-label="Mercado da bola"><b>MERCADO DA BOLA</b><p><span>${lista.slice(0, 14).map(x => `${esc(x.para)} anuncia <i>${esc(x.nome)}</i>${x.valorTxt ? ' · ' + esc(x.valorTxt) : ''}`).join(' &nbsp; ◆ &nbsp; ')}</span></p></div>` : '';
WF.TVG = TVG;
})(window);
