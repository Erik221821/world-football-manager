/* LOGOTIPOS DAS EMISSORAS com acabamento de TV: o desenho de cada canal continua o do transmissao.js (todos inventados),
   e aqui ganha volume — fundo em degradê da própria cor, brilho de vidro na metade de cima, filete claro na borda e sombra
   suave no ícone e nas letras. Fontes e comparação (antes/depois, exportadas pelo Inkscape) em C:\ferramentas\arte\emissoras.
   Apagar este arquivo volta aos logotipos chapados, sem quebrar nada. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, TR = WF && WF.Transmissao; if (!TR || !TR.LISTA) return;
let n = 0;
const hex = c => { c = String(c).replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const v = parseInt(c, 16); return isNaN(v) ? null : [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const mistura = (c, k) => { const v = hex(c); if (!v) return c; const a = k > 0 ? 255 : 0, t = Math.abs(k); return '#' + v.map(x => Math.round(x + (a - x) * t).toString(16).padStart(2, '0')).join(''); };
const luz = c => { const v = hex(c); return v ? (v[0] * .299 + v[1] * .587 + v[2] * .114) / 255 : .5; };
const attr = (s, k) => { const m = s.match(new RegExp('\\s' + k + '="([^"]*)"')); return m ? m[1] : null; };
function polir(svg) {
  const a = svg.indexOf('>') + 1, z = svg.lastIndexOf('</svg>'); if (a <= 0 || z < a) return svg;
  let corpo = svg.slice(a, z), defs = ''; const d = corpo.match(/^<defs>[\s\S]*?<\/defs>/); if (d) { defs = d[0].slice(6, -7); corpo = corpo.slice(d[0].length); }
  const m = corpo.match(/^<rect\b[^>]*\/>/); if (!m) return svg; const r = m[0], cor = attr(r, 'fill'); if (!cor || !hex(cor)) return svg;
  const id = 'emp' + (++n), x = attr(r, 'x') || 0, y = attr(r, 'y') || 0, w = attr(r, 'width'), h = attr(r, 'height'), rx = attr(r, 'rx') || 0, clara = luz(cor) > .62;
  const geo = `x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"`, geo2 = `x="${+x + .5}" y="${+y + .5}" width="${w - 1}" height="${h - 1}" rx="${Math.max(0, rx - .5)}"`;
  defs += `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mistura(cor, clara ? .25 : luz(cor) < .12 ? .13 : .2)}"/><stop offset=".55" stop-color="${cor}"/><stop offset="1" stop-color="${mistura(cor, clara ? -.16 : -.32)}"/></linearGradient>`
    + `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${clara ? .45 : .3}"/><stop offset=".47" stop-color="#fff" stop-opacity="${clara ? .1 : .06}"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${clara ? .04 : .12}"/></linearGradient>`
    + `<filter id="${id}s" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy=".7" stdDeviation=".55" flood-color="#000" flood-opacity="${clara ? .22 : .5}"/></filter>`;
  const fundo = `<rect ${geo} fill="url(#${id}f)"/><rect ${geo} fill="url(#${id}b)"/><rect ${geo2} fill="none" stroke="#fff" stroke-opacity="${clara ? .55 : .2}" stroke-width=".8"/>`;
  return svg.slice(0, a) + `<defs>${defs}</defs>` + fundo + `<g filter="url(#${id}s)">${corpo.slice(r.length)}</g>` + svg.slice(z);
}
for (const e of TR.LISTA) { const velho = e.logo; if (typeof velho !== 'function' || velho.polido) continue; const novo = h => { try { return polir(velho(h)); } catch (x) { return velho(h); } }; novo.polido = true; novo.chapado = velho; e.logo = novo; }
TR.polirLogo = polir;
})(typeof window !== 'undefined' ? window : globalThis);
