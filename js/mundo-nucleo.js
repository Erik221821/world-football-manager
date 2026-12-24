/* NÚCLEO DO MUNDO ABERTO: o encaixe onde cada assunto da cidade (polícia, gangues, missões, autoescola, casas...) se liga sem mexer na tela.
   Um assunto se registra com:  WFM.MundoModulos.push({ id, ordem, criar(api) { return { ... }; } });   (ordem menor = vem antes)
   e devolve só o que usar:
     antes(dt, c)      antes de andar e dirigir (c = controles; pode mudar c.x, c.acel, c.novo.usar...)
     quadro(dt, c)     a cada quadro sem painel aberto
     povo(gente, dt)   desenhar gente leve (WFM.Multidao)          frota(frota)   desenhar veículos leves (WFM.Veiculos3D)
     perto()           { ico, nome, ordem } do que dá para usar com E agora, ou null          usar()   apertou E no que o perto() mostrou
     carro()           apertou F; devolver true se resolveu (entrar, roubar...)
     hud()             texto curto no alto ou ''          blips()  [{ x, z, ico, cor, r, pisca, sempre }] no radar
     celular()         [{ ico, nome, abrir }] botões do celular          fechar()  saiu do mundo aberto
   api: tudo o que a tela tem (E, C, CD, s, g, H, st, npcs, veics...) e mais o que está abaixo.
   Acontecimentos (api.on / api.emit): 'crime' { tipo, x, z, grav, alvo } · 'ferido' { q, de } · 'nocaute' { de } · 'roubou' { v } · 'entrou' { v } · 'saiu' { v } · 'tiro' { x, z, meu } · 'procurado' { n } · 'missao' { id, ok } · 'cidade' { de, para } · 'dinheiro' */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, lim = (v, a, b) => Math.min(b, Math.max(a, v));
WF.MundoModulos = WF.MundoModulos || [];
/* base = o que a tela entrega. Devolve { api, chama, primeiro, junta, fechar } */
function criar(base) {
  const { E, st } = base, ouve = {}, mods = [], teclas = {}, botoes = []; let fechado = false;
  if (!(E.vida > 0)) E.vida = 100; if (typeof E.colete !== 'number') E.colete = 0;
  const erro = (m, e) => { m.falhas = (m.falhas || 0) + 1; if (m.falhas < 4) console.error('mundo/' + m.id, e); if (m.falhas > 40) m.fora = 1; }; // um assunto com defeito não derruba a cidade
  const api = { ...base, mods, vidaMax: 100,
    on(ev, fn) { (ouve[ev] = ouve[ev] || []).push(fn); }, emit(ev, d) { for (const fn of ouve[ev] || []) try { fn(d || {}); } catch (e) { console.error('mundo/' + ev, e); } },
    modulo: id => { const m = mods.find(q => q.id === id); return m && m.p; },
    crime(tipo, d) { api.emit('crime', { tipo, x: st.x, z: st.z, grav: 1, ...d }); },
    ferir(q, d) { if (st.fora || st.painel || st.dentro && !(d && d.dentro) || st.imune > 0 || !(q > 0)) return; const c = Math.min(E.colete, q * .7); E.colete -= c; E.vida = lim(E.vida - (q - c), 0, api.vidaMax); st.dor = 1; api.emit('ferido', { q, ...d }); if (E.vida <= 0) { st.fora = 1; api.emit('nocaute', { ...d }); if (st.fora && !(ouve.nocaute || []).length) api.levantar(); } },
    curar(q) { E.vida = lim(E.vida + q, 0, api.vidaMax); }, levantar(v) { E.vida = v || api.vidaMax; st.fora = 0; st.imune = 4; },
    tecla(cod, fn) { teclas[cod] = fn; }, // ex.: api.tecla('KeyG', () => ...). Já usadas: WASD, setas, E, F, M, P, Esc, Shift, Espaço
    botao(b) { botoes.push(b); if (base.novoBotao) base.novoBotao(b); } }; // botão de toque: { id, ico, nome, mostra: () => bool, fn }
  for (const d of WF.MundoModulos.slice().sort((a, b) => (a.ordem || 50) - (b.ordem || 50))) { const m = { id: d.id, p: null }; try { m.p = d.criar(api) || {}; mods.push(m); } catch (e) { console.error('mundo/' + d.id, e); } }
  const chama = (nome, a, b) => { for (const m of mods) if (!m.fora && m.p[nome]) try { m.p[nome](a, b); } catch (e) { erro(m, e); } };
  const primeiro = nome => { for (const m of mods) if (!m.fora && m.p[nome]) try { const r = m.p[nome](); if (r) return { r, m }; } catch (e) { erro(m, e); } return null; };
  const junta = nome => { const l = []; for (const m of mods) if (!m.fora && m.p[nome]) try { const r = m.p[nome](); if (r) l.push(...(Array.isArray(r) ? r : [r])); } catch (e) { erro(m, e); } return l; };
  const perto = () => { let b = null; for (const m of mods) if (!m.fora && m.p.perto) try { const r = m.p.perto(); if (r && (!b || (r.ordem || 50) < (b.r.ordem || 50))) b = { r, m }; } catch (e) { erro(m, e); } return b; };
  const aperta = ev => { if (ev.repeat || st.painel || fechado || /INPUT|SELECT|TEXTAREA/.test((ev.target && ev.target.tagName) || '')) return; const f = teclas[ev.code]; if (f) f(ev); }; if (raiz.addEventListener) raiz.addEventListener('keydown', aperta);
  const passo = dt => { if (st.imune > 0) st.imune -= dt; if (st.dor > 0) st.dor = Math.max(0, st.dor - dt * 1.6); };
  return { api, mods, chama, primeiro, junta, perto, passo, botoes, fechar() { fechado = true; if (raiz.removeEventListener) raiz.removeEventListener('keydown', aperta); chama('fechar'); } };
}
WF.MundoNucleo = { criar };
})(typeof window !== 'undefined' ? window : globalThis);
