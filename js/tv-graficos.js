/* GRAFISMO DA TRANSMISSÃO: as artes que aparecem na TV durante o jogo, como nas transmissões de hoje.
   Abertura com escalações e informações do jogo, faixa inferior do jogador (gol, cartão, substituição, destaque),
   painel de estatísticas de tempos em tempos e no intervalo. Só desenha: quem chama passa os dados.
   Cada emissora (inventada, ver transmissao.js) tem placar, logotipo de canto, tarja de AO VIVO e vinhetas próprias. */
(function (W) {
'use strict';
const WF = W.WFM, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const contraste = c => WF.Visual && WF.Visual.contraste ? WF.Visual.contraste(c) : '#fff';
const calmo = () => W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* o = { A, B (times), kit, cfg, nome(id), num(id), minuto(e), resumo(), comp, clima, estadio, form: { CASA, FORA } } */
function TVG(palco, o) {
  const EM = WF.Transmissao ? WF.Transmissao.escolher(o.cfg) : null, temPlacar = !!palco.querySelector('.tv-placar');
  const el = document.createElement('div'); el.className = 'tvg' + (EM ? ' tvem em-' + EM.id : ''); el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="tvg-terco" hidden></div><div class="tvg-stats" hidden></div><div class="tvg-abre" hidden></div><div class="tvg-vin" hidden></div>'; palco.appendChild(el);
  const terco = el.children[0], painel = el.children[1], abre = el.children[2], vin = el.children[3], fila = [];
  let tT = 0, tS = 0, tA = 0, ultMin = 0, ultDest = 0, vivo = true, depoisGol = 0, tPl = 0, plTxt = '', obs = null;
  const cor = L => o.kit[L].camisa, time = L => L === 'CASA' ? o.A : o.B, nome = id => o.nome(id) || '', num = id => o.num ? o.num(id) : '';
  const entrar = (n, html, seg) => { n.innerHTML = html; n.hidden = false; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on'); return seg; };
  const sair = n => { n.classList.remove('on'); setTimeout(() => { if (vivo && !n.classList.contains('on')) n.hidden = true; }, 450); };
  // ---------- a cara da emissora: cores, logotipo no canto, placar e replay ----------
  let pl = null;
  if (EM) {
    for (const [k, v] of [['--em-a', EM.a], ['--em-b', EM.b], ['--em-c', EM.c], ['--em-at', contraste(EM.a)], ['--em-bt', contraste(EM.b)]]) { el.style.setProperty(k, v); palco.style.setProperty(k, v); }
    palco.classList.add('tvem', 'em-' + EM.id); palco.querySelectorAll('.selo-tv').forEach(x => x.remove()); // o selo antigo dá lugar ao logotipo do canal
    el.insertAdjacentHTML('beforeend', `<div class="tvg-bug" aria-label="Transmissão: ${esc(EM.nome)}">${EM.logo(30)}<span class="tvg-vivo"><i></i>${esc(EM.vivo)}</span></div>`);
    if (!temPlacar) { el.insertAdjacentHTML('beforeend', `<div class="tv-placar tvg-pl" aria-hidden="true"><i style="background:${esc(cor('CASA'))}"></i><b>${esc(o.A.sigla)}</b><strong>0 - 0</strong><b>${esc(o.B.sigla)}</b><i style="background:${esc(cor('FORA'))}"></i><time>0'</time></div>`); pl = el.querySelector('.tvg-pl'); palco.classList.add('tem-tvpl'); }
    if (W.MutationObserver) { // quando a tela de replay aparece, entra a vinheta do canal
      obs = new MutationObserver(ms => { for (const m of ms) { const r = m.target; if (m.attributeName !== 'hidden' || r.hidden || !r.matches('.replay,.arc-replay')) continue; if (r.classList.contains('replay')) r.textContent = EM.replay; else if (r.firstChild && r.firstChild.nodeType === 3) r.firstChild.nodeValue = EM.replay + ' '; vinheta(EM.replay, true); } });
      obs.observe(palco, { attributes: true, attributeFilter: ['hidden'], subtree: true }); if (palco.parentNode) obs.observe(palco.parentNode, { attributes: true, attributeFilter: ['hidden'], subtree: true });
    }
  }
  let tVin = 0;
  function vinheta(txt, curta) { // a vinheta: faixas nas cores do canal cruzam a tela com o logotipo no meio
    if (!EM || calmo()) return 0; clearTimeout(tVin); vin.hidden = false; vin.className = 'tvg-vin' + (curta ? ' curta' : ''); vin.innerHTML = `<i></i><i></i><i></i><div class="tv-vl">${EM.logo(curta ? 46 : 64)}${txt ? `<b>${esc(txt)}</b>` : ''}</div>`; void vin.offsetWidth; vin.classList.add('on');
    tVin = setTimeout(() => { if (vivo) { vin.hidden = true; vin.classList.remove('on'); } }, curta ? 1100 : 2000); return curta ? 700 : 1500;
  }
  function faixa(x, seg) { fila.push([x, seg || 4.6]); if (tT <= 0) proxima(); }
  function proxima() { const p = fila.shift(); if (!p) return; const [x, seg] = p, c = x.cor || '#1f6fd1';
    tT = entrar(terco, `<div class="tg-tag" style="background:${esc(c)};color:${contraste(c)}">${esc(x.tag)}</div>${x.num !== undefined && x.num !== '' ? `<div class="tg-num" style="--c:${esc(c)}">${esc(x.num)}</div>` : ''}<div class="tg-txt"><b>${esc(x.titulo)}</b><span>${x.sub || ''}</span></div>${x.sigla ? `<div class="tg-sig" style="background:${esc(c)};color:${contraste(c)}">${esc(x.sigla)}</div>` : ''}`, seg); }
  function stats(titulo, seg, curto) { // curto: só posse, finalizações e no alvo, no canto
    const r = o.resumo(); if (!r) return; if (tA > 0) { tA = 0; sair(abre); } const linhas = [['Posse de bola', r.CASA.posse, r.FORA.posse, '%'], ['Finalizações', r.CASA.finalizacoes, r.FORA.finalizacoes], ['No alvo', r.CASA.noAlvo, r.FORA.noAlvo], ['Passes', r.CASA.passes, r.FORA.passes], ['Desarmes', r.CASA.desarmes, r.FORA.desarmes], ['Faltas', r.CASA.faltas, r.FORA.faltas], ['Cartões', r.CASA.amarelos + r.CASA.vermelhos, r.FORA.amarelos + r.FORA.vermelhos]].slice(0, curto ? 3 : 99); painel.classList.toggle('curto', !!curto);
    const best = Object.values(r.jogadores || {}).filter(j => j.nota).sort((a, b) => b.nota - a.nota)[0];
    tS = entrar(painel, `${EM && !curto ? `<div class="ts-em">${EM.logo(20)}</div>` : ''}<header><span style="background:${esc(cor('CASA'))}"></span><b>${esc(o.A.sigla || o.A.nome)}</b><em>${esc(titulo)}</em><b>${esc(o.B.sigla || o.B.nome)}</b><span style="background:${esc(cor('FORA'))}"></span></header>${linhas.map(([n, a, b, s]) => { a = Math.round(a || 0); b = Math.round(b || 0); const t = a + b || 1; return `<div class="ts-l"><b>${a}${s || ''}</b><div class="ts-b"><i style="width:${a / t * 100}%;background:${esc(cor('CASA'))}"></i><i style="width:${b / t * 100}%;background:${esc(cor('FORA'))}"></i></div><b>${b}${s || ''}</b><small>${n}</small></div>`; }).join('')}${best && !curto ? `<footer>⭐ Destaque: <b>${esc(nome(best.id))}</b> · nota ${String(best.nota.toFixed(1)).replace('.', ',')}</footer>` : ''}`, seg || 6);
  }
  function abertura() {
    const E = WF.Visual && WF.Visual.escudo ? t => WF.Visual.escudo(t, 46) : () => '', inf = [o.estadio && '🏟️ ' + o.estadio, o.clima && '🌤️ ' + o.clima, o.cfg && o.cfg.arbitro && o.cfg.arbitro.nome && '🟨 Árbitro: ' + o.cfg.arbitro.nome].filter(Boolean);
    const mostra = () => { if (!vivo) return; tA = entrar(abre, `${EM ? `<div class="ta-em">${EM.logo(24)}<span>${esc(EM.slogan)}</span></div>` : ''}${o.comp ? `<div class="ta-comp">${esc(o.comp)}</div>` : ''}<div class="ta-times"><div>${E(o.A)}<b>${esc(o.A.nome)}</b><small>${esc((o.form || {}).CASA || '')}</small></div><span>x</span><div>${E(o.B)}<b>${esc(o.B.nome)}</b><small>${esc((o.form || {}).FORA || '')}</small></div></div>${inf.length ? `<div class="ta-inf">${inf.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}`, 5.5); };
    const d = EM ? vinheta(EM.vinheta) : 0; if (d) setTimeout(mostra, d); else mostra();
  }
  function evento(e) {
    const L = e.time, m = o.minuto ? o.minuto(e) : ''; if (!L && e.tipo !== 'PERIODO') return;
    if (e.tipo === 'GOL') { depoisGol = 1; tPl = 0; const r = o.resumo(), j = r && r.jogadores[e.autor], g = j ? j.gols : 1; faixa({ tag: '⚽ GOL', cor: cor(L), num: num(e.autor), titulo: nome(e.autor), sub: `${esc(m)} · ${g > 2 ? `${g}º gol no jogo: HAT-TRICK!` : g === 2 ? '2º gol dele no jogo' : 'Gol de ' + esc(time(L).nome)}${e.assistencia ? ` · Assistência: ${esc(nome(e.assistencia))}` : ''}`, sigla: `${e.placar[0]} - ${e.placar[1]}` }, 5.5); if (pl) pl.classList.add('gol'); }
    else if (e.tipo === 'CARTAO') { const v = e.resultado !== 'AMARELO'; faixa({ tag: v ? '🟥 EXPULSO' : '🟨 AMARELO', cor: v ? '#c22a20' : '#f2d21b', num: num(e.autor), titulo: nome(e.autor), sub: `${esc(m)} · ${esc(time(L).nome)}${e.segundoAmarelo ? ' · segundo amarelo' : ''}`, sigla: time(L).sigla }, 3.8); }
    else if (e.tipo === 'SUBSTITUICAO') faixa({ tag: '🔁 TROCA', cor: cor(L), titulo: `⬆ ${nome(e.alvo)}`, sub: `⬇ ${esc(nome(e.autor))} · ${esc(m)}`, sigla: time(L).sigla }, 3.8);
    else if (e.tipo === 'DEFESA' && e.resultado === 'DIFICIL' && Math.random() < .5) faixa({ tag: '🧤 DEFESAÇA', cor: cor(L), num: num(e.autor), titulo: nome(e.autor), sub: esc(time(L).nome) }, 3);
    else if (e.tipo === 'PERIODO' && e.resultado === 'INTERVALO') { const d = EM ? vinheta(EM.intervalo) : 0; setTimeout(() => vivo && stats(EM ? EM.intervalo : 'INTERVALO', 7), d); }
    else if (e.tipo === 'PERIODO' && (e.resultado === 'FIM' || e.resultado === 'FIM90')) { const d = EM && e.resultado === 'FIM' ? vinheta(EM.fim) : 0; setTimeout(() => vivo && stats(EM && e.resultado === 'FIM' ? EM.fim : 'FIM DE JOGO', 8), d); }
  }
  function placar(min) { // o placar do canal, no canto de cima (quando a tela ainda não tem um)
    const r = o.resumo(); if (!r) return; const m = Math.max(0, Math.floor(min)), t = `${r.CASA.gols} - ${r.FORA.gols}|${m}`; if (t === plTxt) return; plTxt = t;
    pl.querySelector('strong').textContent = `${r.CASA.gols} - ${r.FORA.gols}`; pl.querySelector('time').textContent = m + "'"; setTimeout(() => pl && pl.classList.remove('gol'), 2500);
  }
  function tick(dt, min) { // min: minuto de jogo, para o painel de números a cada 15 minutos e o destaque
    if (tT > 0 && (tT -= dt) <= 0) { sair(terco); setTimeout(() => { if (vivo && tT <= 0) proxima(); }, 500); }
    if (tS > 0 && (tS -= dt) <= 0) sair(painel); if (tA > 0 && (tA -= dt) <= 0) sair(abre);
    if (min === undefined) return; if (pl && (tPl -= dt) <= 0) { tPl = 1; placar(min); }
    const q = Math.floor(min / 10); if (q > ultMin && min % 45 > 2 && tS <= 0 && tT <= 0) { ultMin = q; stats(`${q * 10}'`, 6, true); }
    if (depoisGol && tT <= 0 && !fila.length && tS <= 0) { depoisGol = 0; stats('DEPOIS DO GOL', 6, true); }
    if (min - ultDest >= 22 && tT <= 0 && tS <= 0 && min > 10) { ultDest = min; const r = o.resumo(), j = r && Object.values(r.jogadores).filter(x => x.nota).sort((a, b) => b.nota - a.nota)[0]; if (j && j.nota >= 6.8) faixa({ tag: '⭐ DESTAQUE', cor: cor(j.time), num: num(j.id), titulo: nome(j.id), sub: `Nota ${String(j.nota.toFixed(1)).replace('.', ',')}${j.gols ? ` · ${j.gols} gol${j.gols > 1 ? 's' : ''}` : ''}${j.assist ? ` · ${j.assist} assist.` : ''}${j.desarmes ? ` · ${j.desarmes} desarmes` : ''}${j.passes ? ` · ${j.passes} passes` : ''}`, sigla: time(j.time).sigla }, 4.5); }
  }
  function fechar() { vivo = false; clearTimeout(tVin); if (obs) obs.disconnect(); el.remove(); if (EM) palco.classList.remove('tvem', 'em-' + EM.id, 'tem-tvpl'); }
  return { faixa, stats, abertura, evento, tick, vinheta, emissora: EM, fechar, el };
}
WF.TVG = TVG;
})(window);
