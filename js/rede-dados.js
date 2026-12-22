/* DADOS DA REDE (sem tela e sem conexão): descobre o que mudou numa carreira, aplica a mudança em outra cópia e aponta conflito. */
(function (raiz) {
'use strict';
const FORA = new Set(['emAndamento']), FILAS = new Set(['noticias', 'conquistas', 'campeoes', 'negocios', 'danca', 'boatos']), RUINS = new Set(['__proto__', 'constructor', 'prototype']), obj = v => v !== null && typeof v === 'object', copia = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const igual = (a, b) => { if (a === b) return true; if (!obj(a) || !obj(b)) return a !== a && b === null || b !== b && a === null; const A = Array.isArray(a); if (A !== Array.isArray(b)) return false; if (A) return a.length === b.length && a.every((x, i) => igual(x, b[i])); for (const k in a) if (a[k] !== undefined && !igual(a[k], b[k])) return false; for (const k in b) if (b[k] !== undefined && a[k] === undefined) return false; return true; };
function diferenca(a, b) { // o que fazer em a para ficar igual a b: ['s',caminho,valor] troca, ['d',caminho] apaga, ['c',caminho,itens,tamanho] põe na frente da lista
  const ops = [], p = [], poe = (t, ...r) => ops.push([t, p.slice(), ...r]), pula = k => p.length === 0 && FORA.has(k);
  const vai = (a, b, k) => {
    if (Array.isArray(a)) {
      if (p.length < 4 && FILAS.has(k)) { if (igual(a, b)) return; for (let n = 1; n <= Math.min(b.length - 1, 60); n++) { const r = b.slice(n); if (r.length <= a.length && igual(r, a.slice(0, r.length))) return void poe('c', copia(b.slice(0, n)), b.length); } return void poe('s', copia(b)); }
      if (a.length !== b.length) return void poe('s', copia(b)); for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) um(a[i], b[i], i); return;
    }
    for (const f in b) if (a[f] !== b[f] && b[f] !== undefined && !pula(f)) um(a[f], b[f], f); for (const f in a) if (b[f] === undefined && a[f] !== undefined && !pula(f)) { p.push(f); poe('d'); p.pop(); }
  }, um = (a, b, f) => { if (b === undefined || b !== b) b = null; if (a === b) return; p.push(f); if (obj(a) && obj(b) && Array.isArray(a) === Array.isArray(b) && !(a.id !== b.id && a.id !== undefined && b.id !== undefined)) vai(a, b, f); else poe('s', copia(b)); p.pop(); };
  vai(a, b, ''); return ops;
}
function aplicar(o, ops) { for (const [t, p, v, n] of ops) { let x = o, i = 0; if (p.some(k => RUINS.has(String(k)))) continue; for (; i < p.length - 1 && obj(x); i++) x = x[p[i]]; if (!obj(x)) continue; const k = p[i]; if (t === 's') x[k] = copia(v); else if (t === 'd') delete x[k]; else if (t === 'c' && Array.isArray(x[k])) { x[k].unshift(...copia(v)); if (x[k].length > n) x[k].length = n; } } return o; }
const limpo = v => typeof v === 'string' ? v.replace(/[<>"`]/g, '') : Array.isArray(v) ? v.map(limpo) : obj(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !RUINS.has(k)).map(([k, x]) => [limpo(k), limpo(x)])) : v; // nada que chega de fora vira código na página
class Historico { // o que mudou em cada versão, para recusar quem mexeu na mesma coisa sem ver
  constructor() { this.v = 0; this.reg = []; }
  entrou(de, ops) { this.v++; const ex = new Set(), pais = new Set(); for (const [t, p] of ops) { if (t === 'c') continue; ex.add(p.join('\u0001')); for (let i = 1; i < p.length; i++) pais.add(p.slice(0, i).join('\u0001')); } this.reg.push({ v: this.v, de, ex, pais }); if (this.reg.length > 400) this.reg.shift(); return this.v; }
  conflito(de, base, ops) { const r = this.reg.filter(x => x.v > base && x.de !== de); if (!r.length) return false; if (base < this.reg[0].v - 1) return true; return ops.some(([t, p]) => { const c = p.map((_, i) => p.slice(0, i + 1).join('\u0001')), eu = c[c.length - 1]; return r.some(x => t !== 'c' && x.pais.has(eu) || c.some(k => x.ex.has(k))); }); }
}
const soma = C => { let h = 7; const f = s => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); }; f(C.temporada + '|' + C.data + '|' + (C.noticias[0] ? C.noticias[0].txt : '')); for (const t of C.times) { f(t.id + Math.round(t.caixa)); for (const j of t.jogadores) f(j.id); } for (const x of C.humanos) f(x.nome + x.clube + Math.round(x.conf)); for (const x of C.eus || []) f(x.id + x.clube + Math.round(x.conf) + '/' + x.pts); return h >>> 0; }; // confere se as cópias seguem iguais
raiz.WFM.RedeDados = { diferenca, aplicar, limpo, copia, igual, Historico, soma };
if (typeof module !== 'undefined' && module.exports) module.exports = raiz.WFM.RedeDados;
})(typeof window !== 'undefined' ? window : globalThis);
