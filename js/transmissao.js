/* TRANSMISSÃO: as emissoras que passam as partidas e as opções de gráficos.
   Todas as emissoras são INVENTADAS para o jogo (nome, logotipo, cores e bordões): nenhuma é real nem imita marca de verdade.
   Cada uma tem o seu jeito: placar e "bug" de canto próprios, vinhetas de entrada, intervalo e replay, tarja de AO VIVO
   e frases do narrador (mais zoeiras ou mais sérias). Quem desenha a TV é o tv-graficos.js; o narrador.js usa as frases. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {};
let nLogo = 0; // ids únicos para os degradês dos logotipos
const F = 'font-family="Arial,Helvetica,sans-serif"';
const svg = (h, corpo, w) => `<svg class="em-svg" viewBox="0 0 ${w || 150} 40" height="${h}" width="${Math.round(h * (w || 150) / 40)}" aria-hidden="true">${corpo}</svg>`;
/* frases: {a} = jogador, {T} = time, {b} = adversário; cada marcador aparece no máximo uma vez por frase */
const LISTA = [
  { id: 'resenha', nome: 'Resenha Play', tipo: 'Canal de streamer', desc: 'Jovem e zoeiro: chat ao vivo, memes e muita resenha', a: '#6d28d9', b: '#b6ff3b', c: '#140a2a',
    vivo: 'AO VIVO · CHAT ON', replay: 'OLHA ISSO DE NOVO!', intervalo: 'INTERVALO DA RESENHA', fim: 'ACABOU A RESENHA!', vinheta: 'A resenha começou', slogan: 'Futebol com resenha',
    logo: h => svg(h, `<rect x="1" y="2" width="36" height="36" rx="10" fill="#6d28d9"/><path d="M14 11.5l14 8.5-14 8.5z" fill="#b6ff3b"/><text x="43" y="21" ${F} font-weight="900" font-style="italic" font-size="17" fill="#fff" textLength="96" lengthAdjust="spacingAndGlyphs">RESENHA</text><rect x="43" y="25" width="40" height="12.5" rx="6.2" fill="#b6ff3b"/><text x="63" y="34.6" text-anchor="middle" ${F} font-weight="900" font-size="9.5" fill="#1a0b33" letter-spacing="1.6">PLAY</text>`),
    INICIO: 'Fala, galera! Tá começando a resenha mais brabaaa do futebol!', FIM: 'Acabou! Deixa o like e cola na resenha pós-jogo!', INTERVALO: 'Intervalo! Vai buscar o lanche que a resenha continua.',
    F: { GOL: ['É GOOOL! O chat foi à loucura! {a} é o nome do jogo!', 'Tá pago! {a} manda pra rede e o chat explode em emoji!', 'Que isso, {a}?! Clipa isso aí, produção! Gol do {T}!', 'GOL! Alguém segura o chat! {a} não tem dó!'], DIFICIL: ['{a} fez defesa de highlight! Isso vai pro corte!', 'Paredão! {a} acabou de ganhar mil seguidores!'], TRAVE: ['Na trave! O chat inteiro gritou junto com {a}!'], QUASE: ['Nãaao! {a} perdeu essa? O chat tá pedindo replay!', '{a}, meu irmão, essa até a minha vó fazia!'], FORA: ['{a} mandou pro espaço! Alguém chama o drone pra buscar!'], AMARELO: ['Amarelo para {a}. Chat dividido: foi ou não foi?'], DRIBLE: ['Humilhou! {a} deixou {b} no chão, vai virar figurinha!'], VERMELHO: ['Vermelho! {a} vai mais cedo pro banho, F no chat!'] } },
  { id: 'arena', nome: 'Arena Esportes', tipo: 'TV a cabo esportiva', desc: 'Clássica e séria: números, análise e narração sóbria', a: '#0b2a5b', b: '#ffcc00', c: '#061733',
    vivo: 'AO VIVO', replay: 'REPLAY', intervalo: 'INTERVALO', fim: 'FIM DE JOGO', vinheta: 'Transmissão Arena Esportes', slogan: 'O esporte levado a sério',
    logo: h => svg(h, `<rect x="0" y="1" width="150" height="38" rx="3" fill="#0b2a5b"/><path d="M0 1h30l-9 38H0z" fill="#ffcc00"/><text x="12" y="28.5" text-anchor="middle" ${F} font-weight="900" font-size="21" fill="#0b2a5b">A</text><text x="34" y="21" ${F} font-weight="900" font-size="18" fill="#fff" letter-spacing="1">ARENA</text><text x="34.5" y="33.5" ${F} font-weight="700" font-size="8.6" fill="#ffcc00" letter-spacing="3.4">ESPORTES</text>`),
    INICIO: 'Boa noite. Está no ar a transmissão da Arena Esportes.', FIM: 'Final de partida. Em instantes, os números do jogo.', INTERVALO: 'Fim de primeira etapa. Vamos aos números.',
    F: { GOL: ['Gol do {T}. {a}, com precisão, coloca a bola no fundo das redes.', 'Gol. {a} conclui com categoria a boa trama do {T}.', 'Está lá: {a} marca para o {T}.'], DIFICIL: ['Grande intervenção de {a}, que evita o gol.'], TRAVE: ['A bola explode na trave. {a} esteve muito perto.'], QUASE: ['{a} desperdiça uma oportunidade clara.'], FORA: ['Finalização de {a} sem direção.'], IMPEDIMENTO: ['Posição irregular de {a}. Lance anulado.'], AMARELO: ['Cartão amarelo para {a}. Advertência correta.'] } },
  { id: 'grande', nome: 'TV Grande Área', tipo: 'TV aberta popular', desc: 'Para a família toda: emoção, bordão e coração na boca', a: '#d71920', b: '#ffffff', c: '#7a0a0e',
    vivo: 'AO VIVO', replay: 'VEJA DE NOVO', intervalo: 'INTERVALO', fim: 'FIM DE PAPO', vinheta: 'Futebol na TV Grande Área', slogan: 'A emoção que passa na sua casa',
    logo: h => svg(h, `<rect x="0" y="1" width="150" height="38" rx="6" fill="#d71920"/><path d="M8 31V11h24v20" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><path d="M12 11v20M16 11v20M20 11v20M24 11v20M28 11v20M8 16h24M8 21h24M8 26h24" stroke="#fff" stroke-width=".7" opacity=".75"/><text x="40" y="16" ${F} font-weight="800" font-size="8.5" fill="#ffd6d8" letter-spacing="3">TV</text><text x="40" y="31" ${F} font-weight="900" font-size="15" fill="#fff" textLength="104" lengthAdjust="spacingAndGlyphs">GRANDE ÁREA</text>`),
    INICIO: 'Alô, alô, torcedor! Começa o futebol na TV Grande Área!', FIM: 'Acabou! E a emoção você viu aqui, na TV Grande Área!', INTERVALO: 'Intervalo! Volta já, que tem muito mais emoção.',
    F: { GOL: ['É do {T}! Haja coração! {a}!', 'Olha o que ele fez! {a}! Gol do {T}, minha gente!', 'Pode comemorar, torcedor do {T}! {a} balançou a rede!'], DIFICIL: ['Que defesa, minha gente! {a} salvou!'], TRAVE: ['Na trave! Que azar de {a}!'], QUASE: ['Ai, ai, ai! {a} perdeu na cara do gol!'], FORA: ['{a} bateu e não acertou o alvo.'] } },
  { id: 'prisma', nome: 'Prisma+', tipo: 'Streaming premium', desc: 'Imagem de cinema, câmeras exclusivas. Clássicos e finais passam aqui', a: '#7f5af0', b: '#e8c26a', c: '#07070c', premium: true,
    vivo: 'AO VIVO · 4K HDR', replay: 'MOMENTO PRISMA', intervalo: 'INTERVALO', fim: 'FIM DE JOGO', vinheta: 'Prisma+ apresenta · transmissão exclusiva', slogan: 'Futebol em outra dimensão',
    logo: h => { const g = 'emg' + (++nLogo); return svg(h, `<defs><linearGradient id="${g}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7f5af0"/><stop offset=".55" stop-color="#2cb1ff"/><stop offset="1" stop-color="#e8c26a"/></linearGradient></defs><rect x="0" y="1" width="150" height="38" rx="8" fill="#07070c"/><path d="M9 32L21 8l12 24z" fill="url(#${g})"/><path d="M21 8l-4 24h16z" fill="#fff" opacity=".22"/><text x="41" y="26.5" ${F} font-weight="300" font-size="17" fill="#fff" textLength="80" lengthAdjust="spacing">PRISMA</text><text x="127" y="28" ${F} font-weight="700" font-size="23" fill="#e8c26a">+</text>`); },
    INICIO: 'Prisma+ apresenta: noventa minutos de cinema, ao vivo.', FIM: 'Fim de jogo. Uma produção Prisma+, em ultra definição.', INTERVALO: 'Intervalo. Fique com os melhores ângulos do primeiro tempo.',
    F: { GOL: ['Gol. Simplesmente cinema: {a}, para o {T}.', 'Em ultra definição, a obra-prima de {a}! Gol do {T}!', 'Câmera lenta, por favor: {a} acaba de marcar!'], DIFICIL: ['Defesa de filme: {a}, em quadro perfeito.'], TRAVE: ['O travessão roubou a cena de {a}.'], QUASE: ['Por um detalhe, {a} não escreve o roteiro do jogo.'], FORA: ['{a} tenta, mas a bola sai do enquadramento.'], DRIBLE: ['Plano fechado em {a}: que drible em {b}!'] } },
  { id: 'pitch', nome: 'Pitch One', tipo: 'Canal internacional', desc: 'Jeito gringo: grafismo limpo, termos em inglês e futebol do mundo', a: '#00a3a1', b: '#ffffff', c: '#002b36',
    vivo: 'LIVE', replay: 'REPLAY', intervalo: 'HALF-TIME', fim: 'FULL-TIME', vinheta: 'Pitch One · World Football', slogan: 'World football, live',
    logo: h => svg(h, `<rect x="0" y="1" width="150" height="38" rx="4" fill="#002b36"/><circle cx="20" cy="20" r="14" fill="#00a3a1"/><text x="20" y="27" text-anchor="middle" ${F} font-weight="900" font-size="20" fill="#fff">1</text><text x="41" y="22" ${F} font-weight="900" font-size="18" fill="#fff" letter-spacing="1">PITCH</text><text x="41.5" y="34" ${F} font-weight="700" font-size="9" fill="#00d1ce" letter-spacing="5">ONE</text>`),
    INICIO: 'Welcome! Kick-off ao vivo para o mundo inteiro na Pitch One.', FIM: 'Full-time! O resultado vai rodar o mundo.', INTERVALO: 'Half-time. Hora do intervalo.',
    F: { GOL: ['GOAL! Golaço internacional de {a}!', 'O mundo inteiro viu: {a} marca para o {T}!', 'What a finish! {a}, gol do {T}!'], DIFICIL: ['What a save! {a} pega tudo!'], TRAVE: ['Off the post! A trave salva contra {a}!'], QUASE: ['So close! {a} quase marca!'], FORA: ['Wide! {a} manda para fora.'], IMPEDIMENTO: ['Offside: {a} estava adiantado.'] } },
  { id: 'turbo', nome: 'Turbo Sports', tipo: 'TV a cabo enérgica', desc: 'Pura adrenalina: grafismo rápido e narração no talo', a: '#ff5a00', b: '#111111', c: '#1a0a00',
    vivo: 'AO VIVO', replay: 'REPLAY TURBO', intervalo: 'INTERVALO', fim: 'FIM DE JOGO', vinheta: 'Turbo Sports · acelera, futebol!', slogan: 'Acelera, futebol!',
    logo: h => svg(h, `<rect x="0" y="1" width="150" height="38" rx="3" fill="#111"/><path d="M5 13h16M2 20h18M5 27h14" stroke="#ff5a00" stroke-width="3" stroke-linecap="round"/><text x="26" y="24" ${F} font-weight="900" font-style="italic" font-size="20" fill="#ff5a00" letter-spacing=".5">TURBO</text><text x="27" y="34.5" ${F} font-weight="700" font-style="italic" font-size="8.5" fill="#fff" letter-spacing="4">SPORTS</text>`),
    INICIO: 'Acelera! A Turbo Sports está no ar e a bola vai rolar!', FIM: 'Bandeirada final! Acabou o jogo na Turbo Sports!', INTERVALO: 'Pit stop! Intervalo na Turbo Sports.',
    F: { GOL: ['ACELERA! GOL do {T}! {a} pisou fundo!', 'Turbinado! {a} solta a bomba e é gol!', 'Pé no acelerador! {a} deixa a defesa na poeira! Gol!'], DIFICIL: ['Freio de mão puxado! {a} segura tudo!'], TRAVE: ['Bateu no poste! {a} quase capotou a trave!'], QUASE: ['Passou raspando! {a} quase fez!'], DRIBLE: ['Ultrapassagem! {a} passou por {b} pela direita!'] } },
  { id: 'bola', nome: 'Bola na Rede', tipo: 'Canal de notícias do futebol', desc: 'Jornalismo esportivo: dados, bastidores e informação', a: '#12894a', b: '#ffffff', c: '#063a20',
    vivo: 'AO VIVO', replay: 'O LANCE', intervalo: 'INTERVALO', fim: 'FIM DE JOGO', vinheta: 'Bola na Rede · tempo real', slogan: 'A notícia do futebol em tempo real',
    logo: h => svg(h, `<rect x="0" y="2" width="150" height="36" rx="18" fill="#12894a"/><circle cx="19" cy="20" r="13" fill="#fff"/><path d="M19 13.5l6 4.4-2.3 7h-7.4l-2.3-7z" fill="#0d3d24"/><path d="M19 7v6.5M25 17.9l6.3-2M22.7 24.9l3.8 5.3M15.3 24.9l-3.8 5.3M13 17.9l-6.3-2" stroke="#0d3d24" stroke-width="1.4"/><text x="38" y="25.5" ${F} font-weight="900" font-size="13.5" fill="#fff" textLength="104" lengthAdjust="spacingAndGlyphs">BOLA NA REDE</text>`),
    INICIO: 'Atualizando: a bola rolou! Acompanhe lance a lance no Bola na Rede.', FIM: 'Fim de jogo. Já tem análise, notas e números no Bola na Rede.', INTERVALO: 'Intervalo. Confira os números do primeiro tempo.',
    F: { GOL: ['Gol do {T}! {a} marca e a estatística agradece.', 'Atualiza o placar aí: {a} balança a rede para o {T}!', 'Informação confirmada: gol de {a}!'], DIFICIL: ['Defesa importante de {a}, que vai subir nas notas.'], QUASE: ['Chance clara desperdiçada por {a}.'], TRAVE: ['Na trave! O chute de {a} entra nas estatísticas, mas não no placar.'] } },
  { id: 'radio', nome: 'Rádio Arquibancada TV', tipo: 'Rádio que virou TV', desc: 'Raiz: narração de rádio, plantão esportivo e bordão de arquibancada', a: '#ffd400', b: '#111111', c: '#2a2300',
    vivo: 'NO AR', replay: 'OLHA O LANCE', intervalo: 'INTERVALO', fim: 'TERMINOU', vinheta: 'No ar: Rádio Arquibancada', slogan: 'A voz da arquibancada',
    logo: h => svg(h, `<rect x="0" y="1" width="150" height="38" rx="4" fill="#ffd400"/><rect x="12" y="7" width="11" height="17" rx="5.5" fill="#111"/><path d="M8 19a9.5 9.5 0 0 0 19 0M17.5 28.5V33M12 33h11" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"/><text x="34" y="21" ${F} font-weight="900" font-size="12.8" fill="#111" textLength="110" lengthAdjust="spacingAndGlyphs">ARQUIBANCADA</text><text x="34.5" y="33" ${F} font-weight="700" font-size="8" fill="#111" letter-spacing="2.4">RÁDIO • TV</text>`),
    INICIO: 'Está no ar a Rádio Arquibancada! Rola a bola, torcedor!', FIM: 'Teeerminou! Fica ligado na Arquibancada que a resenha continua!', INTERVALO: 'Intervalo! Plantão esportivo com os resultados da rodada.',
    F: { GOL: ['Gooool! Gol, gol, gol! É do {T}! {a}!', 'Que que é isso, {a}?! Gol do {T} na voz da Arquibancada!', 'Abre o microfone, torcida: {a} estufou a rede!'], DIFICIL: ['Segura, peão! {a} pegou no susto!'], TRAVE: ['No poste! Bateu e voltou, {a}!'], QUASE: ['Raspou! {a} quase deixou o seu!'], FORA: ['Pela linha de fundo! {a} não acertou.'], AMARELO: ['Amarelinho para {a}, pendurou!'] } }
];
const POR = {}; LISTA.forEach(e => { POR[e.id] = e; });
const PREMIUM = LISTA.find(e => e.premium), COMUNS = LISTA.filter(e => !e.premium);
// ---------- preferências (opções do jogo: emissora, qualidade e FPS) ----------
let lerOp = null, salvarOp = null;
function pref(k) {
  let o = lerOp ? lerOp() : null; if (!o && typeof document === 'undefined') return undefined; if (!o) { try { o = JSON.parse(raiz.localStorage && raiz.localStorage.getItem('wfm_opcoes')) || {}; } catch (e) { o = {}; } }
  return o[k];
}
function mudar(k, v) { if (!lerOp) return; const o = lerOp(); o[k] = v; if (salvarOp) salvarOp(); }
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
/* qual emissora passa o jogo: a escolhida nas opções; no automático, sorteia entre os canais da competição,
   e clássico, final ou jogo decisivo vai para a emissora premium. O mesmo jogo sempre cai no mesmo canal. */
function escolher(cfg) {
  cfg = cfg || {}; const p = cfg.emissora && cfg.emissora !== 'auto' ? cfg.emissora : pref('emissora'); if (p && POR[p]) return POR[p];
  const rg = cfg.regras || {}, comp = cfg.comp, fase = typeof comp === 'string' ? '' : comp ? comp.fase || comp.nome || '' : '';
  if (rg.classico || rg.decisivo || /final/i.test(String(fase))) return PREMIUM;
  const canais = (cfg.tv && cfg.tv.canais || []).map(n => LISTA.find(e => e.nome.toLowerCase() === String(n).toLowerCase())).filter(Boolean), v = canais.length ? canais : COMUNS;
  const casa = cfg.casa && cfg.casa.time ? cfg.casa.time.id : '', fora = cfg.fora && cfg.fora.time ? cfg.fora.time.id : '';
  return v[hash(`${cfg.seed}|${casa}|${fora}`) % v.length];
}
// ---------- tela de opções ----------
const escH = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const QUAL = [['auto', 'Automática (recomendada)'], ['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa (aparelho fraco)']];
function opcoes() {
  const atual = pref('emissora') || 'auto', q = pref('qualidade') || 'auto';
  return `<section class="painel"><h2>📺 Emissora da partida</h2><p class="pq fraco">Escolha o canal que passa os seus jogos. No automático, cada partida cai num canal diferente e os clássicos e finais passam no Prisma+. Os canais são inventados para o jogo.</p><div class="emissoras"><button type="button" data-emi="auto" aria-pressed="${atual === 'auto'}"><span class="em-logo em-dado" aria-hidden="true">🎲</span><b>Automático</b><small>Um canal diferente por jogo</small></button>${LISTA.map(e => `<button type="button" data-emi="${e.id}" aria-pressed="${atual === e.id}" style="--em-a:${e.a};--em-b:${e.b}"><span class="em-logo">${e.logo(30)}</span><b>${escH(e.nome)}</b><small>${escH(e.tipo)} · ${escH(e.desc)}</small></button>`).join('')}</div></section>
  <section class="painel"><h2>🎮 Gráficos e fluidez</h2><label class="campo">Qualidade dos gráficos 3D<select data-tq>${QUAL.map(([k, t]) => `<option value="${k}" ${q === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><p class="pq fraco">Na automática, o jogo mede a fluidez durante a partida e baixa a resolução, as sombras e a torcida sozinho se o aparelho não acompanhar. Alta deixa tudo no máximo; baixa é para celular mais simples.</p><label class="campo caixa"><input type="checkbox" data-tfps ${pref('mostrarFps') ? 'checked' : ''}>Mostrar a fluidez (FPS) no canto da partida</label></section>`;
}
function seletor() { // escolha rápida antes da partida
  const atual = pref('emissora') || 'auto';
  return `<label class="em-sel"><span>📺 Canal</span><select data-temi aria-label="Emissora da partida"><option value="auto" ${atual === 'auto' ? 'selected' : ''}>Automático</option>${LISTA.map(e => `<option value="${e.id}" ${atual === e.id ? 'selected' : ''}>${escH(e.nome)}</option>`).join('')}</select></label>`;
}
function usar(ler, salvar) { // o app passa como ler e salvar as opções dele
  lerOp = ler; salvarOp = salvar; if (usar.ok || typeof document === 'undefined') return; usar.ok = true;
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-emi]'); if (!b) return; mudar('emissora', b.dataset.emi); b.parentNode.querySelectorAll('[data-emi]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  document.addEventListener('change', ev => { const t = ev.target; if (!t || !t.matches) return; if (t.matches('[data-temi]')) mudar('emissora', t.value); else if (t.matches('[data-tq]')) mudar('qualidade', t.value); else if (t.matches('[data-tfps]')) mudar('mostrarFps', t.checked); });
}
WF.Transmissao = { LISTA, POR, escolher, pref, opcoes, seletor, usar, qualidade: () => pref('qualidade') || 'auto', mostrarFps: () => !!pref('mostrarFps') };
})(typeof window !== 'undefined' ? window : globalThis);
