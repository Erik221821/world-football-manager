/* ESCUDOS DA PESSOA: lê imagens que ela escolhe no próprio aparelho e usa no escudo e na camisa de cada clube.
   Nada é baixado e nada sai do computador. Ficam guardadas no navegador, fora do save. */
(function (W) {
'use strict';
const D = W.WFM.Dados, V = W.WFM.Visual, BANCO = 'wfm_escudos', CASA = 'img';
let bd = null; const abrir = () => bd || (bd = new Promise((ok, no) => { if (!W.indexedDB) return no(new Error('sem banco')); const r = W.indexedDB.open(BANCO, 1); r.onupgradeneeded = () => r.result.createObjectStore(CASA); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const usar = async (modo, fn) => { const b = await abrir(); return new Promise((ok, no) => { const t = b.transaction(CASA, modo), r = fn(t.objectStore(CASA)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
const VAZIAS = new Set(['fc', 'ec', 'ac', 'sc', 'cr', 'se', 'cf', 'afc', 'clube', 'club', 'futebol', 'football', 'logo', 'logotipo', 'escudo', 'badge', 'crest', 'png', 'svg', 'hd', 'oficial', 'official', 'de', 'do', 'da', 'the', 'vector', 'icon', 'transparent', 'copia']);
const palavras = s => String(s).replace(/\.[a-z0-9]{2,4}$/i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(x => x && !VAZIAS.has(x) && !/^\d+$/.test(x));
function achar(nome, times) { // acha o clube pelo nome do arquivo: "flamengo.png", "Logo-Real-Madrid.webp"
  const p = palavras(nome), j = p.join(''); if (!j) return null; let melhor = null;
  for (const t of times) { const q = palavras(t.nome), n = q.join(''); let v = 0; if (n === j) v = 100; else if (q.length && q.every(x => p.includes(x))) v = 60 + n.length; else if (p.every(x => q.includes(x)) && j.length >= 4) v = 40 + j.length - (q.length - p.length) * 4; else if (String(t.sigla).toLowerCase() === j) v = 20; if (v && (!melhor || v > melhor.v)) melhor = { t, v }; } return melhor && melhor.t;
}
const ler = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });
async function reduzir(src) { // no máximo 160 px, com fundo transparente, para pesar pouco
  const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error('imagem inválida')); i.src = src; }); const w = i.naturalWidth || 160, h = i.naturalHeight || 160, k = Math.min(1, 160 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const p = c.toDataURL('image/webp', .9); return /^data:image\/webp/.test(p) ? p : c.toDataURL('image/png');
}
const bom = v => typeof v === 'string' && /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 400000;
const Escudos = {
  achar, total: () => Object.keys(V.IMAGENS).length, tem: id => !!V.IMAGENS[id],
  async carregar() { try { const b = await abrir(); await new Promise((ok, no) => { const r = b.transaction(CASA).objectStore(CASA).openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(); if (bom(c.value)) V.IMAGENS[c.key] = c.value; c.continue(); }; r.onerror = () => no(r.error); }); } catch (e) { /* sem banco, ficam os escudos desenhados pelo jogo */ } return Escudos.total(); },
  async guardar(id, dados) { if (!bom(dados)) throw new Error('imagem inválida'); V.IMAGENS[id] = dados; try { await usar('readwrite', s => s.put(dados, id)); } catch (e) { /* vale só até fechar o jogo */ } },
  async tirar(id) { if (id) delete V.IMAGENS[id]; else for (const k in V.IMAGENS) delete V.IMAGENS[k]; try { await usar('readwrite', s => id ? s.delete(id) : s.clear()); } catch (e) { /* nada guardado */ } },
  async importar(arquivos, times, id) { // id: força todas para um clube só
    const certos = [], sobra = []; for (const f of arquivos) { if (!/^image\//.test(f.type) && !/\.(png|jpe?g|webp|svg|gif)$/i.test(f.name)) continue; const t = id ? times.find(x => x.id === id) : achar(f.name, times); if (!t) { sobra.push(f.name); continue; } try { await Escudos.guardar(t.id, await reduzir(await ler(f))); certos.push(t.nome); } catch (e) { sobra.push(f.name); } } return { certos, sobra };
  },
  pacote: () => ({ tipo: 'wfm-logos', versao: 1, imagens: { ...V.IMAGENS } }),
  async abrirPacote(o) { if (!o || o.tipo !== 'wfm-logos' || !o.imagens) return 0; const ids = new Set(D.TIMES.map(t => t.id).concat((D.SELECOES || []).map(s => s.id))); let n = 0; for (const id in o.imagens) if (ids.has(id) && bom(o.imagens[id])) { await Escudos.guardar(id, o.imagens[id]); n++; } return n; }
};
W.WFM.Escudos = Escudos;
})(window);
