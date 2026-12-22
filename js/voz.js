/* VOZ: o narrador fala usando as vozes instaladas no próprio aparelho (nada passa pela internet). Se não houver voz em português, fica só o texto. */
(function (raiz) {
'use strict';
const S = raiz.speechSynthesis, PESO = { GOL: 5, PENALTI: 4, VAR: 4, CARTAO: 3, CONFUSAO: 4, PERIODO: 4, DEFESA: 2, FINALIZACAO: 2, FALTA: 1 }; let vozes = [], ligada = true, vol = 1, agora = 0, fim = 0;
const lista = () => { try { vozes = S ? S.getVoices().filter(v => v.localService && /^pt/i.test(v.lang)).sort((a, b) => /BR/i.test(b.lang) - /BR/i.test(a.lang)) : []; } catch (e) { vozes = []; } return vozes; };
if (S) { lista(); if (S.addEventListener) S.addEventListener('voiceschanged', lista); }
const falado = t => t.replace(/\((\d+) x (\d+)\)/, ', $1 a $2').replace(/G[O]{2,}L/g, 'Gool').replace(/(\d+)\+(\d+)/g, '$1 mais $2').replace(/([A-ZÁÉÍÓÚÂÊÔÃÕÇ]{4,})/g, m => m[0] + m.slice(1).toLowerCase()).replace(/[“”]/g, '');
const Voz = {
  tem: () => lista().length > 0, nomes: () => lista().map(v => v.name), ligar(v) { ligada = v; if (!v) Voz.calar(); },
  falar(txt, tipo, estilo, forca) { // lance mais importante interrompe o menos importante
    if (!ligada || !txt || !S || !lista().length || document.hidden) return false; const p = forca || PESO[tipo] || 1, t = performance.now(); if (S.speaking && t < fim && p <= agora) return false; if (p < 2 && t < fim + 2500) return false;
    const E = raiz.WFM.Narrador.ESTILOS[estilo] || raiz.WFM.Narrador.ESTILOS.classico, u = new SpeechSynthesisUtterance(falado(txt)), v = vozes[(E.voz || 0) % vozes.length]; u.voice = v; u.lang = v.lang; u.rate = E.ritmo * (p >= 5 ? 1.08 : 1); u.pitch = Math.min(2, E.tom * (p >= 5 ? 1.2 : 1)); u.volume = vol; if (S.speaking) S.cancel(); S.speak(u); agora = p; fim = t + txt.length * 75; return true;
  },
  calar() { if (S) try { S.cancel(); } catch (e) { /* sem voz */ } fim = 0; agora = 0; }
};
raiz.WFM.Voz = Voz;
})(window);
