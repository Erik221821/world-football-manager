/* COFRE: guarda as carreiras no banco de dados do próprio navegador (IndexedDB), que cabe bem mais que o espaço comum.
   Cada carreira tem o seu próprio espaço (slot): começar uma carreira nova nunca apaga as outras.
   As chaves antigas (wfm_save2 = técnico, wfm_jogador = jogador, wfm_copa = Copa) continuam valendo:
   ler/gravar com elas usa a ÚLTIMA carreira daquele tipo que foi jogada. As carreiras são guardadas comprimidas (gzip).
   Se o banco não existir, usa o espaço comum (localStorage). Nada sai do aparelho. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {};
const BANCO = 'wfm_saves', VELHA = 'saves', SLOTS = 'slots', META = 'meta';
const TIPOS = { wfm_save2: 'tec', wfm_jogador: 'eu', wfm_copa: 'copa' }, CHAVES = Object.keys(TIPOS);
const LS_META = 'wfm_slots', LS_ATIVO = 'wfm_slot_ativo', LS_MIGROU = 'wfm_slots_migrados', LS_SLOT = id => 'wfm_slot_' + id;
const LIMITE_LOCAL = 4.6e6; // o espaço comum guarda uns 5 milhões de letras, somando tudo

function fabricar(raiz) { // um cofre por ambiente (o jogo usa um; os testes criam outro, com espaço falso)
let metas = {}, ativo = {}, migrados = {}, mem = {}, pend = {}, bd = null, semBanco = false, pronto = false, fila = Promise.resolve();

// ---------- espaço comum ----------
const LS = () => { try { return raiz.localStorage || null; } catch (e) { return null; } };
const local = {
  ler: k => { try { const s = LS(); return s ? s.getItem(k) : null; } catch (e) { return null; } },
  por: (k, v) => { try { const s = LS(); if (!s) return false; s.setItem(k, v); return true; } catch (e) { return false; } },
  tirar: k => { try { const s = LS(); if (s) s.removeItem(k); } catch (e) { /* sem espaço comum */ } },
  json: (k, pad) => { try { return JSON.parse(local.ler(k)) || pad; } catch (e) { return pad; } }
};
const guardarIndice = () => { local.por(LS_META, JSON.stringify(metas)); local.por(LS_ATIVO, JSON.stringify(ativo)); local.por(LS_MIGROU, JSON.stringify(migrados)); };

// ---------- banco (IndexedDB) ----------
const abrir = () => bd || (bd = new Promise((ok, no) => {
  if (!raiz.indexedDB) return no(new Error('sem banco')); let r; try { r = raiz.indexedDB.open(BANCO, 2); } catch (e) { return no(e); }
  r.onupgradeneeded = () => { const b = r.result; [VELHA, SLOTS, META].forEach(n => { if (!b.objectStoreNames.contains(n)) b.createObjectStore(n); }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('banco ocupado'));
}));
const tx = async (lojas, modo, fn) => { const b = await abrir(); return new Promise((ok, no) => { const t = b.transaction(lojas, modo), res = fn(t); t.oncomplete = () => ok(res && 'result' in res ? res.result : res); t.onerror = t.onabort = () => no(t.error || new Error('falhou')); }); };
const bdPegar = (loja, k) => tx([loja], 'readonly', t => t.objectStore(loja).get(k));
const bdTodos = loja => tx([loja], 'readonly', t => { const s = t.objectStore(loja), out = {}; const c = s.openCursor(); c.onsuccess = () => { const x = c.result; if (x) { out[x.key] = x.value; x.continue(); } }; return { get result() { return out; } }; });

// ---------- compressão (gzip nativo do navegador) ----------
const temGzip = () => typeof raiz.CompressionStream === 'function' && typeof raiz.Response === 'function' && typeof raiz.Blob === 'function';
// quem comprime é um ajudante fora do jogo (Worker): a tela não engasga ao salvar. Se o navegador não deixar, comprime aqui mesmo, como antes.
let ajuda = null, nAjuda = 0; const esperam = new Map(), semAjuda = () => { ajuda = false; for (const f of esperam.values()) f(null); esperam.clear(); };
function comAjuda(txt) {
  if (ajuda === false || typeof raiz.Worker !== 'function' || !raiz.URL || !raiz.URL.createObjectURL) return Promise.resolve(null);
  return new Promise(ok => { try {
    if (!ajuda) { const u = raiz.URL.createObjectURL(new Blob(["onmessage=async e=>{try{const s=new Blob([e.data.txt]).stream().pipeThrough(new CompressionStream('gzip')),d=new Uint8Array(await new Response(s).arrayBuffer());postMessage({n:e.data.n,d},[d.buffer])}catch(x){postMessage({n:e.data.n})}}"], { type: 'text/javascript' })); ajuda = new raiz.Worker(u); ajuda.onerror = semAjuda; ajuda.onmessage = e => { const f = esperam.get(e.data.n); esperam.delete(e.data.n); if (f) f(e.data.d || null); }; }
    const n = ++nAjuda, rel = setTimeout(() => { if (esperam.has(n)) semAjuda(); }, 8000); esperam.set(n, d => { clearTimeout(rel); ok(d); }); ajuda.postMessage({ n, txt });
  } catch (e) { semAjuda(); ok(null); } });
}
async function comprimir(txt) {
  if (!temGzip()) return { z: 0, d: txt }; const d = await comAjuda(txt); if (d) return { z: 1, d };
  try { const s = new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip')); return { z: 1, d: new Uint8Array(await new Response(s).arrayBuffer()) }; } catch (e) { return { z: 0, d: txt }; }
}
async function descomprimir(p) {
  if (!p) return null; if (typeof p === 'string') return p; if (!p.z) return p.d;
  const s = new Blob([p.d]).stream().pipeThrough(new DecompressionStream('gzip')); return new Response(s).text();
}
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const paraTexto = p => p.z ? 'gz:' + b64(p.d) : 'tx:' + p.d, deTexto = t => !t ? null : t.startsWith('gz:') ? { z: 1, d: deB64(t.slice(3)) } : t.startsWith('tx:') ? { z: 0, d: t.slice(3) } : { z: 0, d: t };
const tamanho = p => p.z ? p.d.length : p.d.length;

// ---------- resumo que aparece no cartão ----------
const tipoDe = C => C && C.soCopa ? 'copa' : C && C.eu ? 'eu' : 'tec';
const mini = t => t ? { id: t.id, nome: t.nome, sigla: t.sigla, cor: t.cor, cor2: t.cor2, criado: t.criado || undefined, esc: t.esc || undefined } : null;
// monta o texto do save aos poucos (um clube por vez, 4 ms de cada vez), para a tela não engasgar. Quem precisar do texto antes recebe na hora.
const montar = obj => { const P = [], falta = []; let i = 0, v = null; for (const k in obj) { const x = obj[k]; if (Array.isArray(x) && x.length > 20 && (k === 'times' || k === 'selecoes' || k === 'livres')) { P.push(JSON.stringify(k) + ':['); x.forEach((y, n) => { if (n) P.push(','); falta.push(P.length); P.push(y); }); P.push('],'); } else { const s = JSON.stringify(x); if (s !== undefined) P.push(JSON.stringify(k) + ':' + s + ','); } }
  const um = () => { const n = falta[i++], s = JSON.stringify(P[n]); P[n] = s === undefined ? 'null' : s; }, fim = () => { while (i < falta.length) um(); if (v === null) { v = '{' + P.join('').replace(/,$/, '') + '}'; P.length = 0; } return v; };
  return { texto: fim, async aosPoucos() { while (i < falta.length) { const t = Date.now(); do um(); while (i < falta.length && Date.now() - t < 4); await new Promise(ok => setTimeout(ok, 0)); } return fim(); } }; };
function resumo(C) {
  const K = WF.Carreira, M = WF.Motor, r = { tipo: tipoDe(C) };
  try { r.carreira = C.nome; } catch (e) { /* sem nome */ }
  try { r.temporada = K.ano(C); } catch (e) { /* sem ano */ }
  try { r.data = K.nomeData(C); } catch (e) { /* sem data */ }
  try {
    if (r.tipo === 'eu') { const j = K.eu(C); r.nome = j.nome; r.geral = M.geral(j); r.pos = j.pos; r.idade = j.idade; r.clube = mini(K.meuClube(C)); }
    else { const hs = C.humanos || [], h = hs[0]; r.nome = hs.map(x => x.nome).join(' · '); r.tecnicos = hs.length; r.clube = mini(h && h.clube && K.time(C, h.clube)); if (h && typeof h.rep === 'number') r.moral = Math.round(h.rep); }
  } catch (e) { /* save diferente: o cartão mostra o que der */ }
  return r;
}
const novoId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const assinatura = v => { let h = 7; for (let i = 0; i < v.length; i += 97) h = (h * 31 + v.charCodeAt(i)) >>> 0; return v.length + ':' + h; };
const ultimoDo = (tipo, fora) => Object.values(metas).filter(m => m.tipo === tipo && m.id !== fora).sort((a, b) => b.quando - a.quando)[0];
const avisarSalvo = d => { try { if (raiz.dispatchEvent && typeof CustomEvent === 'function') raiz.dispatchEvent(new CustomEvent('wfm-salvo', { detail: d })); } catch (e) { /* sem tela */ } };

// ---------- escrever e ler um slot ----------
async function escrever(id, txt, meta) {
  const p = await comprimir(txt);
  if (!semBanco) {
    try { await tx([SLOTS, META], 'readwrite', t => { t.objectStore(SLOTS).put(p, id); t.objectStore(META).put(meta, id); }); local.tirar(LS_SLOT(id)); return { ok: true, onde: 'banco', bytes: tamanho(p) }; }
    catch (e) { /* banco cheio ou fechado: tenta o espaço comum */ }
  }
  const t = paraTexto(p); if (t.length > LIMITE_LOCAL) return { ok: false, motivo: 'grande', bytes: t.length };
  return local.por(LS_SLOT(id), t) ? { ok: true, onde: 'local', bytes: t.length } : { ok: false, motivo: 'cheio', bytes: t.length };
}
const texto = id => { const m = mem[id]; return m && m.texto ? mem[id] = m.texto() : m; };
async function buscar(id) {
  if (mem[id]) return texto(id);
  let p = null; if (!semBanco) try { p = await bdPegar(SLOTS, id); } catch (e) { /* sem banco */ }
  if (!p) p = deTexto(local.ler(LS_SLOT(id)));
  const txt = await descomprimir(p); if (txt) mem[id] = txt; return txt || null;
}
const tirarSlot = id => { delete mem[id]; local.tirar(LS_SLOT(id)); if (!semBanco) fila = fila.then(() => tx([SLOTS, META], 'readwrite', t => { t.objectStore(SLOTS).delete(id); t.objectStore(META).delete(id); })).catch(() => {}); };

function adotar(k, v, n) { // põe um save de antes dos slots na lista (sem gravar); o mesmo save antigo sempre vira o mesmo slot: nunca duplica
  const sig = assinatura(v); if (migrados[k] === sig) return null;
  const o = JSON.parse(v); if (!o || typeof o !== 'object') throw new Error('save ilegível'); const id = 'v' + TIPOS[k] + sig.replace(':', 'x'); o.slot = id; const txt = JSON.stringify(o);
  let ex = o; try { ex = WF.Carreira.expandir(o); } catch (e) { /* fica o compacto */ }
  const meta = Object.assign(resumo(ex), { id, tipo: TIPOS[k], quando: metas[id] ? metas[id].quando : Date.now() - (n || 1) * 1000, antigo: k, bytes: txt.length });
  metas[id] = meta; mem[id] = txt; if (!ativo[meta.tipo] || !metas[ativo[meta.tipo]]) ativo[meta.tipo] = id; guardarIndice();
  return { id, txt, meta, sig };
}
const Cofre = {
  TIPOS, resumo, tipoDe, _adotar: adotar,
  async carregar() { // lê a lista, traz os saves antigos para a lista nova (sem apagar nada) e deixa à mão a última carreira de cada tipo
    metas = local.json(LS_META, {}); ativo = local.json(LS_ATIVO, {}); migrados = local.json(LS_MIGROU, {});
    try { await abrir(); const m = await bdTodos(META); for (const id in m) metas[id] = Object.assign({}, metas[id], m[id]); } catch (e) { semBanco = true; }
    try { if (raiz.navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* pedido opcional */ }
    let antigo = 0;
    for (const k of CHAVES) { // saves de antes dos slots: no banco (versão anterior do cofre) ou no espaço comum
      let v = local.ler(k), doLocal = !!v; if (!v && !semBanco) try { const x = await bdPegar(VELHA, k); if (typeof x === 'string') v = x; } catch (e) { /* sem banco */ }
      if (!v) continue; let a = null; try { a = adotar(k, v, ++antigo); } catch (e) { continue; /* save ilegível: fica onde está */ }
      if (!a) { if (doLocal) await this._aposentar(k, v); continue; } // já estava na lista
      const r = await escrever(a.id, a.txt, a.meta); metas[a.id].bytes = r.bytes || a.txt.length; // sem espaço: fica na memória, e a chave antiga continua guardada
      if (r.ok) { migrados[k] = a.sig; if (doLocal) await this._aposentar(k, v); }
    }
    for (const t of ['tec', 'eu', 'copa']) { // a última de cada tipo já fica lida, para os botões "Continuar"
      if (ativo[t] && !metas[ativo[t]]) delete ativo[t]; if (!ativo[t]) { const u = ultimoDo(t); if (u) ativo[t] = u.id; }
      if (ativo[t]) try { if (!(await buscar(ativo[t]))) { const u = ultimoDo(t, ativo[t]); ativo[t] = u ? u.id : undefined; if (ativo[t]) await buscar(ativo[t]); } } catch (e) { /* save danificado */ }
    }
    guardarIndice(); pronto = true; avisarSalvo({ pronto: true }); // a tela inicial se refaz se abriu antes de terminar
  },
  async _aposentar(k, v) { // a cópia antiga sai do espaço comum (que é pequeno) e fica guardada no banco, como reserva
    if (semBanco) return; try { await tx([VELHA], 'readwrite', t => t.objectStore(VELHA).put(v, k)); local.tirar(k); } catch (e) { /* fica onde está */ }
  },
  marcar(C) { // dá um slot à carreira nova e prepara o resumo do cartão
    if (!C || typeof C !== 'object') return C; if (!C.slot) C.slot = novoId(); try { pend[C.slot] = resumo(C); } catch (e) { /* sem resumo */ } return C;
  },
  ler(k) { const id = ativo[TIPOS[k]]; try { const v = id && texto(id); if (!v) return null; const o = JSON.parse(v); o.slot = id; return o; } catch (e) { return null; } },
  gravar(k, obj, falhou) {
    const tipo = TIPOS[k] || tipoDe(obj); if (!obj.slot) obj = Object.assign({}, obj, { slot: novoId() }); const id = obj.slot, m = raiz.document ? montar(obj) : null, v0 = m || JSON.stringify(obj);
    for (const t in ativo) if (t !== tipo && ativo[t] === id) { const u = ultimoDo(t, id); ativo[t] = u ? u.id : undefined; } // a carreira mudou de tipo (jogador que virou técnico)
    mem[id] = v0; const meta = Object.assign({}, metas[id], pend[id] || {}, { id, tipo, quando: Date.now() }); delete meta.antigo; delete pend[id]; metas[id] = meta; ativo[tipo] = id; guardarIndice();
    fila = fila.then(async () => {
      if (m && mem[id] === m) { const s = await m.aosPoucos(); if (mem[id] === m) mem[id] = s; } const v = m ? m.texto() : v0;
      if (mem[id] !== v) return; // já veio uma versão mais nova: só a última é gravada
      const r = await escrever(id, v, meta); if (metas[id]) { metas[id].bytes = r.bytes; guardarIndice(); }
      if (!r.ok && falhou) falhou(r); avisarSalvo(Object.assign({ id, nome: meta.nome }, r));
    }).catch(e => { if (falhou) falhou({ ok: false, motivo: 'erro' }); avisarSalvo({ id, ok: false, motivo: 'erro' }); });
    return true;
  },
  apagar(k) { const id = ativo[TIPOS[k]]; if (id) this.apagarSlot(id); },
  apagarSlot(id) { const m = metas[id]; delete metas[id]; delete pend[id]; for (const t in ativo) if (ativo[t] === id) { const u = ultimoDo(t, id); ativo[t] = u ? u.id : undefined; } tirarSlot(id); guardarIndice(); return !!m; },
  lista: () => Object.values(metas).sort((a, b) => b.quando - a.quando),
  meta: id => metas[id] || null,
  ativo: t => ativo[t] || null,
  async abrir(id) { // traz a carreira inteira de um slot e a deixa como a "última jogada" do seu tipo
    const txt = await buscar(id); if (!txt) return null; const o = JSON.parse(txt); o.slot = id; const m = metas[id]; if (m) { ativo[m.tipo] = id; guardarIndice(); } return o;
  },
  async dados(id) { const txt = await buscar(id); if (!txt) return null; const o = JSON.parse(txt); o.slot = id; return o; }, // para guardar em arquivo
  async ocupado() { try { if (raiz.navigator && navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); return { usado: e.usage || 0, total: e.quota || 0 }; } } catch (e) { /* sem estimativa */ } return null; },
  esperar: () => fila,
  get semBanco() { return semBanco; }, get pronto() { return pronto; }
};
return Cofre;
}
WF.Cofre = fabricar(raiz); WF.Cofre.fabricar = fabricar;
if (typeof module !== 'undefined' && module.exports) module.exports = WF.Cofre;
})(typeof window !== 'undefined' ? window : globalThis);
