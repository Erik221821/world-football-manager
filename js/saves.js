/* SAVES: tela "Carregar carreira" (cartões de cada carreira salva, técnico e jogador separados),
   aviso "💾 Salvo" no canto e salvamento automático quando a aba é fechada ou escondida.
   O armazenamento em si fica no cofre.js. */
(function (W) {
'use strict';
const WF = W.WFM, Cofre = () => WF.Cofre, U = () => WF.UI, K = () => WF.Carreira;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---------- visual ----------
const CSS = `
#salvo-aviso{position:fixed;right:.9rem;bottom:.9rem;z-index:60;background:rgba(12,23,34,.92);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:.35rem .8rem;font-size:.85rem;font-weight:700;pointer-events:none;opacity:0;transform:translateY(.6rem);transition:opacity .25s,transform .25s}
#salvo-aviso.on{opacity:1;transform:none}
.sv-pag{max-width:72rem;margin:0 auto}
.sv-abas{display:flex;gap:.5rem;flex-wrap:wrap;margin:0 0 1rem}
.sv-abas button{flex:1;min-width:9rem;font:inherit;font-weight:800;font-size:1.05rem;padding:.8rem 1rem;border-radius:12px;border:2px solid var(--linha,#34505f);background:var(--painel,#152636);color:inherit;cursor:pointer}
.sv-abas button[aria-pressed=true]{border-color:#f2b705;background:linear-gradient(180deg,rgba(242,183,5,.22),rgba(242,183,5,.06))}
.sv-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(15.5rem,1fr));gap:1rem}
.sv-card{position:relative;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:var(--painel,#152636);border:2px solid rgba(255,255,255,.12);box-shadow:0 6px 18px rgba(0,0,0,.35)}
.sv-card.recente{border-color:#f2b705}
.sv-abre{all:unset;cursor:pointer;display:block;padding:0 0 .7rem}
.sv-abre:focus-visible{outline:3px solid #f2b705;outline-offset:-3px}
.sv-faixa{display:flex;align-items:center;gap:.8rem;padding:.9rem 1rem .8rem;background:linear-gradient(135deg,var(--c1),var(--c2));min-height:5.2rem}
.sv-faixa .escudo{filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}
.sv-ico{font-size:3rem;line-height:1}
.sv-geral{margin-left:auto;text-align:center;background:rgba(12,23,34,.78);color:#fff;border-radius:10px;padding:.25rem .6rem;min-width:3.4rem}
.sv-geral b{display:block;font-size:1.7rem;line-height:1.05}
.sv-geral small{font-size:.7rem;font-weight:700;opacity:.85}
.sv-corpo{padding:.7rem 1rem 0}
.sv-corpo h3{margin:0 0 .15rem;font-size:1.2rem;line-height:1.2}
.sv-corpo p{margin:.15rem 0;font-size:.92rem}
.sv-quando{opacity:.75;font-size:.82rem!important}
.sv-novo{display:inline-block;margin:0 0 .35rem;background:#f2b705;color:#10202f;font-size:.7rem;font-weight:800;border-radius:999px;padding:.1rem .5rem}
.sv-botoes{display:flex;gap:.4rem;padding:0 1rem .9rem;flex-wrap:wrap}
.sv-botoes .btn{flex:1}
.sv-vazio{text-align:center;padding:2rem 1rem}
.sv-vazio p{font-size:1.05rem}
.sv-rodape{margin-top:1.2rem;opacity:.8;font-size:.9rem}
`;
const porCss = () => { if (document.getElementById('sv-css')) return; const s = document.createElement('style'); s.id = 'sv-css'; s.textContent = CSS; document.head.appendChild(s); };

// ---------- aviso "💾 Salvo" ----------
let tSalvo, faltouAvisado = false;
function mostrarSalvo() {
  let a = document.getElementById('salvo-aviso'); if (!a) { porCss(); a = document.createElement('div'); a.id = 'salvo-aviso'; a.setAttribute('aria-hidden', 'true'); a.textContent = '💾 Salvo'; document.body.appendChild(a); }
  a.classList.add('on'); clearTimeout(tSalvo); tSalvo = setTimeout(() => a.classList.remove('on'), 1600);
}
async function baixarSlot(id) {
  const m = Cofre().meta(id) || {}; let o = null; try { o = await Cofre().dados(id); } catch (e) { o = null; }
  if (!o) { const C = U() && U().C; if (C && C.slot === id) o = K().compactar(C); }
  if (!o) return U().avisar('Este save não pôde ser lido.');
  const nome = String(m.nome || 'carreira').normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 30) || 'carreira';
  U().baixar(`wfm-${m.tipo === 'eu' ? 'jogador' : m.tipo === 'copa' ? 'copa' : 'tecnico'}-${nome}-${m.temporada || ''}.json`, o); U().avisar('Arquivo baixado. Guarde-o bem!');
}
W.addEventListener('wfm-salvo', e => {
  const d = e.detail || {}; if (d.pronto) { const u = U(); if (u && !u.C && document.querySelector('main.inicio')) u.inicio(); return; } // a lista ficou pronta depois da tela inicial
  if (d.ok) return mostrarSalvo();
  if (faltouAvisado || !U()) return; faltouAvisado = true; // avisa uma vez por vez que o jogo é aberto
  U().perguntar('⚠️ Não deu para salvar', `<p>${d.motivo === 'grande' ? 'Esta carreira ficou grande demais para o espaço deste navegador.' : 'O navegador está sem espaço para guardar a carreira.'}</p><p><b>Para não perder nada, baixe o save em um arquivo agora.</b> Depois é só tocar em "📂 Carregar carreira" → "Abrir save de arquivo".</p><p class="pq fraco">Dica: apagar carreiras antigas que você não joga mais libera espaço.</p>`, [['💾 Baixar o save em arquivo', () => { baixarSlot(d.id); }, 'ouro'], ['Agora não', () => {}]]);
});

// ---------- salvar sozinho ao sair ----------
function salvarAoSair() {
  const u = U(); if (!u || !u.C) return; if (WF.Rede && WF.Rede.ativa) return; // na sala de amigos, quem salva é o dono da sala
  if (document.querySelector('.partida')) return; // no meio do jogo, a própria partida cuida de salvar o minuto
  try { u.salvar(); } catch (e) { /* tenta de novo na próxima */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') salvarAoSair(); });
W.addEventListener('pagehide', salvarAoSair);

// ---------- abrir uma carreira salva ----------
function abrirCarreira(C) { // igual aos botões "Continuar" do menu
  const u = U(), k = K(); u.C = C;
  if (C.eu) {
    const chegada = () => WF.TelaJogador.chegada(C, k.meuClube(C), null, 0);
    if (C.varzea && C.varzea.fim && C.varzea.livre && !C.varzea.escolheu && WF.CraqueTela) WF.CraqueTela.ofertas(chegada);
    else if (C.varzea && !C.varzea.fim && WF.CraqueTela) WF.CraqueTela.varzea(chegada); else WF.TelaJogador.hub();
  } else if (C.varzea && !C.varzea.fim && WF.CraqueTela) WF.CraqueTela.varzea(() => u.hub()); else u.hub();
}
async function abrirSlot(id, volta) {
  const u = U(), k = K(); u.avisar('Abrindo a carreira...'); let o = null;
  try { o = k.expandir(await Cofre().abrir(id)); if (o && !k.validar(o)) o = null; } catch (e) { o = null; }
  if (!o) return u.perguntar('Este save não abriu', '<p>Ele pode ter sido danificado. Se você tiver o arquivo guardado, use "Abrir save de arquivo".</p>', [['Voltar', () => {}, 'ouro'], ['🗑️ Apagar este save', () => { Cofre().apagarSlot(id); tela(volta); }]]);
  o.slot = id; abrirCarreira(o); u.avisar('Carreira carregada. Bom jogo!');
}

// ---------- tela "Carregar carreira" ----------
const ABAS = [['tec', '👔 Técnico'], ['eu', '⭐ Jogador'], ['copa', '🌍 Copa do Mundo']];
const quando = t => {
  if (!t) return ''; const d = new Date(t), h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dias = Math.round((hoje - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return dias <= 0 ? `hoje às ${h}` : dias === 1 ? `ontem às ${h}` : dias < 7 ? `há ${dias} dias` : d.toLocaleDateString('pt-BR');
};
const cor = (c, p) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : p;
function cartao(m, recente) {
  const V = WF.Visual, t = m.clube, ico = m.tipo === 'eu' ? '⭐' : m.tipo === 'copa' ? '🌍' : '👔';
  const esc1 = t && V && V.escudo ? V.escudo(t, 64) : `<span class="sv-ico" aria-hidden="true">${ico}</span>`;
  const selo = m.tipo === 'eu' && m.geral ? `<span class="sv-geral"><b>${esc(m.geral)}</b><small>${esc(m.pos || 'GERAL')}</small></span>` : m.tipo === 'tec' && typeof m.moral === 'number' ? `<span class="sv-geral"><b>${esc(m.moral)}</b><small>MORAL</small></span>` : '';
  const quem = m.tipo === 'eu' ? `${esc(t ? t.nome : 'Sem clube')}${m.idade ? ` · ${esc(m.idade)} anos` : ''}` : m.tipo === 'copa' ? esc(t ? t.nome : 'Copa do Mundo') : `${esc(t ? t.nome : 'Sem clube no momento')}${m.tecnicos > 1 ? ` · ${m.tecnicos} técnicos` : ''}`;
  return `<article class="sv-card ${recente ? 'recente' : ''}" style="--c1:${cor(t && t.cor, '#1d3a5c')};--c2:${cor(t && t.cor2, '#0c1722')}">
    <button class="sv-abre" data-abre="${esc(m.id)}" aria-label="Jogar a carreira de ${esc(m.nome || 'sem nome')}"><div class="sv-faixa">${esc1}${selo}</div>
    <div class="sv-corpo">${recente ? '<span class="sv-novo">ÚLTIMA JOGADA</span>' : ''}<h3>${esc(m.nome || 'Sem nome')}</h3><p>${quem}</p><p>📅 ${m.temporada ? `Temporada ${esc(m.temporada)}` : ''}${m.data ? ` · ${esc(m.data)}` : ''}</p>${m.carreira && m.tipo === 'tec' ? `<p class="fraco">${esc(m.carreira)}</p>` : ''}<p class="sv-quando">🕒 Jogado por último: ${quando(m.quando)}</p></div></button>
    <div class="sv-botoes"><button class="btn ouro" data-abre="${esc(m.id)}">▶ Jogar</button><button class="btn mini" data-baixa="${esc(m.id)}" title="Guardar uma cópia em arquivo">⬇️ Arquivo</button><button class="btn mini" data-apaga="${esc(m.id)}" title="Apagar este save">🗑️ Apagar</button></div></article>`;
}
let abaVista = null;
function tela(volta) {
  const u = U(); if (!u || !Cofre()) return; porCss(); const todos = Cofre().lista(), volte = volta || u.inicio;
  const aba = abaVista && (abaVista !== 'copa' || todos.some(m => m.tipo === 'copa')) ? abaVista : (todos[0] && todos[0].tipo) || 'tec';
  const abas = ABAS.filter(([k]) => k !== 'copa' || todos.some(m => m.tipo === 'copa')), lista = todos.filter(m => m.tipo === aba), ult = Cofre().ativo(aba);
  const vazio = `<section class="painel sv-vazio"><p>${aba === 'eu' ? 'Você ainda não tem carreira de jogador salva.' : aba === 'copa' ? 'Nenhuma Copa do Mundo em andamento.' : 'Você ainda não tem carreira de técnico salva.'}</p><button class="btn ouro" data-nova>${aba === 'eu' ? '⭐ Criar meu jogador' : '🏆 Começar uma carreira'}</button></section>`;
  u.tela(u.cabecalho('📂 Carregar carreira', 'Menu') + `<main class="pagina sv-pag">
    <p class="dica-moral">💾 O jogo <b>salva sozinho</b> depois de cada jogo, de cada data e quando você fecha. Toque numa carreira para continuar de onde parou.</p>
    <div class="sv-abas" role="group" aria-label="Tipo de carreira">${abas.map(([k, n]) => `<button data-aba="${k}" aria-pressed="${k === aba}">${n} (${todos.filter(m => m.tipo === k).length})</button>`).join('')}</div>
    ${lista.length ? `<div class="sv-grade">${lista.map(m => cartao(m, m.id === ult)).join('')}</div>` : vazio}
    <div class="acoes" style="margin-top:1.2rem">${lista.length && aba !== 'copa' ? `<button class="btn" data-nova>${aba === 'eu' ? '➕ Novo jogador' : '➕ Nova carreira de técnico'}</button>` : ''}<button class="btn" id="svImp">📥 Abrir save de arquivo</button></div>
    <p class="sv-rodape" id="svEsp">${todos.length} ${todos.length === 1 ? 'carreira salva' : 'carreiras salvas'} neste aparelho.</p></main>`);
  u.aoVoltar(volte);
  u.$$('[data-aba]').forEach(b => b.onclick = () => { abaVista = b.dataset.aba; tela(volta); });
  u.$$('[data-abre]').forEach(b => b.onclick = () => abrirSlot(b.dataset.abre, volta));
  u.$$('[data-baixa]').forEach(b => b.onclick = () => baixarSlot(b.dataset.baixa));
  u.$$('[data-apaga]').forEach(b => b.onclick = () => { const m = Cofre().meta(b.dataset.apaga) || {}; u.perguntar('Apagar este save?', `<p>A carreira de <b>${esc(m.nome || 'sem nome')}</b>${m.clube ? ` (${esc(m.clube.nome)})` : ''} será apagada deste aparelho. <b>Não dá para desfazer.</b></p><p>Se quiser guardar uma cópia, toque antes em "⬇️ Arquivo".</p>`, [['Cancelar', () => {}, 'ouro'], ['🗑️ Apagar para sempre', () => { Cofre().apagarSlot(m.id); u.avisar('Save apagado.'); tela(volta); }, 'vermelho']]); });
  u.$$('[data-nova]').forEach(b => b.onclick = () => aba === 'eu' && WF.TelaJogador ? WF.TelaJogador.criar('') : aba === 'copa' ? u.inicio() : u.novaCarreira());
  u.$('#svImp').onclick = () => u.abrirArquivo(u.importarSave);
  Cofre().ocupado().then(e => { const p = u.$('#svEsp'); if (e && e.total && p && p.isConnected) p.textContent += ` Espaço usado pelo jogo: ${(e.usado / 1048576).toFixed(1).replace('.', ',')} MB de ${e.total > 1073741824 ? (e.total / 1073741824).toFixed(1).replace('.', ',') + ' GB' : Math.round(e.total / 1048576) + ' MB'} disponíveis.`; });
}

WF.Saves = { tela, abrirSlot, abrirCarreira, baixarSlot, mostrarSalvo, temAlgum: () => !!(Cofre() && Cofre().lista().length) };
})(window);
