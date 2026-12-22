/* COFRE: guarda as carreiras no banco de dados do próprio navegador (IndexedDB), que cabe bem mais que o espaço comum.
   A leitura é feita uma vez ao abrir; se o banco não existir, usa o espaço comum (localStorage). Nada sai do aparelho. */
(function (W) {
'use strict';
const BANCO = 'wfm_saves', CASA = 'saves', CHAVES = ['wfm_save2', 'wfm_copa', 'wfm_jogador'], mem = {}; let bd = null, fila = Promise.resolve();
const abrir = () => bd || (bd = new Promise((ok, no) => { if (!W.indexedDB) return no(new Error('sem banco')); const r = W.indexedDB.open(BANCO, 1); r.onupgradeneeded = () => r.result.createObjectStore(CASA); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const por = async (k, v) => { const b = await abrir(); return new Promise((ok, no) => { const t = b.transaction(CASA, 'readwrite'); if (v === null) t.objectStore(CASA).delete(k); else t.objectStore(CASA).put(v, k); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => no(t.error); }); };
const local = { ler: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, por: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, tirar: k => { try { localStorage.removeItem(k); } catch (e) { /* sem espaço comum */ } } };
W.WFM.Cofre = {
  async carregar() { // traz o que estava no espaço comum para o banco, sem perder nada
    try { const b = await abrir(); await new Promise((ok, no) => { const t = b.transaction(CASA), s = t.objectStore(CASA); CHAVES.forEach(k => { const r = s.get(k); r.onsuccess = () => { if (typeof r.result === 'string') mem[k] = r.result; }; }); t.oncomplete = ok; t.onerror = () => no(t.error); }); } catch (e) { /* sem banco: só o espaço comum */ }
    for (const k of CHAVES) { const v = local.ler(k); if (!v) continue; mem[k] = v; try { await por(k, v); local.tirar(k); } catch (e) { /* fica onde está */ } }
  },
  ler(k) { try { const v = mem[k] || local.ler(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  gravar(k, obj, falhou) { const v = JSON.stringify(obj); mem[k] = v; fila = fila.then(() => mem[k] === v ? por(k, v) : null).catch(() => { if (!local.por(k, v)) falhou(); }); return true; }, // só a última versão é gravada
  apagar(k) { delete mem[k]; local.tirar(k); fila = fila.then(() => por(k, null)).catch(() => {}); },
  esperar: () => fila
};
})(window);
