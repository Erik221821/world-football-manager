/* RETRATOS: desenho do rosto de cada jogador (inventado a partir do nome, sem copiar ninguém), cartinha completa e fotos que a pessoa colocar.
   As fotos são lidas do próprio aparelho, ficam só neste navegador e nunca saem dele. */
(function (W) {
'use strict';
const { Motor: M, Visual: V, Dados: D, Carreira: K } = W.WFM, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const tom = (h, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
let serie = 0; const FOTOS = {}, chave = n => String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/* cabelos: cada um desenha sobre a cabeça centrada em 60,52 */
const CAB = [
  c => `<path d="M35 50c-4-30 14-37 25-37s30 6 25 37c-2-13-5-18-10-21-9 4-22 4-31 0-4 4-7 9-9 21z" fill="${c}"/>`, // curto
  c => `<path d="M34 46c-2-26 10-34 26-34s28 8 26 34c-3-9-5-14-8-16-12-3-25-3-36 0-3 3-6 8-8 16z" fill="${c}" opacity=".8"/>`, // raspado
  c => `<path d="M33 48c-6-30 8-40 22-39 18-6 36 8 31 39-1-10-4-17-8-19-6 3-14 1-20-5-5 7-14 9-20 8-2 4-4 8-5 16z" fill="${c}"/>`, // topete
  c => `<g fill="${c}"><circle cx="60" cy="27" r="21"/><circle cx="41" cy="33" r="12"/><circle cx="79" cy="33" r="12"/><circle cx="36" cy="44" r="7"/><circle cx="84" cy="44" r="7"/></g>`, // crespo alto
  c => `<path d="M34 49c-2-12-1-24 6-30l3 6 4-11 5 8 6-11 5 10 7-9 4 11 6-7c5 8 7 20 6 33-3-9-5-15-9-18-11 3-24 3-34 0-4 3-7 9-9 18z" fill="${c}"/>`, // espetado
  c => `<path d="M32 78c-7-30-6-66 28-66s35 36 28 66c-4-4-5-18-5-32-3-8-5-13-9-15-9 3-19 3-28 0-4 2-6 7-9 15 0 14-1 28-5 32z" fill="${c}"/>`, // comprido
  c => `<path d="M50 12c7-5 15-4 21 1l2 18c-8 2-17 2-25 0z" fill="${c}"/><path d="M35 48c-1-9 2-17 12-20l26 0c10 3 13 11 12 20-3-8-5-12-9-14H44c-4 2-6 6-9 14z" fill="${c}" opacity=".45"/>`, // moicano
  c => `<path d="M34 48c-3-28 12-36 26-36s29 8 26 36c-3-9-5-14-9-17l-34 0c-4 3-6 8-9 17z" fill="${c}"/><g stroke="${c}" stroke-width="5" stroke-linecap="round"><path d="M36 34l-5 30M44 28l-4 12M84 34l5 30M76 28l4 12"/></g>` // tranças
];
function retrato(j, cor, cor2, classe) { // cada nome dá sempre o mesmo rosto
  const f = FOTOS[chave(j.nome)]; if (f) return `<img class="retrato foto ${classe || ''}" src="${f}" alt="">`;
  const h = M.hash(j.nome, 'rosto'), n = k => (h >>> k) % 97, pele = V.PELE[j.pele || 0], som = tom(pele, .82), luz = tom(pele, 1.1), ve = (j.idade || 25) >= 34, cabO = V.CABELO[j.cabelo || 0], cab = ve && n(3) < 40 ? '#8b8f94' : cabO, esc2 = (j.pele || 0) >= 3, est = (j.eu ? (j.cabelo || 0) * 2 : 0) + (esc2 ? [0, 1, 3, 6, 7, 1, 3, 0] : [0, 2, 4, 1, 5, 2, 0, 4])[n(5) % 8], cc = CAB[est % 8], lar = 24 + n(7) % 4, id = 'rt' + (++serie), c = /^#[0-9a-f]{6}$/i.test(cor || '') ? cor : '#56616e', c2 = /^#[0-9a-f]{6}$/i.test(cor2 || '') ? cor2 : '#ffffff', barba = (j.idade || 25) < 20 ? 0 : n(11) % 5, olho = ['#3a2413', '#23160d', '#4a3a1c', '#35566b'][esc2 ? n(2) % 2 : n(2) % 4], riso = n(13) % 3;
  return `<svg class="retrato ${classe || ''}" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${luz}"/><stop offset=".55" stop-color="${pele}"/><stop offset="1" stop-color="${som}"/></linearGradient><linearGradient id="${id}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tom(c, 1.18)}"/><stop offset="1" stop-color="${tom(c, .68)}"/></linearGradient></defs>
  ${est % 8 === 5 ? cc(tom(cab, .8)) : ''}<path d="M8 122c1-27 13-34 33-38h38c20 4 32 11 33 38z" fill="url(#${id}k)"/><path d="M8 122c1-15 5-23 13-29l8 29zM112 122c-1-15-5-23-13-29l-8 29z" fill="${c2}" opacity=".8"/><path d="M47 70h26v16c-7 9-19 9-26 0z" fill="${som}"/><path d="M42 84c5 13 31 13 36 0l5 2c-6 18-40 18-46 0z" fill="${c2}"/>
  <ellipse cx="${60 - lar - .5}" cy="54" rx="4.5" ry="7" fill="${som}"/><ellipse cx="${60 + lar + .5}" cy="54" rx="4.5" ry="7" fill="${som}"/><path d="M${60 - lar} 44c0-20 10-27 24-27s24 7 ${lar} 27c1 17-4 29-${lar - 12} 35-5 4-13 4-18 0-9-6-14-18-${lar - 7}-35z" fill="url(#${id})"/>
  ${barba === 1 ? `<path d="M${61 - lar} 56c2 16 7 23 13 27 6 3 14 3 20 0 6-4 11-11 ${lar - 11} -27-3 8-6 11-9 12-8-3-18-3-24 0-4-1-7-5-9-12z" fill="${cab}" opacity=".85"/>` : barba === 2 ? `<path d="M51 69c5-4 13-4 18 0 2 5 0 10-3 12-4 2-8 2-12 0-3-2-5-7-3-12z" fill="${cab}" opacity=".75"/>` : barba === 3 ? `<path d="M${62 - lar} 58c2 14 7 20 12 24 6 3 15 3 21 0 5-4 10-10 12-24l-4 6c-9 8-29 8-37 0z" fill="${cab}" opacity=".24"/>` : ''}
  <path d="M42 46q7-5 13-1M65 45q6-4 13 1" stroke="${tom(cabO, .8)}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="49" cy="52.500" rx="5" ry="3.400" fill="#fff"/><ellipse cx="71" cy="52.500" rx="5" ry="3.400" fill="#fff"/><circle cx="49.500" cy="52.600" r="2.500" fill="${olho}"/><circle cx="70.500" cy="52.600" r="2.500" fill="${olho}"/><circle cx="50.300" cy="51.800" r=".8" fill="#fff"/><circle cx="71.300" cy="51.800" r=".8" fill="#fff"/>
  <path d="M60 53c-1 5-5 9-3 11 2 1 4 1 6 0" stroke="${tom(pele, .66)}" stroke-width="1.700" fill="none" stroke-linecap="round"/>${riso ? `<path d="M51 70.500q9 ${riso === 2 ? 8 : 5} 18 0" fill="${riso === 2 ? '#fff' : 'none'}" stroke="#7c3630" stroke-width="2" stroke-linejoin="round"/>` : '<path d="M52 72h16" stroke="#7c3630" stroke-width="2.200" stroke-linecap="round"/>'}${ve ? `<path d="M41 58l4 2M79 58l-4 2M47 39h26" stroke="${som}" stroke-width="1.300"/>` : ''}
  ${est % 8 === 5 ? `<path d="M35 46c0-24 10-32 25-32s25 8 25 32c-3-8-5-13-9-15-9 3-23 3-32 0-4 2-6 7-9 15z" fill="${cab}"/>` : cc(cab)}</svg>`;
}
const estrelas = (n, t) => `<span class="est5" role="img" aria-label="${t}: ${n} de 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
const ATR = { GOL: [['REF', 'ref'], ['POS', 'pos'], ['AÉR', 'aer'], ['PAS', 'pas'], ['PEN', 'pen'], ['FÍS', 'for', 'res']], X: [['RIT', 'vel'], ['FIN', 'fin', 'fri'], ['PAS', 'pas', 'vis', 'cru'], ['DRI', 'dri'], ['DEF', 'des', 'pos'], ['FÍS', 'for', 'res']] };
const classe = g => g >= 86 ? 'elite' : g >= 78 ? 'ouro' : g >= 66 ? 'prata' : 'bronze';
function carta(j, t, extra) {
  const g = M.geral(j), ou = M.posicoesDe(j).filter(p => p !== K.funcaoCurta(j)), hb = M.habilidadesDe(j), gk = j.pos === 'GOL';
  return `<div class="carta ${classe(g)}"><div class="carta-in"><div class="carta-topo"><div class="carta-lado"><b>${g}</b><span title="${esc(K.funcao(j))}">${K.funcaoCurta(j)}</span>${ou.length ? `<em title="Também joga de ${ou.map(p => M.POSICOES[p][0].toLowerCase()).join(', ')}">${ou.join(' ')}</em>` : ''}${t ? V.escudo(t, 24) : ''}</div>${retrato(j, t ? t.cor : '', t ? t.cor2 : '')}</div><strong>${esc(j.nome)}</strong><div class="carta-attr">${ATR[gk ? 'GOL' : 'X'].map(([n, ...k]) => `<span><b>${Math.round(k.reduce((s, a) => s + j.attr[a], 0) / k.length)}</b>${n}</span>`).join('')}</div><div class="carta-est"><span><small>Finta</small>${estrelas(M.finta(j), 'Estrelas de finta')}</span><span><small>Perna ruim</small>${estrelas(M.pernaRuim(j), 'Perna ruim')}</span></div><div class="carta-bom" title="Habilidades">${hb.map(x => `<i class="${x.ouro ? 'hab-ouro' : ''}" title="${esc(x.nome)}" aria-label="${esc(x.nome)}" role="img">${x.ico}</i>`).join('')}</div>${extra ? `<small class="carta-extra">${extra}</small>` : ''}</div></div>`;
}
const pe = (j, K2) => M.canhoto(j, K.prefere ? K.prefere(j) : '') ? 'Canhoto' : 'Destro';
const funcoes = j => M.funcoesDe(j).map(f => `<i class="tag fun${f.n}" title="${esc(f.txt)}">${f.ico} ${esc(f.nome)} ${f.n === 2 ? '++' : '+'}</i>`).join(' '), habilidades = j => M.habilidadesDe(j).map(h => `<i class="tag hab ${h.ouro ? 'hab-ouro' : ''}" title="${esc(h.txt)}">${h.ico} ${esc(h.nome)}</i>`).join(' ') || '<small class="fraco">nenhuma ainda</small>';
function talento(j) { // bloco completo para a ficha
  const q = M.qualidades(j), ou = M.posicoesDe(j).slice(1), f = M.finta(j);
  return `<div class="talento"><p><span>Posições</span><b>${esc(K.funcao(j))}</b>${ou.map(p => ` <i class="tag">${esc(M.POSICOES[p][0])}</i>`).join('') || ' <small class="fraco">só esta</small>'}</p><p><span>Funções</span>${funcoes(j)}</p><p><span>Habilidades</span>${habilidades(j)}</p><p><span>Pé bom</span><b>${pe(j)}</b></p><p><span>Finta</span>${estrelas(f, 'Finta')} <small>${M.FINTAS.slice(0, f <= 2 ? 1 : f).join(', ')}</small></p><p><span>Perna ruim</span>${estrelas(M.pernaRuim(j), 'Perna ruim')}</p><p><span>É bom em</span>${q.bons.map(x => `<i class="tag bom">${x.ico} ${x.txt} ${x.n}</i>`).join(' ')}</p>${q.ruim ? `<p><span>Precisa melhorar</span><i class="tag ruim">${q.ruim.ico} ${q.ruim.txt} ${q.ruim.n}</i></p>` : ''}</div>`;
}
// ---------- fotos da pessoa ----------
const BANCO = 'wfm_fotos', CASA = 'img'; let bd = null; const abrir = () => bd || (bd = new Promise((ok, no) => { if (!W.indexedDB) return no(new Error('sem banco')); const r = W.indexedDB.open(BANCO, 1); r.onupgradeneeded = () => r.result.createObjectStore(CASA); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const bom = v => typeof v === 'string' && /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 400000, usar = async fn => { const b = await abrir(); return new Promise((ok, no) => { const t = b.transaction(CASA, 'readwrite'); fn(t.objectStore(CASA)); t.oncomplete = ok; t.onerror = () => no(t.error); }); };
async function reduzir(f) { // recorta um quadrado de 200 px, dando preferência à parte de cima, onde fica o rosto
  const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }), i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const l = Math.min(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(i, (i.naturalWidth - l) / 2, (i.naturalHeight - l) * .12, l, l, 0, 0, 200, 200); const p = c.toDataURL('image/webp', .85); return /^data:image\/webp/.test(p) ? p : c.toDataURL('image/png');
}
W.WFM.Retrato = {
  svg: retrato, funcoes, habilidades, carta, classe, estrelas, talento, pe, tem: n => !!FOTOS[chave(n)], total: () => Object.keys(FOTOS).length,
  async carregar() { try { const b = await abrir(); await new Promise((ok, no) => { const r = b.transaction(CASA).objectStore(CASA).openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(); if (bom(c.value)) FOTOS[c.key] = c.value; c.continue(); }; r.onerror = () => no(r.error); }); } catch (e) { /* ficam os desenhos */ } },
  async guardar(nome, arquivo) { const d = await reduzir(arquivo), k = chave(nome); if (!bom(d) || !k) return false; FOTOS[k] = d; try { await usar(s => s.put(d, k)); } catch (e) { /* vale só até fechar */ } return true; },
  async importar(arquivos, nomes) { // "neymar.png" vira a foto do Neymar
    const ks = new Map(nomes.map(n => [chave(n), n])), certos = [], sobra = []; for (const f of arquivos) { const k = chave(f.name.replace(/\.[a-z0-9]{2,4}$/i, '')), n = ks.get(k) || [...ks].filter(([x]) => x.split(' ').length > 1 && x.endsWith(' ' + k)).map(x => x[1])[0]; try { if (n && await W.WFM.Retrato.guardar(n, f)) certos.push(n); else sobra.push(f.name); } catch (e) { sobra.push(f.name); } } return { certos, sobra };
  },
  async tirar(nome) { if (nome) delete FOTOS[chave(nome)]; else for (const k in FOTOS) delete FOTOS[k]; try { await usar(s => nome ? s.delete(chave(nome)) : s.clear()); } catch (e) { /* nada guardado */ } }
};
})(window);
