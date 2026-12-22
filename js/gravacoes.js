/* NARRAÇÃO E SONS DE VERDADE: a pessoa coloca os próprios áudios ou grava a própria voz, e o jogo toca na hora do lance.
   Tudo fica só neste aparelho (IndexedDB). Sem gravação para um lance, continua a voz do aparelho. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, { Voz, Som, Musica } = WF, U = () => WF.UI, esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LANCES = { // chave: [figura, nome, quando toca, palavras que aparecem no nome do arquivo]
  inicio: ['🎬', 'Começo do jogo', 'Quando a bola rola', 'inicio|começo|comeco|abertura|bola rolando|boa noite'],
  gol: ['⚽', 'Gol', 'O grito de gol', 'gol|goool|goal'],
  defesa: ['🧤', 'Defesa do goleiro', 'Quando o goleiro pega', 'defes|goleir|espalma|salv'],
  chute: ['🎯', 'Chute para fora', 'Chute, trave e quase gol', 'chut|final|quase|trave|fora|uuh'],
  penalti: ['🥅', 'Pênalti', 'Quando o juiz marca pênalti', 'penal|pênal'],
  falta: ['🦵', 'Falta', 'Falta marcada', 'falta'],
  cartao: ['🟨', 'Cartão', 'Amarelo e vermelho', 'cart|amarel|vermelh|expuls'],
  var: ['📺', 'VAR', 'Revisão no vídeo', 'var|revis'],
  intervalo: ['⏸️', 'Intervalo', 'Fim do primeiro tempo', 'interv|primeiro tempo'],
  fim: ['🏁', 'Fim de jogo', 'Apito final', 'fim|final de jogo|apito|acabou'],
  musgol: ['🎶', 'Música do gol', 'Toca junto com a comemoração', 'musica do gol|música do gol|musgol|comemora'],
  torcida: ['🥁', 'Canto da torcida', 'Canto da arquibancada durante o jogo', 'torcida|canto|bateria|arquibancada|grito']
};
const DE = { GOL: 'gol', DEFESA: 'defesa', FINALIZACAO: 'chute', PENALTI: 'penalti', FALTA: 'falta', CARTAO: 'cartao', VAR: 'var' }, FORCA = { gol: 5, penalti: 4, var: 4, cartao: 3, defesa: 2, chute: 2, falta: 1 };
let itens = [], tocando = null, forca = 0, ultimo = {}, sons = new Set();
const banco = fn => new Promise(ok => { let r; try { r = indexedDB.open('wfm_vozes', 1); } catch (e) { return ok(null); } r.onupgradeneeded = () => r.result.createObjectStore('v', { keyPath: 'id' }); r.onerror = () => ok(null); r.onsuccess = () => { const b = r.result, t = b.transaction('v', 'readwrite'), q = fn(t.objectStore('v')); t.oncomplete = () => { ok(q ? q.result : true); b.close(); }; t.onerror = t.onabort = () => { ok(null); b.close(); }; }; });
const de = k => itens.filter(x => x.k === k), semAcento = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function adivinha(nome) { const n = semAcento(nome); for (const k of ['musgol', 'penalti', 'defesa', 'intervalo', 'torcida', 'cartao', 'falta', 'inicio', 'chute', 'gol', 'fim', 'var']) if (new RegExp(semAcento(LANCES[k][3])).test(n)) return k; return null; }
function solta(x, vol, fim) { const a = new Audio(URL.createObjectURL(x.blob)); a.volume = vol; sons.add(a); const acabou = () => { if (!sons.delete(a)) return; a.pause(); URL.revokeObjectURL(a.src); if (fim) fim(); }; a.onended = a.onerror = acabou; a.parar = acabou; a.play().catch(acabou); return a; }
function sorteia(k) { const v = de(k); if (!v.length) return null; let i = Math.floor(Math.random() * v.length); if (v.length > 1 && i === ultimo[k]) i = (i + 1) % v.length; ultimo[k] = i; return v[i]; } // não repete a mesma duas vezes seguidas
const chave = (txt, tipo) => tipo === 'PERIODO' ? (/apita|fim de jogo/i.test(txt) ? 'fim' : /^fim do primeiro/i.test(txt) ? 'intervalo' : 'inicio') : tipo === 'DEFESA' || tipo === 'FINALIZACAO' && /defend|espalm|goleiro (pega|salva)/i.test(txt) ? 'defesa' : DE[tipo];
const Gravacoes = {
  LANCES, adivinha, chave, get lista() { return itens.slice(); }, tem: k => itens.some(x => x.k === k),
  async carregar() { itens = (await banco(s => s.getAll())) || []; return itens.length; },
  async guardar(k, blob, nome) { if (!LANCES[k] || !blob || blob.size > 25e6) return false; const x = { id: Date.now() + '_' + Math.random().toString(36).slice(2, 7), k, nome: String(nome || 'Gravação').replace(/\.[^.]+$/, '').replace(/[<>"]/g, '').slice(0, 50), blob }; if (!await banco(s => s.put(x))) return false; itens.push(x); return true; },
  async receber(files, k) { // sem k, o nome do arquivo diz em que lance ele toca
    let n = 0; const perdidos = []; for (const f of files) { if (!/^audio\//.test(f.type) && !/\.(mp3|ogg|wav|m4a|aac|flac|opus|webm)$/i.test(f.name)) { perdidos.push(f.name); continue; } const q = k || adivinha(f.name); if (q && await Gravacoes.guardar(q, f, f.name)) n++; else perdidos.push(f.name); } return { n, perdidos };
  },
  async tirar(id) { await banco(s => s.delete(id)); itens = itens.filter(x => x.id !== id); },
  ouvir(id) { const x = itens.find(y => y.id === id); Gravacoes.calar(); if (x) solta(x, 1); },
  narrar(txt, tipo) { // devolve true quando há gravação para este lance (a voz do aparelho fica quieta)
    const k = chave(txt, tipo); if (!k || !Som.ligado() || document.hidden) return false; if (k === 'gol' && Gravacoes.tem('musgol')) { const m = sorteia('musgol'), a = solta(m, .55); setTimeout(() => a.parar(), 15000); }
    const p = FORCA[k] || 4; if (tocando) { if (p <= forca) return true; tocando.parar(); tocando = null; } const x = sorteia(k); if (!x) return false; try { if (raiz.speechSynthesis) raiz.speechSynthesis.cancel(); } catch (e) { /* sem voz */ } forca = p; const a = tocando = solta(x, 1, () => { if (tocando === a) tocando = null; }); return true;
  },
  cantar(vol) { const x = Som.ligado() && !document.hidden && Math.random() < .75 && sorteia('torcida'); if (!x) return 0; const a = solta(x, Math.min(.6, .35 * (vol || 1) + .1)); setTimeout(() => a.parar(), 22000); return 20; },
  calar() { for (const a of [...sons]) a.parar(); tocando = null; }
};
/* a narração, o canto da torcida e a saída das telas passam por aqui */
if (Voz) { const falar = Voz.falar, calar = Voz.calar; Voz.falar = (txt, tipo, estilo, p) => Gravacoes.narrar(txt, tipo) || (tocando ? false : falar(txt, tipo, estilo, p)); Voz.calar = () => { Gravacoes.calar(); calar(); }; }
if (Musica) { const canto = Musica.canto, parar = Musica.parar; Musica.canto = (sem, f) => Gravacoes.cantar(f) || canto(sem, f); Musica.parar = () => { for (const a of [...sons]) if (a !== tocando) a.parar(); parar(); }; }

/* ---------- gravar com o microfone ---------- */
let gravador = null;
const podeGravar = () => !!(raiz.isSecureContext !== false && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && raiz.MediaRecorder);
async function gravar(k, pronto) {
  if (gravador) { gravador.stop(); return; } let fluxo; try { fluxo = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return pronto('O navegador não liberou o microfone.'); }
  const partes = [], g = gravador = new MediaRecorder(fluxo); g.ondataavailable = e => e.data.size && partes.push(e.data); const limite = setTimeout(() => g.state !== 'inactive' && g.stop(), 30000);
  g.onstop = async () => { clearTimeout(limite); gravador = null; fluxo.getTracks().forEach(t => t.stop()); const ok = partes.length && await Gravacoes.guardar(k, new Blob(partes, { type: g.mimeType || 'audio/webm' }), `Minha voz ${de(k).length + 1}`); pronto(ok ? '' : 'A gravação não foi guardada.'); }; g.start(); pronto(null);
}
/* ---------- tela ---------- */
function escolherArquivos(fn) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*'; i.multiple = true; i.onchange = () => i.files.length && fn([...i.files]); i.click(); }
Gravacoes.tela = function (volta) {
  if (Musica) Musica.parar(); const mic = podeGravar(), ui = U(), pinta = () => { const y = raiz.scrollY; Gravacoes.tela(volta); raiz.scrollTo(0, y); }, diz = r => { pinta(); ui.avisar(r.perdidos.length ? `${r.n} guardados. Não reconheci: ${r.perdidos.slice(0, 3).join(', ')}. Use o botão do próprio lance.` : `${r.n} ${r.n === 1 ? 'áudio guardado' : 'áudios guardados'}.`); };
  ui.tela(ui.cabecalho('Narração e sons de verdade') + `<main class="pagina"><section class="painel" style="margin-bottom:1rem"><h2>🎙️ Coloque a narração que você quiser</h2><p>Escolha áudios do seu aparelho${mic ? ' ou grave a sua voz' : ''}. Eles tocam na hora do lance. Com mais de um áudio no mesmo lance, o jogo sorteia.</p><div class="acoes"><button class="btn ouro" id="gvarios">Colocar vários de uma vez</button>${itens.length ? '<button class="btn" id="glimpa">Apagar todos</button>' : ''}</div><p class="pq fraco">Em “vários de uma vez”, o nome do arquivo diz o lance: gol1.mp3, defesa.mp3, torcida.mp3. Tudo fica só neste aparelho.${mic ? '' : ' Para gravar com o microfone, abra o jogo direto no computador.'}</p></section>
  <div class="equipe">${Object.entries(LANCES).map(([k, l]) => { const v = de(k); return `<div class="${v.length ? 'tem' : ''}"><span class="ico-c" aria-hidden="true">${l[0]}</span><b>${l[1]}</b><small>${l[2]}</small><ul class="gravs">${v.map(x => `<li><button type="button" data-gouve="${x.id}" aria-label="Ouvir ${esc(x.nome)}">▶</button><span>${esc(x.nome)}</span><button type="button" data-gtira="${x.id}" aria-label="Apagar ${esc(x.nome)}">✕</button></li>`).join('')}</ul><div class="acoes" style="margin-top:auto"><button class="btn mini" data-gpoe="${k}">Colocar áudio</button>${mic ? `<button class="btn mini" data-ggrava="${k}">🔴 Gravar</button>` : ''}</div></div>`; }).join('')}</div></main>`);
  ui.aoVoltar(() => { if (gravador) gravador.stop(); Gravacoes.calar(); volta(); }); const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  $('#gvarios').onclick = () => escolherArquivos(async f => diz(await Gravacoes.receber(f))); if ($('#glimpa')) $('#glimpa').onclick = () => ui.perguntar('Apagar todos os áudios?', '<p>A narração volta a ser a voz do aparelho.</p>', [['Cancelar', () => {}], ['Apagar', async () => { for (const x of itens.slice()) await Gravacoes.tirar(x.id); pinta(); }, 'ouro']]);
  $$('[data-gpoe]').forEach(b => b.onclick = () => escolherArquivos(async f => diz(await Gravacoes.receber(f, b.dataset.gpoe)))); $$('[data-gouve]').forEach(b => b.onclick = () => Gravacoes.ouvir(b.dataset.gouve)); $$('[data-gtira]').forEach(b => b.onclick = async () => { Gravacoes.calar(); await Gravacoes.tirar(b.dataset.gtira); pinta(); });
  $$('[data-ggrava]').forEach(b => b.onclick = () => { Gravacoes.calar(); gravar(b.dataset.ggrava, erro => { if (erro === null) { b.textContent = '⏹ Parar'; b.classList.add('ouro'); $$('[data-ggrava]').forEach(x => x.disabled = x !== b); } else { if (document.contains(b)) pinta(); if (erro) ui.avisar(erro); } }); });
};
WF.Gravacoes = Gravacoes; Gravacoes.carregar();
})(window);
