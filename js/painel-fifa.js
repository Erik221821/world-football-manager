/* PAINÉIS NO ESTILO DOS JOGOS DE FUTEBOL DE VIDEOGAME: confronto antes do jogo, escalações num campo só,
   placar grande com os autores dos gols, números em barras e o craque da partida. Só monta HTML: quem chama passa os dados. */
(function (W) {
'use strict';
const WF = W.WFM, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const dec = n => String(n).replace('.', ',');
const contraste = c => WF.Visual && WF.Visual.contraste ? WF.Visual.contraste(c) : '#fff';
const escudo = (t, tam) => WF.Visual && WF.Visual.escudo ? WF.Visual.escudo(t, tam) : `<b class="pf-sig">${esc(t.sigla)}</b>`;
const curto = n => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : p[0] || ''; };

// setor de cada posição (campo e futsal)
const SETOR = { GOL: 'GOL', ZAG: 'DEF', LAT: 'DEF', LD: 'DEF', LE: 'DEF', ALA: 'MEI', VOL: 'MEI', MEI: 'MEI', MC: 'MEI', ATA: 'ATA', PON: 'ATA', CA: 'ATA', FIX: 'DEF', ALA1: 'MEI', ALA2: 'MEI', PIV: 'ATA' };
const setor = p => SETOR[p] || SETOR[String(p || '').replace(/[^A-Z]/g, '').slice(0, 3)] || 'MEI';
/* lista: [{ pos, ger }] -> médias por setor e a geral */
function forca(lista) {
  const s = { ATA: [], MEI: [], DEF: [], GOL: [] }; lista.forEach(j => { if (j && j.ger) s[setor(j.pos)].push(j.ger); });
  const m = v => v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0, todos = [].concat(s.ATA, s.MEI, s.DEF, s.GOL);
  return { ATA: m(s.ATA), MEI: m(s.MEI), DEF: m(s.DEF.length ? s.DEF : s.GOL), GOL: m(s.GOL), OVR: m(todos) };
}
// cor que aparece no fundo escuro: uniforme preto vira cinza claro
const luz = h => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); if (!m) return .5; const n = parseInt(m[1], 16); return ((n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255; };
const visivel = c => luz(c) < .16 ? '#d9e1e8' : c;
const kitVis = k => ({ CASA: { camisa: visivel(k.CASA.camisa) }, FORA: { camisa: visivel(k.FORA.camisa) } });
const nivel = v => v >= 80 ? 'ouro' : v >= 70 ? 'prata' : 'bronze';

/* o = { A, B, kit, fA, fB (de forca), comp, estadio, clima, arbitro, formA, formB, lado (quem a pessoa controla) } */
function confronto(o) { o = Object.assign({}, o, { kit: kitVis(o.kit) });
  const lado = (t, f, L, form) => `<div class="pf-lado ${L === 'CASA' ? 'casa' : 'fora'}" style="--c:${esc(o.kit[L].camisa)}"><div class="pf-esc">${escudo(t, 84)}</div><b class="pf-nome">${esc(t.nome)}</b><small>${esc(form || '')}${o.quem && o.quem[L] ? ` · <em>${esc(o.quem[L])}</em>` : ''}</small><div class="pf-ovr ${nivel(f.OVR)}"><strong>${f.OVR || '–'}</strong><span>GER</span></div></div>`;
  const barra = (n, a, b) => { const t = a + b || 1; return `<div class="pf-cmp"><b>${a || '–'}</b><span>${n}</span><b>${b || '–'}</b><i><u style="width:${a / t * 100}%;background:${esc(o.kit.CASA.camisa)}"></u><u style="width:${b / t * 100}%;background:${esc(o.kit.FORA.camisa)}"></u></i></div>`; };
  const inf = [o.estadio && ['🏟️', o.estadio], o.clima && [/^[\p{L}\d]/u.test(o.clima) ? '🌤️' : '', o.clima], o.arbitro && ['🟨', 'Árbitro: ' + o.arbitro]].filter(Boolean);
  return `<section class="pf-confronto">${o.comp ? `<div class="pf-comp"><span>${esc(o.comp)}</span></div>` : ''}<div class="pf-times">${lado(o.A, o.fA, 'CASA', o.formA)}<div class="pf-meio"><div class="pf-vs">VS</div>${barra('Ataque', o.fA.ATA, o.fB.ATA)}${barra('Meio', o.fA.MEI, o.fB.MEI)}${barra('Defesa', o.fA.DEF, o.fB.DEF)}${o.fA.GOL || o.fB.GOL ? barra('Goleiro', o.fA.GOL, o.fB.GOL) : ''}</div>${lado(o.B, o.fB, 'FORA', o.formB)}</div>${inf.length ? `<div class="pf-inf">${inf.map(([i, t]) => `<span>${i ? `<i aria-hidden="true">${i}</i>` : ""}${esc(t)}</span>`).join('')}</div>` : ''}</section>`;
}

/* jogadores: [{ num, nome, pos, x (0..80, para o ataque), y (0..68) }]; os dois times num campo só, cada um na sua metade */
function escalacoes(o) {
  const ponto = (a, L) => { const left = L === 'CASA' ? 3 + Math.min(78, a.x) / 80 * 45 : 97 - Math.min(78, a.x) / 80 * 45, top = 7 + a.y / 68 * 86, c = a.pos === 'GOL' ? '#f2b705' : o.kit[L].camisa;
    return `<div class="pf-j" style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%"><i style="background:${esc(c)};color:${esc(contraste(c))}">${esc(a.num === undefined ? '' : a.num)}</i><span>${esc(curto(a.nome))}</span></div>`; };
  const lista = (v, L) => `<ol class="pf-lista" style="--c:${esc(o.kit[L].camisa)}">${v.map(a => `<li><i>${esc(a.num === undefined ? '' : a.num)}</i><b>${esc(a.nome)}</b><small>${esc(a.pos)}</small>${a.ger ? `<em>${a.ger}</em>` : ''}</li>`).join('')}</ol>`;
  return `<section class="pf-escalacao"><header><b>${esc(o.A.sigla || o.A.nome)}</b><span>${esc(o.formA || '')}</span><em>Escalações</em><span>${esc(o.formB || '')}</span><b>${esc(o.B.sigla || o.B.nome)}</b></header><div class="pf-campo">${o.jA.map(a => ponto(a, 'CASA')).join('')}${o.jB.map(a => ponto(a, 'FORA')).join('')}</div><div class="pf-listas">${lista(o.jA, 'CASA')}${lista(o.jB, 'FORA')}</div></section>`;
}

/* o = { A, B, kit, gA, gB, etiqueta (INTERVALO, FIM DE JOGO...), golsA/golsB: [{ nome, min, pen, contra }], extra (texto abaixo) } */
function placar(o, classe) {
  const gols = (v, L) => v.length ? `<ul class="pf-gols ${L}">${v.map(g => `<li><span aria-hidden="true">⚽</span> ${esc(g.nome)} <b>${esc(g.min)}</b>${g.pen ? ' <small>(pên.)</small>' : ''}${g.contra ? ' <small>(contra)</small>' : ''}</li>`).join('')}</ul>` : `<ul class="pf-gols ${L}"></ul>`;
  return `<div class="pf-placar ${classe || ''}"><div class="pf-etq">${esc(o.etiqueta || '')}</div><div class="pf-pl"><div class="pf-t casa" style="--c:${esc(o.kit.CASA.camisa)}">${escudo(o.A, 64)}<b>${esc(o.A.nome)}</b></div><div class="pf-g"><strong>${o.gA}</strong><i>-</i><strong>${o.gB}</strong></div><div class="pf-t fora" style="--c:${esc(o.kit.FORA.camisa)}">${escudo(o.B, 64)}<b>${esc(o.B.nome)}</b></div></div><div class="pf-autores">${gols(o.golsA || [], 'casa')}${gols(o.golsB || [], 'fora')}</div>${o.extra ? `<p class="pf-extra">${o.extra}</p>` : ''}</div>`;
}

/* linhas: [[nome, a, b, sufixo]] */
function barras(linhas, kit, titulo) { kit = kitVis(kit);
  return `<section class="pf-numeros">${titulo ? `<h3>${esc(titulo)}</h3>` : ''}${linhas.map(([n, a, b, s]) => { a = +a || 0; b = +b || 0; const t = a + b || 1, ga = a > b, gb = b > a;
    return `<div class="pf-l"><b class="${ga ? 'mais' : ''}">${dec(a)}${s || ''}</b><span>${esc(n)}</span><b class="${gb ? 'mais' : ''}">${dec(b)}${s || ''}</b><i><u style="width:${(a / t * 100).toFixed(1)}%;background:${esc(kit.CASA.camisa)}"></u><u style="width:${(b / t * 100).toFixed(1)}%;background:${esc(kit.FORA.camisa)}"></u></i></div>`; }).join('')}</section>`;
}
/* linhas a partir do resumo do motor do campo */
const linhasResumo = r => [['Posse de bola', r.CASA.posse, r.FORA.posse, '%'], ['Finalizações', r.CASA.finalizacoes, r.FORA.finalizacoes], ['No alvo', r.CASA.noAlvo, r.FORA.noAlvo], ['Gols esperados (xG)', +r.CASA.xg.toFixed(2), +r.FORA.xg.toFixed(2)], ['Passes', r.CASA.passes, r.FORA.passes], ['Desarmes', r.CASA.desarmes, r.FORA.desarmes], ['Faltas', r.CASA.faltas, r.FORA.faltas], ['Escanteios', r.CASA.escanteios, r.FORA.escanteios], ['Impedimentos', r.CASA.impedimentos, r.FORA.impedimentos], ['Cartões amarelos', r.CASA.amarelos, r.FORA.amarelos], ['Cartões vermelhos', r.CASA.vermelhos, r.FORA.vermelhos]];

/* notas: [{ nome, nota, lado, gols, assist, pos, num }] -> craque da partida e as melhores notas de cada time */
function notas(lista, kit, o) { kit = kitVis(kit);
  o = o || {}; const v = lista.filter(j => j.nota).sort((a, b) => b.nota - a.nota); if (!v.length) return '';
  const c = v[0], cor = kit[c.lado].camisa, tag = n => `<b class="pf-n ${n >= 8 ? 'alta' : n >= 7 ? 'boa' : n < 6 ? 'baixa' : ''}">${dec(n.toFixed(1))}</b>`;
  const col = L => v.filter(j => j.lado === L).slice(0, o.quantos || 5).map(j => `<li>${tag(j.nota)}<span>${esc(j.nome)}</span>${'⚽'.repeat(j.gols || 0)}${j.assist ? '<small>👟</small>'.repeat(j.assist) : ''}</li>`).join('');
  return `<section class="pf-notas"><div class="pf-craque" style="--c:${esc(cor)};--t:${esc(contraste(cor))}"><small>${esc(o.rotulo || 'Craque da partida')}</small><div class="pf-cn">${esc(c.num === undefined ? '' : c.num)}</div><b>${esc(c.nome)}</b><span>${esc(c.time || '')}</span><strong>${dec(c.nota.toFixed(1))}</strong><em>${[c.gols ? `${c.gols} gol${c.gols > 1 ? 's' : ''}` : '', c.assist ? `${c.assist} assistência${c.assist > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')}</em></div><div class="pf-cols"><div><h4 style="--c:${esc(kit.CASA.camisa)}">${esc(o.nA || 'Casa')}</h4><ol>${col('CASA')}</ol></div><div><h4 style="--c:${esc(kit.FORA.camisa)}">${esc(o.nB || 'Fora')}</h4><ol>${col('FORA')}</ol></div></div></section>`;
}

/* abas: botões [data-pfa] mostram o bloco [data-pfa-c] de mesmo nome */
function abas(raiz) {
  const bs = [...raiz.querySelectorAll('[data-pfa]')], cs = [...raiz.querySelectorAll('[data-pfa-c]')];
  const vai = k => { bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.pfa === k)); cs.forEach(c => { c.hidden = c.dataset.pfaC !== k; }); };
  bs.forEach(b => b.onclick = () => vai(b.dataset.pfa)); return vai;
}

// ---------- ligação com a partida do campo (arcade.js) ----------
const doCampo = (T, L) => T.campo.map(a => ({ id: a.id, num: a.j.num, nome: a.j.nome, pos: a.slot[0], x: a.slot[1], y: a.slot[2], ger: WF.Motor.geral(a.j) }));
function golsDe(r, L, nome, minuto) { return r.gols.filter(g => g.time === L).map(g => ({ nome: nome(g.autor), min: minuto(g), pen: g.penalti, contra: g.contra })); }
function notasDe(r, nome, numDe, A, B) { return Object.values(r.jogadores).map(j => ({ nome: nome(j.id), nota: j.nota, lado: j.time, gols: j.gols, assist: j.assist, num: numDe ? numDe(j.id) : '', time: (j.time === 'CASA' ? A : B).nome })); }

// ---------- menu inicial em blocos (hub) ----------
const ICONES = { continuar: '▶️', seguirEu: '⭐', seguirCopa: '🌍', trazer: '📦', nova: '🏆', jogador: '⭐', copa: '🌍', rede: '📱', rapido: '⚡', desafios: '🎯', pelada: '🏟️', mundo: '🌎', futsal: '🥅', penaltis: '🥅', importar: '📥', carregar: '📂', opcoes: '⚙️', testes: '🧪' };
const SELO = { carregar: 'Meus saves', continuar: 'Continuar', seguirEu: 'Continuar', seguirCopa: 'Continuar', nova: 'Carreira', jogador: 'Carreira', copa: 'Torneio', rede: 'Com amigos', rapido: 'Jogar agora', desafios: 'Desafio', pelada: 'Várzea', mundo: 'Explorar', futsal: 'Quadra', penaltis: 'Marca da cal' };
function hub(nav) {
  if (!nav) return; nav.classList.add('hub-grade'); const bs = [...nav.querySelectorAll('button[data-a]')];
  bs.forEach(b => { const a = b.dataset.a, t = b.querySelector('b'); if (t) t.textContent = t.textContent.replace(/^[^\p{L}\d]+/u, ''); b.classList.add('tile', 't-' + a); if (/importar|opcoes|testes|trazer/.test(a)) b.classList.add('t-mini');
    b.insertAdjacentHTML('afterbegin', `<i class="ic" aria-hidden="true">${ICONES[a] || '⚽'}</i>${SELO[a] ? `<em class="selo">${SELO[a]}</em>` : ''}`); });
  const h = bs.find(b => b.classList.contains('forte')) || bs[0]; if (h) { h.classList.add('t-hero'); nav.insertBefore(h, nav.firstChild); }
  bs.filter(b => b !== h && b.classList.contains('forte')).forEach(b => b.classList.add('t-largo'));
}

WF.PF = { hub, forca, setor, confronto, escalacoes, placar, barras, linhasResumo, notas, abas, doCampo, golsDe, notasDe, esc };
})(window);
