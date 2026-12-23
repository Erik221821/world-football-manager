/* VOZ: o narrador fala de verdade.
   1º) Falas gravadas com o Piper (voz livre, CC0; ver CREDITOS.md): lib/vozes-narrador.js (gol, defesa, cartão, placar...)
       e lib/vozes-nomes.js (nomes dos jogadores palavra por palavra e "Gol do <time>"). Os dois só são lidos quando a
       narração com voz está ligada, depois que o menu já abriu. Tocam pelo mesmo Web Audio dos sons (js/som.js).
   2º) Nome sem gravação: a voz do aparelho em português, se houver; senão a frase sai sem o nome.
   3º) Sem as gravações (arquivo apagado ou navegador sem opus): a voz do aparelho lê a frase inteira, como antes.
   Uma fala por vez: o gol interrompe o resto; lance comum espera um intervalo mínimo e não entra na fila. */
(function (raiz) {
'use strict';
const S = raiz.speechSynthesis, WF = raiz.WFM, d = raiz.document, PESO = { GOL: 5, PENALTI: 4, VAR: 4, CARTAO: 3, CONFUSAO: 4, PERIODO: 4, DEFESA: 2, FINALIZACAO: 2, FALTA: 1 };
let vozes = [], ligada = true, vol = 1, agora = 0, fim = 0;
const lista = () => { try { vozes = S ? S.getVoices().filter(v => v.localService && /^pt/i.test(v.lang)).sort((a, b) => /BR/i.test(b.lang) - /BR/i.test(a.lang)) : []; } catch (e) { vozes = []; } return vozes; };
if (S) { lista(); if (S.addEventListener) S.addEventListener('voiceschanged', lista); }
const falado = t => t.replace(/\((\d+) x (\d+)\)/, ', $1 a $2').replace(/G[O]{2,}L/g, 'Gool').replace(/(\d+)\+(\d+)/g, '$1 mais $2').replace(/([A-ZÁÉÍÓÚÂÊÔÃÕÇ]{4,})/g, m => m[0] + m.slice(1).toLowerCase()).replace(/[“”]/g, '');
function falarAparelho(txt, tipo, estilo, forca) { // a voz do próprio aparelho lendo a frase inteira (o jeito antigo)
  if (!S || !lista().length) return false; const p = forca || PESO[tipo] || 1, t = performance.now(); if (S.speaking && t < fim && p <= agora) return false; if (p < 2 && t < fim + 2500) return false;
  const N = WF.Narrador, E = N.ESTILOS[estilo] || N.ESTILOS.classico, u = new SpeechSynthesisUtterance(falado(txt)), v = vozes[(E.voz || 0) % vozes.length]; u.voice = v; u.lang = v.lang; u.rate = E.ritmo * (p >= 5 ? 1.08 : 1); u.pitch = Math.min(2, E.tom * (p >= 5 ? 1.2 : 1)); u.volume = vol; if (S.speaking) S.cancel(); S.speak(u); agora = p; fim = t + txt.length * 75; return true;
}

/* ---------- banco de falas gravadas ---------- */
const B = { frases: 0, nomes: 0, buf: new Map(), quer: new Set(), ult: {} }; // 0 = não pedido, 1 = chegando, 2 = pronto, -1 = não veio
const chave = s => String(s || '').normalize('NFC').toLowerCase();
const contexto = () => WF.Som && WF.Som.ligado() ? WF.Som.contexto() : null;
function script(src, ok) { const s = d.createElement('script'); s.src = src; s.async = true; s.onload = () => ok(true); s.onerror = () => ok(false); d.head.appendChild(s); }
function carregar() { // só quando a narração com voz está ligada; os arquivos chegam sem atrasar nada
  if (!ligada || B.frases || !d) return; B.frases = 1;
  script('lib/vozes-narrador.js', ok => { B.frases = ok && WF.VOZES ? 2 : -1; if (B.frases === 2) for (const k of ['gol', 'gol_longo']) (WF.VOZES.f[k] || []).forEach((_, i) => abrir('f:' + k + ':' + i)); // o resto abre na primeira vez que for usado
    B.nomes = 1; script('lib/vozes-nomes.js', ok2 => { B.nomes = ok2 && WF.VOZES_NOMES ? 2 : -1; if (B.nomes === 2) B.quer.forEach(abrir); }); });
}
function bytes(pre, b64) { const a = raiz.atob(pre), b = raiz.atob(b64), u = new Uint8Array(a.length + b.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); for (let i = 0; i < b.length; i++) u[a.length + i] = b.charCodeAt(i); return u.buffer; }
function dado(id) { // 'f:gol:0' (frase), 'n:lucas' (palavra de nome), 't:flamengo' (gol do time)
  const [q, k, i] = id.split(':'), F = WF.VOZES, N = WF.VOZES_NOMES;
  if (q === 'f') return F && F.f[k] && F.f[k][i] ? [F.P, F.f[k][i]] : null;
  if (!N) return null; const x = q === 'n' ? N.n[k] : N.t[k]; return x ? [q === 'n' ? N.Pn : N.Pt, x] : null;
}
function abrir(id) { // decodifica uma gravação (uma vez só); devolve a promessa do AudioBuffer (ou null)
  if (B.buf.has(id)) return B.buf.get(id); const c = contexto(), x = dado(id); if (!c || !x) return null;
  const pr = new Promise(ok => { try { const r = c.decodeAudioData(bytes(x[0], x[1]), b => ok(b), () => ok(null)); if (r && r.catch) r.catch(() => ok(null)); } catch (e) { ok(null); } }).then(b => { if (!b) B.buf.delete(id); else B.buf.set(id, b); return b; });
  B.buf.set(id, pr); return pr;
}
const temFrase = k => !!(WF.VOZES && WF.VOZES.f[k] && WF.VOZES.f[k].length);
function variante(k) { const n = WF.VOZES.f[k].length; let i = Math.floor(Math.random() * n); if (n > 1 && i === B.ult[k]) i = (i + 1) % n; B.ult[k] = i; return 'f:' + k + ':' + i; } // não repete seguida
const palavras = nome => String(nome || '').split(/\s+/).filter(Boolean).map(chave);
const temNome = nome => { const N = WF.VOZES_NOMES, w = palavras(nome); return !!(N && w.length && w.every(x => N.n[x])); };

/* ---------- fila: uma fala por vez ---------- */
let atual = null, fila = [], ultimoFim = 0, ultLance = { id: null, t: -1e9 };
const MIN_COMUM = 3500; // intervalo mínimo entre falas comuns (ms)
function pararAtual() { if (!atual) return; atual.parado = true; atual.fontes.forEach(s => { try { s.stop(); } catch (e) { /* já parou */ } }); if (atual.tts && S) try { S.cancel(); } catch (e) { /* sem voz */ } atual = null; }
function aparelho(txt, item) { // um nome sem gravação: voz do aparelho em português; sem ela, segue sem o nome
  return new Promise(ok => { if (!S || !lista().length || item.parado) return ok(); const u = new SpeechSynthesisUtterance(txt), v = vozes[0]; u.voice = v; u.lang = v.lang; u.rate = 1.1; u.pitch = 1.05; u.volume = vol; item.tts = true;
    const acabou = () => { clearTimeout(tm); item.tts = false; ok(); }, tm = setTimeout(acabou, 900 + txt.length * 110); u.onend = u.onerror = acabou; try { S.cancel(); S.speak(u); } catch (e) { acabou(); } });
}
function tocarBufs(bufs, item) { // emenda as gravações sem buraco e espera acabar
  return new Promise(ok => { const c = contexto(); if (!c || item.parado || !bufs.length) return ok(); const g = c.createGain(); g.gain.value = vol * 1.1; g.connect(c.destination); let t = c.currentTime + .03, ult = null;
    for (const b of bufs) { if (b.gap) { t += b.gap; continue; } const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); t += b.duration - .02; item.fontes.push(s); ult = s; }
    if (!ult) return ok(); ult.onended = () => { g.disconnect(); ok(); }; setTimeout(() => ok(), (t - c.currentTime) * 1000 + 600); });
}
async function montar(plano) { // troca as partes do plano por gravações (ou pela voz do aparelho, nos nomes sem gravação)
  const passos = []; let bufs = [];
  const solta = () => { if (bufs.length) passos.push({ bufs }); bufs = []; };
  for (const p of plano.partes) {
    if (typeof p === 'string') { if (!temFrase(p)) continue; const b = await abrir(variante(p)); if (b) bufs.push(b, { gap: .08 }); }
    else if (p.time) { const b = WF.VOZES_NOMES && await abrir('t:' + chave(p.time)); if (b) bufs.push(b, { gap: .1 }); }
    else if (p.nome) {
      if (temNome(p.nome)) { const v = await Promise.all(palavras(p.nome).map(w => abrir('n:' + w))); if (v.every(Boolean)) { v.forEach((b, i) => bufs.push(b, { gap: i < v.length - 1 ? .015 : .12 })); continue; } }
      if (S && lista().length) { solta(); passos.push({ tts: p.nome }); } // sem gravação: a voz do aparelho diz o nome
    }
  }
  solta(); return passos;
}
async function tocar(item) {
  atual = item; item.fontes = [];
  try { const passos = await montar(item.plano); for (const ps of passos) { if (item.parado) break; if (ps.tts) await aparelho(ps.tts, item); else await tocarBufs(ps.bufs, item); } } catch (e) { /* uma fala que falha não para o jogo */ }
  if (atual === item) { atual = null; ultimoFim = performance.now(); } Voz.falas++;
  proxima();
}
function proxima() { const t = performance.now(); fila = fila.filter(x => t - x.t < (x.plano.p >= 5 ? 9000 : 4000)); if (atual || !fila.length) return; fila.sort((a, b) => b.plano.p - a.plano.p); tocar(fila.shift()); }
function enfileirar(plano) { // gol interrompe tudo; lance importante espera a vez; lance comum só fala com a narração quieta
  const t = performance.now(), item = { plano, t, fontes: [] }; Voz.registro.push(plano); if (Voz.registro.length > 60) Voz.registro.shift();
  if (plano.p >= 5) { if (atual && atual.plano.p < 5) pararAtual(); fila = fila.filter(x => x.plano.p >= 5); }
  else if (plano.p <= 2) { if (atual || fila.length || t - ultimoFim < MIN_COMUM * (plano.p <= 1 ? 2 : 1)) return false; if (plano.p <= 1 && Math.random() < .4) return false; }
  else if (fila.length >= 2) fila.pop();
  fila.push(item); proxima(); return true;
}

const Voz = {
  falas: 0, registro: [], // registro: os últimos planos de fala (para conferir nos testes)
  tem: () => lista().length > 0 || B.frases === 2, nomes: () => lista().map(v => v.name), gravada: () => B.frases === 2,
  ligar(v) { ligada = v; if (!v) Voz.calar(); else if (B.frases === 0 && d && d.readyState !== 'loading') setTimeout(carregar, 1500); },
  volume(v) { vol = Math.max(0, Math.min(1, +v || 0)); },
  carregar,
  preparar(nar) { // começo da partida: separa e já decodifica os nomes e os times dos dois lados
    if (!ligada || !nar) return; carregar(); B.quer = new Set(); for (const k of [...B.buf.keys()]) if (k[0] !== 'f') B.buf.delete(k); // solta os nomes da partida anterior
    for (const id in nar.j) palavras(nar.j[id]).forEach(w => B.quer.add('n:' + w)); for (const L in nar.t) B.quer.add('t:' + chave(nar.t[L]));
    if (B.nomes === 2) B.quer.forEach(abrir);
  },
  falar(txt, tipo, estilo, forca) { // lance mais importante interrompe o menos importante
    if (!ligada || !txt || d.hidden) return false; carregar();
    if (B.frases === 2 && contexto()) { const U = WF.Narrador && WF.Narrador.ultimo, plano = U && U.txt === txt ? U.nar.fala(U.e, txt) : tipo === 'GOL' ? { p: 5, partes: ['gol_longo'] } : null; return plano ? enfileirar(plano) : false; }
    return falarAparelho(txt, tipo, estilo, forca);
  },
  lance(nar, id, area) { // quem domina a bola perto da área, de vez em quando e só com a narração quieta
    if (!ligada || B.frases !== 2 || !nar || d.hidden) return false; const t = performance.now(); if (id === ultLance.id && t - ultLance.t < 20000 || t - ultLance.t < 9000) return false;
    const plano = nar.fala({ tipo: 'LANCE', autor: id, area }); if (!plano || atual || fila.length || t - ultimoFim < MIN_COMUM) return false; ultLance = { id, t }; return enfileirar(plano);
  },
  calar() { fila = []; pararAtual(); if (S) try { S.cancel(); } catch (e) { /* sem voz */ } fim = 0; agora = 0; }
};
// o navegador só libera o som depois do primeiro toque: aproveita esse toque para abrir o áudio e pedir as falas
if (d) d.addEventListener('pointerdown', function um() { d.removeEventListener('pointerdown', um); if (ligada && contexto()) carregar(); });
raiz.WFM.Voz = Voz;
})(window);
