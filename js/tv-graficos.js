/* GRAFISMO DA TRANSMISSÃO: as artes que aparecem na TV durante o jogo, como nas transmissões de hoje.
   Abertura com escalações e informações do jogo, faixa inferior do jogador (gol, cartão, substituição, destaque),
   painel de estatísticas de tempos em tempos e no intervalo. Só desenha: quem chama passa os dados. */
(function (W) {
'use strict';
const WF = W.WFM, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const contraste = c => WF.Visual && WF.Visual.contraste ? WF.Visual.contraste(c) : '#fff';

/* o = { A, B (times), kit, cfg, nome(id), num(id), minuto(e), resumo(), comp, clima, estadio, form: { CASA, FORA } } */
function TVG(palco, o) {
  const el = document.createElement('div'); el.className = 'tvg'; el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="tvg-terco" hidden></div><div class="tvg-stats" hidden></div><div class="tvg-abre" hidden></div>'; palco.appendChild(el);
  const terco = el.children[0], painel = el.children[1], abre = el.children[2], fila = [];
  let tT = 0, tS = 0, tA = 0, ultMin = 0, ultDest = 0, vivo = true, depoisGol = 0;
  const cor = L => o.kit[L].camisa, time = L => L === 'CASA' ? o.A : o.B, nome = id => o.nome(id) || '', num = id => o.num ? o.num(id) : '';
  const entrar = (n, html, seg) => { n.innerHTML = html; n.hidden = false; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on'); return seg; };
  const sair = n => { n.classList.remove('on'); setTimeout(() => { if (vivo && !n.classList.contains('on')) n.hidden = true; }, 450); };
  function faixa(x, seg) { fila.push([x, seg || 4.6]); if (tT <= 0) proxima(); }
  function proxima() { const p = fila.shift(); if (!p) return; const [x, seg] = p, c = x.cor || '#1f6fd1';
    tT = entrar(terco, `<div class="tg-tag" style="background:${esc(c)};color:${contraste(c)}">${esc(x.tag)}</div>${x.num !== undefined && x.num !== '' ? `<div class="tg-num" style="--c:${esc(c)}">${esc(x.num)}</div>` : ''}<div class="tg-txt"><b>${esc(x.titulo)}</b><span>${x.sub || ''}</span></div>${x.sigla ? `<div class="tg-sig" style="background:${esc(c)};color:${contraste(c)}">${esc(x.sigla)}</div>` : ''}`, seg); }
  function stats(titulo, seg, curto) { // curto: só posse, finalizações e no alvo, no canto
    const r = o.resumo(); if (!r) return; if (tA > 0) { tA = 0; sair(abre); } const linhas = [['Posse de bola', r.CASA.posse, r.FORA.posse, '%'], ['Finalizações', r.CASA.finalizacoes, r.FORA.finalizacoes], ['No alvo', r.CASA.noAlvo, r.FORA.noAlvo], ['Passes', r.CASA.passes, r.FORA.passes], ['Desarmes', r.CASA.desarmes, r.FORA.desarmes], ['Faltas', r.CASA.faltas, r.FORA.faltas], ['Cartões', r.CASA.amarelos + r.CASA.vermelhos, r.FORA.amarelos + r.FORA.vermelhos]].slice(0, curto ? 3 : 99); painel.classList.toggle('curto', !!curto);
    const best = Object.values(r.jogadores || {}).filter(j => j.nota).sort((a, b) => b.nota - a.nota)[0];
    tS = entrar(painel, `<header><span style="background:${esc(cor('CASA'))}"></span><b>${esc(o.A.sigla || o.A.nome)}</b><em>${esc(titulo)}</em><b>${esc(o.B.sigla || o.B.nome)}</b><span style="background:${esc(cor('FORA'))}"></span></header>${linhas.map(([n, a, b, s]) => { a = Math.round(a || 0); b = Math.round(b || 0); const t = a + b || 1; return `<div class="ts-l"><b>${a}${s || ''}</b><div class="ts-b"><i style="width:${a / t * 100}%;background:${esc(cor('CASA'))}"></i><i style="width:${b / t * 100}%;background:${esc(cor('FORA'))}"></i></div><b>${b}${s || ''}</b><small>${n}</small></div>`; }).join('')}${best && !curto ? `<footer>⭐ Destaque: <b>${esc(nome(best.id))}</b> · nota ${String(best.nota.toFixed(1)).replace('.', ',')}</footer>` : ''}`, seg || 6);
  }
  function abertura() {
    const E = WF.Visual && WF.Visual.escudo ? t => WF.Visual.escudo(t, 46) : () => '', inf = [o.estadio && '🏟️ ' + o.estadio, o.clima && '🌤️ ' + o.clima, o.cfg && o.cfg.arbitro && o.cfg.arbitro.nome && '🟨 Árbitro: ' + o.cfg.arbitro.nome].filter(Boolean);
    tA = entrar(abre, `${o.comp ? `<div class="ta-comp">${esc(o.comp)}</div>` : ''}<div class="ta-times"><div>${E(o.A)}<b>${esc(o.A.nome)}</b><small>${esc((o.form || {}).CASA || '')}</small></div><span>x</span><div>${E(o.B)}<b>${esc(o.B.nome)}</b><small>${esc((o.form || {}).FORA || '')}</small></div></div>${inf.length ? `<div class="ta-inf">${inf.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}`, 5.5);
  }
  function evento(e) {
    const L = e.time, m = o.minuto ? o.minuto(e) : ''; if (!L && e.tipo !== 'PERIODO') return;
    if (e.tipo === 'GOL') { depoisGol = 1; const r = o.resumo(), j = r && r.jogadores[e.autor], g = j ? j.gols : 1; faixa({ tag: '⚽ GOL', cor: cor(L), num: num(e.autor), titulo: nome(e.autor), sub: `${esc(m)} · ${g > 2 ? `${g}º gol no jogo: HAT-TRICK!` : g === 2 ? '2º gol dele no jogo' : 'Gol de ' + esc(time(L).nome)}${e.assistencia ? ` · Assistência: ${esc(nome(e.assistencia))}` : ''}`, sigla: `${e.placar[0]} - ${e.placar[1]}` }, 5.5); }
    else if (e.tipo === 'CARTAO') { const v = e.resultado !== 'AMARELO'; faixa({ tag: v ? '🟥 EXPULSO' : '🟨 AMARELO', cor: v ? '#c22a20' : '#f2d21b', num: num(e.autor), titulo: nome(e.autor), sub: `${esc(m)} · ${esc(time(L).nome)}${e.segundoAmarelo ? ' · segundo amarelo' : ''}`, sigla: time(L).sigla }, 3.8); }
    else if (e.tipo === 'SUBSTITUICAO') faixa({ tag: '🔁 TROCA', cor: cor(L), titulo: `⬆ ${nome(e.alvo)}`, sub: `⬇ ${esc(nome(e.autor))} · ${esc(m)}`, sigla: time(L).sigla }, 3.8);
    else if (e.tipo === 'DEFESA' && e.resultado === 'DIFICIL' && Math.random() < .5) faixa({ tag: '🧤 DEFESAÇA', cor: cor(L), num: num(e.autor), titulo: nome(e.autor), sub: esc(time(L).nome) }, 3);
    else if (e.tipo === 'PERIODO' && e.resultado === 'INTERVALO') stats('INTERVALO', 7);
    else if (e.tipo === 'PERIODO' && (e.resultado === 'FIM' || e.resultado === 'FIM90')) stats('FIM DE JOGO', 8);
  }
  function tick(dt, min) { // min: minuto de jogo, para o painel de números a cada 15 minutos e o destaque
    if (tT > 0 && (tT -= dt) <= 0) { sair(terco); setTimeout(() => { if (vivo && tT <= 0) proxima(); }, 500); }
    if (tS > 0 && (tS -= dt) <= 0) sair(painel); if (tA > 0 && (tA -= dt) <= 0) sair(abre);
    if (min === undefined) return; const q = Math.floor(min / 10); if (q > ultMin && min % 45 > 2 && tS <= 0 && tT <= 0) { ultMin = q; stats(`${q * 10}'`, 6, true); }
    if (depoisGol && tT <= 0 && !fila.length && tS <= 0) { depoisGol = 0; stats('DEPOIS DO GOL', 6, true); }
    if (min - ultDest >= 22 && tT <= 0 && tS <= 0 && min > 10) { ultDest = min; const r = o.resumo(), j = r && Object.values(r.jogadores).filter(x => x.nota).sort((a, b) => b.nota - a.nota)[0]; if (j && j.nota >= 6.8) faixa({ tag: '⭐ DESTAQUE', cor: cor(j.time), num: num(j.id), titulo: nome(j.id), sub: `Nota ${String(j.nota.toFixed(1)).replace('.', ',')}${j.gols ? ` · ${j.gols} gol${j.gols > 1 ? 's' : ''}` : ''}${j.assist ? ` · ${j.assist} assist.` : ''}${j.desarmes ? ` · ${j.desarmes} desarmes` : ''}${j.passes ? ` · ${j.passes} passes` : ''}`, sigla: time(j.time).sigla }, 4.5); }
  }
  return { faixa, stats, abertura, evento, tick, fechar() { vivo = false; el.remove(); }, el };
}
WF.TVG = TVG;
})(window);
