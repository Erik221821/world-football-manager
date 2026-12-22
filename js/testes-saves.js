/* TESTE DOS SAVES: várias carreiras salvas lado a lado (slots) e a migração dos saves antigos.
   Usa um cofre à parte, com espaço falso: não mexe nas carreiras de verdade. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, K = WF.Carreira;
const falso = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
const ok = (c, msg) => { if (!c) throw new Error(msg); };
function teste() {
  const ls = falso(), cf = WF.Cofre.fabricar({ localStorage: ls });
  // saves de antes dos slots: um técnico e um jogador
  const T0 = K.nova({ seed: 31, curta: true, humanos: [{ nome: 'Antigo', clube: 'porto' }] }), J0 = K.novaJogador({ nome: 'Zé Antigo', pos: 'ATA', estilo: 'driblador', pe: 'E', num: 10, pele: 1, cabelo: 1, selecao: 'sel_bra', clube: K.clubesParaComecar()[0].id, idade: 18, seed: 5, curta: true });
  const vT = JSON.stringify(K.compactar(T0)), vJ = JSON.stringify(K.compactar(J0));
  const a = cf._adotar('wfm_save2', vT, 1), b = cf._adotar('wfm_jogador', vJ, 2); cf._adotar('wfm_save2', vT, 1); // a segunda vez não duplica
  ok(a && b && cf.lista().length === 2, 'os dois saves antigos deveriam virar 2 cartões');
  ok(cf.meta(a.id).tipo === 'tec' && cf.meta(b.id).tipo === 'eu', 'tipos trocados na migração');
  ok(cf.meta(a.id).nome === 'Antigo' && cf.meta(b.id).nome === 'Zé Antigo' && cf.meta(b.id).geral > 0 && cf.meta(a.id).clube && cf.meta(a.id).clube.id === 'porto', 'cartão sem nome, clube ou geral');
  const lido = K.expandir(cf.ler('wfm_save2')); ok(lido.slot === a.id && K.validar(lido) && lido.humanos[0].nome === 'Antigo', 'o save antigo não abre igual');
  // carreira nova: ganha outro slot e não apaga a antiga
  const T1 = K.nova({ seed: 32, curta: true, humanos: [{ nome: 'Novo', clube: 'porto' }] }); cf.gravar('wfm_save2', K.compactar(cf.marcar(T1)));
  ok(T1.slot && T1.slot !== a.id && cf.lista().length === 3, 'a carreira nova deveria ter o seu próprio slot');
  ok(cf.ler('wfm_save2').slot === T1.slot && cf.ativo('tec') === T1.slot, '"Continuar" deveria abrir a última jogada');
  ok(cf.lista()[0].id === T1.slot, 'a lista deveria vir da mais recente para a mais antiga');
  // salvar de novo vai para o mesmo slot
  T1.data = (T1.data || 0) + 1; cf.gravar('wfm_save2', K.compactar(cf.marcar(T1))); ok(cf.lista().length === 3 && cf.ler('wfm_save2').data === T1.data, 'salvar de novo criou outro slot');
  // apagar um save
  cf.apagarSlot(T1.slot); ok(cf.lista().length === 2 && cf.ativo('tec') === a.id, 'apagar deveria voltar à carreira anterior');
  // jogador que vira técnico continua no mesmo slot, agora como técnico
  const J1 = K.expandir(cf.ler('wfm_jogador')); cf.gravar('wfm_save2', K.compactar(cf.marcar(Object.assign(J1, { eu: undefined })))); ok(cf.meta(b.id).tipo === 'tec' && !cf.ativo('eu') && cf.lista().length === 2, 'virar técnico deveria só trocar o tipo do slot');
  ok(ls.getItem('wfm_slots') && JSON.parse(ls.getItem('wfm_slots'))[a.id], 'a lista dos saves não ficou guardada');
  return `migração sem duplicar, ${cf.lista().length} slots, nova carreira em slot próprio, "Continuar" na última jogada, apagar e trocar de tipo ok`;
}
if (WF.Testes) WF.Testes.LISTA.push(['SV1', 'Saves: várias carreiras salvas e migração dos saves antigos', teste]);
})(typeof window !== 'undefined' ? window : globalThis);
