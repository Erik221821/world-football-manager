/* TELA DO LEILÃO: lista dos leilões da janela e a sala de lances, com o martelo contando "dou-lhe uma, dou-lhe duas". */
(function (W) {
'use strict';
const WF = W.WFM, { Motor: M, Carreira: K, Visual: V } = WF, U = () => WF.UI;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), $ = (s, p) => (p || document.getElementById('app')).querySelector(s), $$ = (s, p) => [...(p || document.getElementById('app')).querySelectorAll(s)];
let relogio = null;

function lista(el) {
  const C = U().C, h = U().H(), v = K.leiloes(C), aberta = K.janela(C);
  el.innerHTML = `<section class="painel"><h2>🔨 Leilão de jogadores</h2><p class="fraco">${aberta ? 'Na janela, alguns clubes colocam jogadores em leilão. Os outros clubes dão lances até o limite de cada um. Quem der o maior lance leva. Para leiloar um jogador seu, use o botão 🔨 na aba Vender.' : 'A janela está fechada. Os leilões voltam na próxima janela.'}</p>
  ${v.length ? `<div class="leiloes">${v.map(l => { const x = K.indice(C).get(l.jogador), j = x.j, t = x.t; return `<div class="leilao-card">${V.escudo(t, 40)}<div><b>${esc(j.nome)}</b><small>${esc(K.funcao ? K.funcao(j) : j.pos)} · ${j.idade} anos · geral <b>${M.geral(j)}</b> · ${esc(t.nome)}</small><small>Valor ${K.dinheiro(K.valor(j))} · lance mínimo <b>${K.dinheiro(l.min)}</b> · termina em ${Math.max(1, l.fim - C.data + 1)} data${l.fim - C.data ? 's' : ''}</small></div><button class="btn ouro" data-le="${l.id}">Entrar no leilão</button></div>`; }).join('')}</div>` : `<p class="pq fraco">${aberta ? 'Nenhum leilão agora. Avance uma data.' : ''}</p>`}</section>`;
  $$('[data-le]', el).forEach(b => b.onclick = () => { const st = K.abrirLeilao(C, h, +b.dataset.le); if (st.erro) return U().avisar(st.erro); sala(st, () => U().hub('mercado')); });
}
function sala(st, volta) {
  const C = U().C, h = U().H(), j = K.jogador(C, st.jogador), de = K.time(C, st.de), meu = K.time(C, h.clube); let conta = 0; clearInterval(relogio);
  const pinta = () => {
    const lid = st.lider ? K.time(C, st.lider) : null, vivos = st.rivais.filter(x => !x.fora), eu = st.lider === h.clube, prox = st.lider ? st.lance + Math.max(5, Math.round(st.lance * .05 / 5) * 5) : st.lance;
    U().tela(U().cabecalho('🔨 Leilão', 'Sair') + `<main class="pagina"><section class="proximo leilao-sala"><div class="acoes">${U().carta ? U().carta(j, de) : ''}<div style="flex:1;min-width:15rem"><h2>${esc(j.nome)}</h2><p>${j.idade} anos · geral <b>${M.geral(j)}</b> · do ${esc(de.nome)} · valor ${K.dinheiro(K.valor(j))}</p>
    <div class="lance-atual"><small>${st.fim ? 'Lance final' : 'Lance atual'}</small><b>${K.dinheiro(st.lance)}</b><span>${lid ? `${V.escudo(lid, 26)} ${esc(lid.nome)}${eu ? ' (você)' : ''}` : 'Ninguém deu lance ainda'}</span></div>
    ${st.fim ? `<p class="grande">${esc(st.log[0])}</p><button class="btn ouro" id="lv">Voltar ao mercado</button>` : `<p class="martelo">${['', '🔨 Dou-lhe uma...', '🔨🔨 Dou-lhe duas...', '🔨🔨🔨 Dou-lhe três!'][conta]}</p><div class="acoes"><button class="btn ouro" data-l="0" ${eu || meu.caixa < prox ? 'disabled' : ''}>Lance de ${K.dinheiro(prox)}</button><button class="btn" data-l="${Math.max(5, Math.round(prox * .1 / 5) * 5)}" ${eu || meu.caixa < prox * 1.1 ? 'disabled' : ''}>+10%</button><button class="btn" data-l="${Math.max(5, Math.round(prox * .25 / 5) * 5)}" ${eu || meu.caixa < prox * 1.25 ? 'disabled' : ''}>+25%</button><button class="btn" id="ld">${eu ? 'Esperar o martelo' : 'Desistir'}</button></div><p class="pq fraco">Seu caixa: ${K.dinheiro(meu.caixa)} · ${vivos.length} clube${vivos.length === 1 ? '' : 's'} na disputa: ${vivos.map(x => esc(K.time(C, x.id).sigla || K.time(C, x.id).nome)).join(', ') || 'nenhum'}</p>`}
    </div></div><ul class="leilao-log">${st.log.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section></main>`);
    U().aoVoltar(() => { clearInterval(relogio); if (!st.fim) K.passarLeilao(C, h, st); U().salvar(); volta(); });
    const lv = $('#lv'); if (lv) lv.onclick = () => { U().salvar(); volta(); };
    $$('[data-l]').forEach(b => b.onclick = () => { conta = 0; K.lanceLeilao(C, h, st, +b.dataset.l); if (st.fim) { clearInterval(relogio); U().salvar(); } pinta(); });
    const d = $('#ld'); if (d) d.onclick = () => { clearInterval(relogio); K.passarLeilao(C, h, st); U().salvar(); pinta(); };
  };
  relogio = setInterval(() => { if (st.fim || !document.querySelector('.leilao-sala')) return clearInterval(relogio); conta++; if (conta >= 3) { clearInterval(relogio); if (st.lider === h.clube) K.fecharLeilao(C, h, st); else K.passarLeilao(C, h, st); U().salvar(); } pinta(); }, 2600);
  pinta();
}
function leiloarMeu(j, volta) {
  const C = U().C, h = U().H(), min = Math.round(K.valor(j) * .7 / 5) * 5;
  U().perguntar(`Leiloar ${j.nome}?`, `<p>Os clubes interessados dão lances e o maior leva na hora. Lance mínimo: <b>${K.dinheiro(min)}</b> (70% do valor).</p>`, [['Cancelar', () => {}], ['🔨 Leiloar', () => { const r = K.leiloarMeu(C, h, j.id, min); U().salvar(); if (r.erro) return U().avisar(r.erro); U().perguntar('🔨 Vendido!', `<p><b>${esc(j.nome)}</b> vai para o <b>${esc(r.para)}</b> por <b>${K.dinheiro(r.valor)}</b>.</p><ul class="leilao-log">${r.log.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, [['Ok', volta, 'ouro']]); }, 'ouro']]);
}
WF.LeilaoTela = { lista, sala, leiloarMeu };
})(window);
