// Painéis das carreiras no estilo do modo carreira dos jogos de futebol de console:
// carta com bandeira, perfil completo, hub com blocos, barra do clube e alternância cartas/tabela.
// Só apresentação: tudo o que falta (nacionalidade, altura, peso) sai do nome do jogador, sem mexer na simulação.
(function (W) {
  const WF = W.WFM, M = WF.Motor, D = WF.Dados, K = WF.Carreira, V = WF.Visual, R = WF.Retrato;
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const C = () => WF.UI && WF.UI.C;

  // ---------- nacionalidade e bandeira ----------
  const ISO = { 'Brasil': 'BR', 'Argentina': 'AR', 'Uruguai': 'UY', 'Paraguai': 'PY', 'Chile': 'CL', 'Peru': 'PE', 'Bolívia': 'BO', 'Venezuela': 'VE', 'Colômbia': 'CO', 'Equador': 'EC', 'México': 'MX', 'Estados Unidos': 'US', 'Canadá': 'CA', 'Panamá': 'PA', 'Haiti': 'HT', 'Curaçao': 'CW', 'Costa Rica': 'CR', 'Honduras': 'HN', 'Jamaica': 'JM', 'Portugal': 'PT', 'Espanha': 'ES', 'França': 'FR', 'Alemanha': 'DE', 'Itália': 'IT', 'Holanda': 'NL', 'Bélgica': 'BE', 'Suíça': 'CH', 'Áustria': 'AT', 'Tchéquia': 'CZ', 'Croácia': 'HR', 'Sérvia': 'RS', 'Bósnia': 'BA', 'Hungria': 'HU', 'Bulgária': 'BG', 'Romênia': 'RO', 'Polônia': 'PL', 'Ucrânia': 'UA', 'Rússia': 'RU', 'Grécia': 'GR', 'Turquia': 'TR', 'Dinamarca': 'DK', 'Suécia': 'SE', 'Noruega': 'NO', 'Finlândia': 'FI', 'Escócia': 'GB', 'Inglaterra': 'GB', 'País de Gales': 'GB', 'Irlanda': 'IE', 'Azerbaijão': 'AZ', 'Marrocos': 'MA', 'Argélia': 'DZ', 'Tunísia': 'TN', 'Egito': 'EG', 'Senegal': 'SN', 'Gana': 'GH', 'Costa do Marfim': 'CI', 'Nigéria': 'NG', 'Camarões': 'CM', 'Cabo Verde': 'CV', 'RD Congo': 'CD', 'África do Sul': 'ZA', 'Japão': 'JP', 'Coreia do Sul': 'KR', 'China': 'CN', 'Austrália': 'AU', 'Nova Zelândia': 'NZ', 'Irã': 'IR', 'Iraque': 'IQ', 'Arábia Saudita': 'SA', 'Catar': 'QA', 'Emirados Árabes': 'AE', 'Jordânia': 'JO', 'Uzbequistão': 'UZ', 'Malásia': 'MY', 'Índia': 'IN', 'Tailândia': 'TH', 'Indonésia': 'ID' };
  const SUB = { 'Inglaterra': 'gbeng', 'Escócia': 'gbsct', 'País de Gales': 'gbwls' };
  // bandeira desenhada (o Windows não mostra bandeira em emoji); o emoji fica só em FUT.emoji
  const BAND = { 'Brasil': { bg: '#009c3b', d: 1 }, 'Argentina': { h: ['#74acdf', '#fff', '#74acdf'], o: [15, 10, 2.6, '#f6b40e'] }, 'Uruguai': { h: ['#fff', '#0038a8', '#fff', '#0038a8', '#fff'], k: [11, 11, '#fff'], o: [5.5, 5.5, 3, '#fcd116'] }, 'Paraguai': { h: ['#d52b1e', '#fff', '#0038a8'] }, 'Chile': { h: ['#fff', '#d52b1e'], k: [10, 10, '#0039a6'], o: [5, 5, 1.8, '#fff'] }, 'Peru': { v: ['#d91023', '#fff', '#d91023'] }, 'Bolívia': { h: ['#d52b1e', '#f9e300', '#007934'] }, 'Venezuela': { h: ['#ffcc00', '#00247d', '#cf142b'] }, 'Colômbia': { h: ['#fcd116', '#fcd116', '#003893', '#ce1126'] }, 'Equador': { h: ['#ffdd00', '#ffdd00', '#034ea2', '#ed1c24'] }, 'México': { v: ['#006847', '#fff', '#ce1126'], o: [15, 10, 2.5, '#8c6b3f'] }, 'Estados Unidos': { h: ['#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234'], k: [13, 11, '#3c3b6e'] }, 'Canadá': { v: ['#d52b1e', '#fff', '#fff', '#d52b1e'], o: [15, 10, 3, '#d52b1e'] }, 'Panamá': { h: ['#fff', '#fff'], q: ['#fff', '#d21034', '#005293', '#fff'] }, 'Haiti': { h: ['#00209f', '#d21034'] }, 'Curaçao': { h: ['#002b7f', '#002b7f', '#002b7f', '#f9e814', '#002b7f'] }, 'Costa Rica': { h: ['#002b7f', '#fff', '#ce1126', '#ce1126', '#fff', '#002b7f'] }, 'Honduras': { h: ['#0073cf', '#fff', '#0073cf'] }, 'Jamaica': { bg: '#009b3a', x: '#fed100' }, 'Portugal': { v: ['#006600', '#006600', '#ff0000', '#ff0000', '#ff0000'], o: [12, 10, 3, '#ffe000'] }, 'Espanha': { h: ['#aa151b', '#f1bf00', '#f1bf00', '#aa151b'] }, 'França': { v: ['#0055a4', '#fff', '#ef4135'] }, 'Alemanha': { h: ['#000', '#dd0000', '#ffce00'] }, 'Itália': { v: ['#009246', '#fff', '#ce2b37'] }, 'Holanda': { h: ['#ae1c28', '#fff', '#21468b'] }, 'Bélgica': { v: ['#000', '#fdda24', '#ef3340'] }, 'Suíça': { bg: '#d52b1e', c: '#fff', p: 1 }, 'Áustria': { h: ['#ed2939', '#fff', '#ed2939'] }, 'Tchéquia': { h: ['#fff', '#d7141a'], t: '#11457e' }, 'Croácia': { h: ['#ff0000', '#fff', '#171796'] }, 'Sérvia': { h: ['#c6363c', '#0c4076', '#fff'] }, 'Bósnia': { bg: '#002395', t2: '#fecb00' }, 'Hungria': { h: ['#ce2939', '#fff', '#477050'] }, 'Bulgária': { h: ['#fff', '#00966e', '#d62612'] }, 'Romênia': { v: ['#002b7f', '#fcd116', '#ce1126'] }, 'Polônia': { h: ['#fff', '#dc143c'] }, 'Ucrânia': { h: ['#0057b7', '#ffd700'] }, 'Rússia': { h: ['#fff', '#0039a6', '#d52b1e'] }, 'Grécia': { h: ['#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf', '#fff', '#0d5eaf'], k: [11, 11, '#0d5eaf'], kc: '#fff' }, 'Turquia': { bg: '#e30a17', o: [12, 10, 4, '#fff'], o2: [13.3, 10, 3.2, '#e30a17'] }, 'Dinamarca': { bg: '#c8102e', n: '#fff' }, 'Suécia': { bg: '#006aa7', n: '#fecc00' }, 'Noruega': { bg: '#ba0c2f', n: '#fff', n2: '#00205b' }, 'Finlândia': { bg: '#fff', n: '#002f6c' }, 'Inglaterra': { bg: '#fff', c: '#ce1124' }, 'Escócia': { bg: '#005eb8', x: '#fff' }, 'País de Gales': { h: ['#fff', '#00b140'], o: [15, 10, 4, '#c8102e'] }, 'Irlanda': { v: ['#169b62', '#fff', '#ff883e'] }, 'Azerbaijão': { h: ['#00b5e2', '#ef3340', '#509e2f'] }, 'Marrocos': { bg: '#c1272d', o: [15, 10, 3, '#006233'] }, 'Argélia': { v: ['#006233', '#fff'], o: [15, 10, 4, '#d21034'], o2: [16.3, 10, 3.3, '#fff'] }, 'Tunísia': { bg: '#e70013', o: [15, 10, 5, '#fff'], o2: [15.6, 10, 3, '#e70013'] }, 'Egito': { h: ['#ce1126', '#fff', '#000'] }, 'Senegal': { v: ['#00853f', '#fdef42', '#e31b23'] }, 'Gana': { h: ['#ce1126', '#fcd116', '#006b3f'] }, 'Costa do Marfim': { v: ['#f77f00', '#fff', '#009e60'] }, 'Nigéria': { v: ['#008751', '#fff', '#008751'] }, 'Camarões': { v: ['#007a5e', '#ce1126', '#fcd116'] }, 'Cabo Verde': { h: ['#003893', '#003893', '#003893', '#fff', '#cf2027', '#fff', '#003893', '#003893'] }, 'RD Congo': { bg: '#007fff', x2: '#ce1021' }, 'África do Sul': { h: ['#e03c31', '#fff', '#007749', '#fff', '#001489'], t: '#000' }, 'Japão': { bg: '#fff', o: [15, 10, 5, '#bc002d'] }, 'Coreia do Sul': { bg: '#fff', o: [15, 10, 4.5, '#cd2e3a'], o2: [15, 12, 2.6, '#0047a0'] }, 'China': { bg: '#de2910', o: [6, 6, 2.6, '#ffde00'] }, 'Austrália': { bg: '#00008b', k: [13, 10, '#012169'], kx: 1, o: [22, 13, 1.6, '#fff'] }, 'Nova Zelândia': { bg: '#00247d', k: [13, 10, '#012169'], kx: 1, o: [22, 12, 1.4, '#cc142b'] }, 'Irã': { h: ['#239f40', '#fff', '#da0000'] }, 'Iraque': { h: ['#ce1126', '#fff', '#000'], o: [15, 10, 1.2, '#007a3d'] }, 'Arábia Saudita': { bg: '#006c35', r: [7, 12, 16, 1.4, '#fff'] }, 'Catar': { v: ['#fff', '#8d1b3d', '#8d1b3d', '#8d1b3d'] }, 'Emirados Árabes': { h: ['#00732f', '#fff', '#000'], k: [8, 20, '#ff0000'] }, 'Jordânia': { h: ['#000', '#fff', '#007a3d'], t: '#ce1126' }, 'Uzbequistão': { h: ['#0099b5', '#fff', '#1eb53a'] }, 'Malásia': { h: ['#cc0001', '#fff', '#cc0001', '#fff', '#cc0001', '#fff', '#cc0001'], k: [15, 11, '#010066'] }, 'Índia': { h: ['#ff9933', '#fff', '#138808'], o: [15, 10, 1.8, '#000080'] }, 'Tailândia': { h: ['#a51931', '#f4f5f8', '#2d2a4a', '#2d2a4a', '#f4f5f8', '#a51931'] }, 'Indonésia': { h: ['#ce1126', '#fff'] } };
  const faixas = (cs, dir) => cs.map((c, i) => dir === 'h' ? `<rect y="${i * 20 / cs.length}" width="30" height="${20 / cs.length + .05}" fill="${c}"/>` : `<rect x="${i * 30 / cs.length}" width="${30 / cs.length + .05}" height="20" fill="${c}"/>`).join('');
  const roda = o => o ? `<circle cx="${o[0]}" cy="${o[1]}" r="${o[2]}" fill="${o[3]}"/>` : '';
  function bandeira(p) {
    const f = BAND[p]; if (!f) return '<svg class="fut-band" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#3a5a78"/><circle cx="15" cy="10" r="6" fill="none" stroke="#cfe0ec" stroke-width="1.4"/><path d="M9 10h12M15 4v12" stroke="#cfe0ec" stroke-width="1"/></svg>';
    let g = f.bg ? `<rect width="30" height="20" fill="${f.bg}"/>` : ''; if (f.h) g += faixas(f.h, 'h'); if (f.v) g += faixas(f.v, 'v');
    if (f.q) g += `<rect width="15" height="10" fill="${f.q[0]}"/><rect x="15" width="15" height="10" fill="${f.q[1]}"/><rect y="10" width="15" height="10" fill="${f.q[2]}"/><rect x="15" y="10" width="15" height="10" fill="${f.q[3]}"/>`;
    if (f.d) g += '<path d="M15 2.5L27.5 10 15 17.5 2.5 10z" fill="#ffdf00"/><circle cx="15" cy="10" r="4.4" fill="#002776"/><path d="M10.8 9.2q4-1.6 8.4 1.2" stroke="#fff" stroke-width=".9" fill="none"/>';
    if (f.n) g += `<rect x="8" width="5" height="20" fill="${f.n}"/><rect y="7.5" width="30" height="5" fill="${f.n}"/>` + (f.n2 ? `<rect x="9.4" width="2.2" height="20" fill="${f.n2}"/><rect y="8.9" width="30" height="2.2" fill="${f.n2}"/>` : '');
    if (f.c) g += f.p ? `<rect x="13" y="4" width="4" height="12" fill="${f.c}"/><rect x="9" y="8" width="12" height="4" fill="${f.c}"/>` : `<rect x="12.5" width="5" height="20" fill="${f.c}"/><rect y="7.5" width="30" height="5" fill="${f.c}"/>`;
    if (f.x) g += `<path d="M0 0L30 20M30 0L0 20" stroke="${f.x}" stroke-width="4"/>`; if (f.x2) g += `<path d="M0 20L30 0" stroke="#f7d618" stroke-width="6"/><path d="M0 20L30 0" stroke="${f.x2}" stroke-width="3.6"/>`;
    if (f.t) g += `<path d="M0 0L13 10 0 20z" fill="${f.t}"/>`; if (f.t2) g += `<path d="M9 0h14v20z" fill="${f.t2}"/>`;
    if (f.k) g += `<rect width="${f.k[0]}" height="${f.k[1]}" fill="${f.k[2]}"/>` + (f.kc ? `<rect x="4.4" width="2.2" height="11" fill="${f.kc}"/><rect y="4.4" width="11" height="2.2" fill="${f.kc}"/>` : '') + (f.kx ? '<path d="M0 0L13 10M13 0L0 10" stroke="#fff" stroke-width="1.6"/><path d="M6.5 0v10M0 5h13" stroke="#fff" stroke-width="2.6"/><path d="M6.5 0v10M0 5h13" stroke="#c8102e" stroke-width="1.4"/>' : '');
    if (f.r) g += `<rect x="${f.r[0]}" y="${f.r[1]}" width="${f.r[2]}" height="${f.r[3]}" fill="${f.r[4]}"/>`;
    g += roda(f.o) + roda(f.o2);
    return `<svg class="fut-band" viewBox="0 0 30 20" aria-hidden="true">${g}</svg>`;
  }
  function emoji(p) {
    if (SUB[p]) return '\u{1F3F4}' + [...SUB[p]].map(c => String.fromCodePoint(0xE0000 + c.charCodeAt(0))).join('') + '\u{E007F}';
    const c = ISO[p]; return c ? String.fromCodePoint(...[...c].map(x => 0x1F1E6 + x.charCodeAt(0) - 65)) : '\u{1F310}';
  }
  let mapa = null; const VIZ = { 'Brasil': ['Argentina', 'Uruguai', 'Paraguai', 'Colômbia', 'Portugal'], 'Argentina': ['Uruguai', 'Paraguai', 'Chile', 'Brasil'], 'Inglaterra': ['Escócia', 'Irlanda', 'França', 'Holanda', 'Brasil', 'Portugal', 'Senegal'], 'Espanha': ['Argentina', 'Portugal', 'França', 'Brasil', 'Uruguai'], 'Itália': ['Argentina', 'França', 'Brasil', 'Sérvia', 'Croácia'], 'Alemanha': ['Áustria', 'Holanda', 'Polônia', 'França', 'Suíça'], 'França': ['Senegal', 'Costa do Marfim', 'Marrocos', 'Argélia', 'Bélgica', 'Portugal'], 'Portugal': ['Brasil', 'Espanha', 'Cabo Verde', 'Argentina'] };
  function mapaNac() { if (mapa) return mapa; mapa = {}; (D.SELECOES || []).forEach(s => (s.convocados || []).forEach(c => { if (c && c.nome) mapa[norm(c.nome)] = s.nome; })); return mapa; }
  function clube(j) { const c = C(); try { return c && j && j.id && K.clubeDe(c, j.id) || null; } catch (e) { return null; } }
  function nac(j, t) {
    if (!j) return 'Brasil'; if (j.nac) return j.nac;
    if (j.eu) { const c = C(), e = c && ((c.eus || []).find(x => x.id === j.id) || c.eu); const s = e && e.sel && e.sel.id && (D.SELECOES || []).find(x => x.id === e.sel.id); if (s) return s.nome; }
    const m = mapaNac()[norm(j.nome)]; if (m) return m;
    t = t || clube(j); if (t && t.selecao && ISO[t.nome]) return t.nome; const p = t && ISO[t.pais] ? t.pais : 'Brasil', h = M.hash(j.nome, 'nac');
    if (h % 100 < 80) return p; const v = VIZ[p] || ['Brasil', 'Argentina', 'Portugal', 'Uruguai', 'Colômbia', 'Espanha']; return v[(h >>> 8) % v.length];
  }
  // ---------- corpo ----------
  const BASE_ALT = { GOL: 189, ZAG: 186, LAT: 176, MEI: 177, ATA: 181 };
  const altura = j => j.altura || Math.round((BASE_ALT[j.pos] || 180) + (((j.attr.cab || 60) + (j.attr.aer || j.attr.cab || 60)) / 2 - 62) / 6 - ((j.attr.vel || 60) - 65) / 12 + (M.hash(j.nome, 'alt') % 9) - 4);
  const peso = j => j.peso || Math.round(altura(j) - 106 + ((j.attr.for || 60) - 60) / 5 + (M.hash(j.nome, 'peso') % 7));
  const pe = j => { try { return R.pe(j); } catch (e) { return 'Destro'; } };

  // ---------- números estilo carta ----------
  const media = (j, ks) => Math.round(ks.reduce((s, k) => s + (+j.attr[k] || 0), 0) / ks.length);
  const SEIS = { X: [['RIT', 'Ritmo', ['vel', 'res'], ['vel']], ['FIN', 'Finalização', ['fin', 'fri', 'cab'], ['fin', 'fri']], ['PAS', 'Passe', ['pas', 'vis', 'cru'], ['pas', 'vis', 'cru']], ['DRI', 'Drible', ['dri', 'agr'], ['dri']], ['DEF', 'Defesa', ['des', 'pos', 'agr'], ['des', 'pos']], ['FÍS', 'Físico', ['for', 'res', 'agr'], ['for', 'res']]],
    GOL: [['REF', 'Reflexo', ['ref'], ['ref']], ['POS', 'Posicionamento', ['pos', 'vis'], ['pos']], ['AÉR', 'Jogo aéreo', ['aer', 'cab'], ['aer']], ['PAS', 'Reposição', ['pas', 'vis'], ['pas']], ['PEN', 'Pênaltis', ['pen', 'fri'], ['pen']], ['FÍS', 'Físico', ['for', 'res', 'vel'], ['for', 'res']]] };
  const seis = j => SEIS[j.pos === 'GOL' ? 'GOL' : 'X'].map(([s, n, ks, c]) => ({ s, n, ks, v: media(j, c) }));
  const faixa = v => v >= 80 ? 'f4' : v >= 65 ? 'f3' : v >= 50 ? 'f2' : 'f1';
  const barra = (n, v) => `<div class="fut-at"><span>${esc(n)}</span><i class="fut-b"><i class="${faixa(v)}" style="width:${Math.max(4, Math.min(100, v))}%"></i></i><b class="${faixa(v)}">${v}</b></div>`;
  const est = (n, t) => R.estrelas ? R.estrelas(n, t) : '★'.repeat(n);
  const nivelNome = g => g >= 91 ? 'Lenda' : ({ elite: 'Especial', ouro: 'Ouro', prata: 'Prata', bronze: 'Bronze' })[R.classe(g)];

  // ---------- carta: põe a bandeira (o desenho continua o do retrato.js) ----------
  if (R && R.carta && !R.carta.fut) {
    const orig = R.carta, nova = function (j, t, extra) {
      t = t || clube(j); let h = orig.call(this, j, t, extra);
      try { const p = nac(j, t); h = h.replace('<div class="carta-lado">', `<div class="carta-lado"><i class="carta-flag" role="img" aria-label="${esc(p)}" title="${esc(p)}">${bandeira(p)}</i>`).replace('<div class="carta ', `<div data-nivel="${nivelNome(M.geral(j))}" class="carta ${M.geral(j) >= 91 ? 'lenda ' : ''}`); } catch (e) { /* fica a carta normal */ }
      return h;
    }; nova.fut = true; R.carta = nova;
  }

  // ---------- perfil completo ----------
  function temporada(c, j) { let g = 0; if (c && c.artilharia) Object.values(c.artilharia).forEach(a => { if (a && a[j.id]) g += +a[j.id] || 0; }); return g; }
  function perfil(j, t, extra) {
    const c = C(), g = M.geral(j), pot = Math.max(g, +j.pot || g), seisJ = seis(j), nt = j.notas && j.notas.length ? j.notas.reduce((s, x) => s + x, 0) / j.notas.length : 0, forma = j.forma === undefined ? (nt ? Math.round(Math.max(0, Math.min(100, 50 + (nt - 6.4) * 22))) : 50) : +j.forma;
    const p = nac(j, t), ou = M.posicoesDe(j).slice(1), q = M.qualidades(j), meu = c && t && K.humano && K.humano(c, t.id) && t.jogadores && t.jogadores.includes(j) && !t.selecao;
    let valor = 0, sal = 0, contrato = '—'; try { valor = K.valor(j); sal = K.salario(j); if (c && j.fim !== undefined) contrato = K.anoContrato(c, j); } catch (e) { }
    const premios = c && K.premiosDe ? K.premiosDe(c, j.id, j.nome) : [], neg = c && c.negocios ? c.negocios.filter(n => n.nome === j.nome).slice(0, 6) : [];
    const humor = v => v >= 75 ? '😀 Muito feliz' : v >= 55 ? '🙂 Contente' : v >= 45 ? '😐 Normal' : '😠 Insatisfeito', fForma = v => v >= 75 ? '🔥 Em alta' : v >= 55 ? '⬆ Boa' : v >= 40 ? '➡ Regular' : '⬇ Em baixa';
    const chave = (n, v, cls) => `<div class="fut-ch ${cls || ''}"><small>${n}</small><b>${v}</b></div>`;
    const tm = id => c && c.times ? c.times.find(x => x.id === id) : null;
    const grupos = (j.pos === 'GOL' ? [['Goleiro', ['ref', 'aer', 'pos', 'pen']], ['Físico', ['vel', 'res', 'for']], ['Com a bola', ['pas', 'vis', 'fri', 'agr']]] : [['Ritmo', ['vel', 'res']], ['Ataque', ['fin', 'fri', 'cab']], ['Passe', ['pas', 'vis', 'cru']], ['Drible', ['dri', 'agr']], ['Defesa', ['des', 'pos']], ['Físico', ['for', 'res', 'agr']]]);
    return `<div class="fut-perfil">
<div class="fut-pf-esq"><div class="fut-grande">${R.carta(j, t)}</div><p class="fut-nivel ${R.classe(g)}${g >= 91 ? ' lenda' : ''}">Carta ${nivelNome(g)}</p>
<dl class="fut-bio"><div><dt>Nacionalidade</dt><dd>${bandeira(p)} ${esc(p)}</dd></div><div><dt>Clube</dt><dd>${t ? `${V.escudo(t, 18)} ${esc(t.nome)}` : 'Sem clube'}</dd></div><div><dt>Idade</dt><dd>${+j.idade} anos</dd></div><div><dt>Altura</dt><dd>${altura(j)} cm</dd></div><div><dt>Peso</dt><dd>${peso(j)} kg</dd></div><div><dt>Pé bom</dt><dd>${pe(j)}</dd></div><div><dt>Pé fraco</dt><dd>${est(M.pernaRuim(j), 'Pé fraco')}</dd></div><div><dt>Dribles</dt><dd>${est(M.finta(j), 'Dribles')}</dd></div>${j.num ? `<div><dt>Camisa</dt><dd>${+j.num}</dd></div>` : ''}<div><dt>Personalidade</dt><dd>${esc(j.pers || '—')}</dd></div></dl></div>
<div class="fut-pf-dir">
<div class="fut-chaves">${chave('Geral', g, 'grande ' + faixa(g))}${chave('Potencial', pot > g ? `${Math.max(g, pot - 3)}–${Math.min(99, pot + 3)}` : g, 'grande')}${chave('Valor', K.dinheiro(valor))}${chave('Salário', K.dinheiro(sal) + '<small>/temp.</small>')}${chave('Contrato', meu || contrato !== '—' ? 'até ' + contrato : contrato)}${chave('Moral', humor(+j.moral || 50))}${chave('Forma', fForma(forma) + (nt ? ` <small>${nt.toFixed(1)}</small>` : ''))}${chave('Condição', (+j.cond || 0) + '%')}</div>
<div class="fut-seis">${seisJ.map(x => `<div class="${faixa(x.v)}"><b>${x.v}</b><span>${x.s}</span></div>`).join('')}</div>
<div class="fut-grupos">${grupos.map(([n, ks]) => { const v = media(j, ks); return `<section><h4>${n}<b class="${faixa(v)}">${v}</b></h4>${ks.map(k => barra(D.ATTR_NOME[k] || k, +j.attr[k] || 0)).join('')}</section>`; }).join('')}</div>
<div class="fut-linhas">
<section><h4>Funções e posições</h4><p><b>${esc(K.funcao(j))}</b>${ou.map(x => ` <i class="tag">${esc(M.POSICOES[x][0])}</i>`).join('')}</p><p class="fut-qual">${R.funcoes(j)}</p></section><section><h4>Habilidades</h4><ul class="fut-hab">${M.habilidadesDe(j).map(h => `<li class="${h.ouro ? 'ouro' : ''}"><i aria-hidden="true">${h.ico}</i><span><b>${esc(h.nome)}${h.ouro ? ' dourada' : ''}</b><small>${esc(h.txt)}</small></span></li>`).join('') || '<li><span><small>Ainda sem habilidades de destaque.</small></span></li>'}</ul><p class="fut-qual">${q.bons.map(x => `<i class="tag bom">${x.ico} ${esc(x.txt)}</i>`).join(' ')}${q.ruim ? ` <i class="tag ruim">${q.ruim.ico} ${esc(q.ruim.txt)}</i>` : ''}</p></section>
<section><h4>Estatísticas</h4><div class="fut-est"><small>Temporada</small><div><span><b>${temporada(c, j)}</b>Gols</span><span><b>${nt ? nt.toFixed(1) : '—'}</b>Nota</span><span><b>${j.notas ? j.notas.length : 0}</b>Últimos jogos</span><span><b>${premios.filter(x => c && x.ano === K.ano(c)).length}</b>Prêmios</span></div><small>Carreira</small><div><span><b>${+j.jogos || 0}</b>Jogos</span><span><b>${+j.gb || 0}</b>Gols na base</span><span><b>${premios.length}</b>Prêmios</span></div></div>${premios.length ? `<p class="pq">${premios.slice(0, 6).map(x => `${x.ico} ${esc(x.nome)} (${x.ano})`).join(' · ')}</p>` : ''}</section>
<section><h4>Histórico de clubes</h4>${neg.length ? `<ul class="fut-hist">${neg.map(n => `<li><span>${n.de && tm(n.de) ? esc(tm(n.de).nome) : 'Sem clube'}</span> ➜ <span>${n.para && tm(n.para) ? esc(tm(n.para).nome) : 'Sem clube'}</span> <small>${+n.idade} anos · ${n.valor ? K.dinheiro(n.valor) : 'de graça'}</small></li>`).join('')}</ul>` : `<p class="fraco pq">${t ? `Atua pelo ${esc(t.nome)}${j.gb ? ', onde subiu da base' : ''}.` : 'Sem clube no momento.'}</p>`}</section>
</div>${extra ? `<div class="fut-extra">${extra}</div>` : ''}</div></div>`;
  }

  // ---------- cartas x tabela ----------
  const VK = 'wfm_vista_';
  const vista = k => { try { return localStorage.getItem(VK + k) || 'cartas'; } catch (e) { return 'cartas'; } };
  const botoesVista = k => `<nav class="seg fut-vista" aria-label="Ver a lista como"><button type="button" data-vista="cartas" aria-pressed="${vista(k) === 'cartas'}">🃏 Cartas</button><button type="button" data-vista="tabela" aria-pressed="${vista(k) === 'tabela'}">☰ Tabela</button></nav>`;
  function ligarVista(el, k, depois) { el.querySelectorAll('[data-vista]').forEach(b => b.onclick = e => { e.stopPropagation(); try { localStorage.setItem(VK + k, b.dataset.vista); } catch (x) { } b.parentElement.querySelectorAll('[data-vista]').forEach(o => o.setAttribute('aria-pressed', o === b)); depois && depois(); }); }
  // itens: [{ j, t, extra, acoes, cls, alvo }] — alvo vira um botão em volta da carta (data-*)
  const grade = itens => `<div class="fut-grade">${itens.map(x => `<div class="fut-item ${x.cls || ''}">${x.alvo ? `<button type="button" class="fut-toque" ${x.alvo} aria-label="${esc(x.j.nome)}">${R.carta(x.j, x.t, x.extra)}</button>` : R.carta(x.j, x.t, x.extra)}${x.acoes ? `<div class="fut-acoes">${x.acoes}</div>` : ''}</div>`).join('')}</div>`;

  // ---------- hub ----------
  function barraClube(c, h, t) {
    let m = 50; try { m = Math.round(K.moral(c, h)); } catch (e) { }
    return `<div class="fut-barra" role="status">${V.escudo(t, 26)}<b class="fut-bc">${esc(t.nome)}</b><span><small>Data</small>${esc(K.nomeData(c))}</span>${c.soCopa ? '' : `<span class="${t.caixa < 0 ? 'neg' : ''}"><small>Orçamento</small>${K.dinheiro(t.caixa)}</span>`}<span><small>Moral</small>${esc(K.tituloMoral ? K.tituloMoral(m) : '')} ${m}<i class="fut-mini"><i style="width:${m}%"></i></i></span></div>${WF.MercadoTela ? WF.MercadoTela.selo(c) : ''}`;
  }
  const blocos = lista => `<div class="fut-blocos">${lista.map(([ir, ico, nome, info, cls]) => `<button type="button" class="fut-bloco ${cls || ''}" data-ir="${ir}"><i aria-hidden="true">${ico}</i><b>${esc(nome)}</b><small>${info || ''}</small></button>`).join('')}</div>`;
  function heroi(o) { // o: { comp, tags, casa, fora, data, onde, botoes, sa, sb }
    return `<section class="proximo fut-heroi"><div class="fut-h-topo"><span class="fut-comp">${esc(o.comp)}</span>${o.tags || ''}${o.data && !String(o.comp).includes(o.data) ? `<span class="fut-data">${esc(o.data)}</span>` : ''}</div><div class="fut-h-duelo"><div class="fut-h-time">${V.escudo(o.casa, 84)}<b>${esc(o.casa.nome)}</b>${o.sa ? `<small>${o.sa}</small>` : ''}</div><div class="fut-h-x">VS</div><div class="fut-h-time">${V.escudo(o.fora, 84)}<b>${esc(o.fora.nome)}</b>${o.sb ? `<small>${o.sb}</small>` : ''}</div></div>${o.onde || ''}<div class="acoes fut-h-acoes">${o.botoes}</div></section>`;
  }

  // prévia da carta na criação do atleta (só para mostrar; o atleta de verdade nasce no jogador.js)
  function previa(N, t) {
    try {
      const es = (K.ESTILOS_EU || {})[N.estilo] || {}, g = t ? Math.round(Math.max(50, Math.min(69, K.nivel(t) - 3))) : 52, s = (D.SELECOES || []).find(x => x.id === N.selecao);
      const j = D.criarJogador('previa', N.pos, g, N.idade || 18, M.criarRng(M.hash(N.pos, N.estilo, N.idade)), s ? s.nome : 'Brasil');
      Object.assign(j, { nome: N.nome || 'Seu nome', pele: N.pele || 0, cabelo: N.cabelo || 0, pe: N.pe === 'E' ? 'E' : 'D', fs: es.fs, eu: 1, nac: s ? s.nome : 'Brasil', num: N.num, vis: N.vis });
      for (const a in es.mais || {}) j.attr[a] = Math.max(12, Math.min(84, j.attr[a] + es.mais[a])); for (const a in es.menos || {}) j.attr[a] = Math.max(25, j.attr[a] - es.menos[a]);
      return R.carta(j, t || null, `Potencial alto · ${j.idade} anos`);
    } catch (e) { return R.svg({ nome: N.nome || 'Seu nome', idade: N.idade, pele: N.pele, cabelo: N.cabelo, eu: 1 }, t ? t.cor : '#f4f4f4', t ? t.cor2 : '#d8402f', 'grande'); }
  }

  if (typeof document !== 'undefined' && window.matchMedia && matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) { let ant = null; const solta = b => { b.style.removeProperty('--rx'); b.style.removeProperty('--ry'); }; document.addEventListener('pointermove', e => { const b = e.target.closest && e.target.closest('.fut-bloco'); if (ant && ant !== b) solta(ant); ant = b; if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg'); b.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 14 + 'deg'); }, { passive: true }); } // o bloco inclina para onde está o ponteiro
  WF.FUT = { previa, emoji, nac, bandeira, altura, peso, seis, faixa, perfil, vista, botoesVista, ligarVista, grade, barraClube, blocos, heroi, nivelNome, esc };
})(window);
