/* Teste E1: roda muitas partidas e compara as médias com as metas da seção 6.3 */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor, D = raiz.WFM.Dados;
function nivelado(time, n) { // mesmo elenco deslocado para cima ou para baixo
  const t = JSON.parse(JSON.stringify(time));
  t.jogadores.forEach(j => { for (const a in j.attr) j.attr[a] = M.clamp(j.attr[a] + n, 10, 97); });
  return t;
}
const lado = time => ({ time, formacao: time.formacao, ia: true });
function rodar(n) {
  const t0 = Date.now(), times = D.criarTimes(2026, 8), s = { g: 0, f: 0, e: 0, a: 0, v: 0, p: 0, emp: 0, posse: 0, xg: 0, fal: 0, les: 0, posseFora: 0 };
  // times equilibrados: Porto Azul x Estrela do Norte e Serra x Vale, alternando o mando
  const pares = [[0, 1], [1, 0], [2, 3], [3, 2]];
  for (let i = 0; i < n; i++) {
    const [a, b] = pares[i % 4];
    const p = M.simular({ seed: M.hash('calibragem', i), casa: lado(times[a]), fora: lado(times[b]), regras: {} }), r = M.resumo(p);
    if (r.CASA.gols !== p.placar.CASA || r.FORA.gols !== p.placar.FORA) throw new Error('placar do log diferente do motor');
    s.g += r.CASA.gols + r.FORA.gols; s.f += r.CASA.finalizacoes + r.FORA.finalizacoes; s.e += r.CASA.escanteios + r.FORA.escanteios;
    s.a += r.CASA.amarelos + r.FORA.amarelos; s.v += r.CASA.vermelhos + r.FORA.vermelhos; s.xg += r.CASA.xg + r.FORA.xg; s.fal += r.CASA.faltas + r.FORA.faltas;
    s.p += p.eventos.filter(e => e.tipo === 'PENALTI').length; s.les += p.eventos.filter(e => e.tipo === 'LESAO').length;
    if (r.CASA.gols === r.FORA.gols) s.emp++; s.posse += r.CASA.posse; if (r.CASA.posse < 40 || r.CASA.posse > 60) s.posseFora++;
  }
  let vit = 0; const m = Math.max(200, Math.round(n / 2)), forte = nivelado(times[2], 5), fraco = nivelado(times[2], -6); fraco.id = 'fraco'; fraco.jogadores.forEach(j => j.id = 'x' + j.id);
  for (let i = 0; i < m; i++) {
    const c = i % 2, p = M.simular({ seed: M.hash('forte', i), casa: lado(c ? forte : fraco), fora: lado(c ? fraco : forte), regras: {} });
    if ((p.placar.CASA - p.placar.FORA) * (c ? 1 : -1) > 0) vit++;
  }
  const rng = M.criarRng(2026), cobs = times.slice(0, 4).flatMap(t => t.jogadores.filter(j => j.pos === 'ATA' || j.pos === 'MEI')), gols = times.map(t => t.jogadores[0]);
  let conv = 0; const np = n * 4;
  for (let i = 0; i < np; i++) {
    const j = rng.item(cobs), c = { j, cond: 80, moral: 70 }, g = { j: rng.item(gols) };
    if (M.cobrarPenalti(rng, c, g, M.escolhaCobradorIA(rng, j), M.escolhaGoleiroIA(rng, j), rng()).resultado === 'GOL') conv++;
  }
  const L = (nome, v, a, b, casas, suf) => ({ nome, valor: v.toFixed(casas).replace('.', ',') + (suf || ''), meta: String(a).replace('.', ',') + ' a ' + String(b).replace('.', ',') + (suf || ''), ok: v >= a && v <= b });
  return {
    ms: Date.now() - t0, n, linhas: [
      L('Gols por jogo', s.g / n, 2.4, 2.9, 2), L('Finalizações por time', s.f / n / 2, 10, 14, 1), L('Posse média do mandante', s.posse / n, 40, 60, 1, '%'),
      L('Escanteios por jogo', s.e / n, 8, 12, 1), L('Cartões amarelos por jogo', s.a / n, 3, 4.5, 2), L('Cartões vermelhos por jogo', s.v / n, .08, .15, 3),
      L('Pênaltis por jogo', s.p / n, .2, .35, 3), L('Vitória do time mais forte', 100 * vit / m, 65, 80, 1, '%'), L('Empates', 100 * s.emp / n, 22, 28, 1, '%'),
      L('Conversão de pênaltis', 100 * conv / np, 72, 80, 1, '%')],
    extra: { faltas: s.fal / n, xg: s.xg / n, lesoes: s.les / n, posseForaDaFaixa: s.posseFora / n }
  };
}
raiz.WFM.Calibragem = { rodar };
if (typeof module !== 'undefined' && module.exports) module.exports = { Calibragem: { rodar } };
})(typeof window !== 'undefined' ? window : globalThis);
