/* CAMPEONATOS DE FUTSAL: ligas (turno único e mata-mata), Libertadores, Champions e Copa do Mundo de futsal.
   Monta os elencos, a tabela e simula os outros jogos. Sem tela. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, { Motor: M, Dados: D } = WF, F = () => WF.Futsal, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const FICT = { ligas: { lnf: ['Liga de Futsal', 'Brasil', [['Leões da Quadra', 'LDQ', '#d23c30', '#fff', 82], ['Trovão Futsal', 'TRO', '#1f4fd1', '#fff', 80], ['Estrela do Sul', 'EDS', '#f2b705', '#111', 79], ['Vale Verde', 'VVE', '#1f7a3a', '#fff', 78], ['Atlético Ginásio', 'ATG', '#111', '#fff', 77], ['União Serrana', 'USE', '#6a3fb5', '#fff', 76], ['Pantera Negra', 'PAN', '#222', '#f2b705', 76], ['Rápido da Vila', 'RAP', '#e3861d', '#111', 74]]] }, copas: { mundial: ['Copa do Mundo de Futsal', null, [['Brasil', 'BRA', '#f7d417', '#1a7a3a', 90], ['Argentina', 'ARG', '#6cb4ee', '#fff', 86], ['Espanha', 'ESP', '#c8102e', '#f2b705', 88], ['Portugal', 'POR', '#c8102e', '#1a6b3a', 88], ['Irã', 'IRN', '#fff', '#1a7a3a', 84], ['Marrocos', 'MAR', '#c1272d', '#006233', 83], ['Japão', 'JPN', '#1f3f8f', '#fff', 79], ['Paraguai', 'PAR', '#d23c30', '#fff', 80]]] } };
const N = () => WF.FUTSAL_NOMES || FICT;
const POS = ['GOL', 'GOL', 'ZAG', 'ZAG', 'MEI', 'MEI', 'LAT', 'LAT', 'MEI', 'ATA', 'ATA', 'ATA'];
function elenco(t, seed, eu) { // 12 jogadores inventados, no nível do clube; eu = atleta da pessoa
  const r = M.criarRng(M.hash(seed, t[0])), pais = t.pais || 'Brasil', js = POS.map((p, i) => { const j = D.criarJogador('fs_' + t[1] + i, p, t[4] - 6 + r.int(8), 19 + r.int(15), r, pais); j.num = i + 1; j.fp = F().papelDe(p); j.ger = M.geral(j); return j; });
  if (eu) { const q = JSON.parse(JSON.stringify(eu)); q.fp = F().papelDe(q.pos); q.ger = M.geral(q); const k = js.findIndex(j => j.fp === q.fp && j.pos !== 'GOL'); js[k < 0 ? 9 : k] = q; }
  return { nome: t[0], sigla: t[1], cor: t[2], cor2: t[3], nivel: t[4], jogadores: js };
}
const poisson = (l, r) => { let k = 0, p = Math.exp(-l), s = p, u = r(); while (u > s && k < 12) { k++; p *= l / k; s += p; } return k; };
function simRapido(a, b, r, mata) { const d = (a[4] - b[4]) * .09, ga = poisson(cl(3 + d, .8, 6), r), gb = poisson(cl(3 - d, .8, 6), r); let pen = null; if (mata && ga === gb) pen = r() < .5 + d * .1 ? [4, 3] : [3, 4]; return [ga, gb, pen]; }

const FL = {
  ligas: () => Object.entries(N().ligas).map(([id, l]) => ({ id, nome: l[0], pais: l[1], times: l[2] })),
  copas: () => Object.entries(N().copas).map(([id, c]) => ({ id, nome: c[0] })),
  nova(lid, meu, seed) { // temporada: turno único com 8 times, depois semifinal e final
    const l = N().ligas[lid] || Object.values(N().ligas)[0], ts = l[2].map(t => [...t]), n = ts.length, rod = [];
    const ids = ts.map((_, i) => i); for (let k = 0; k < n - 1; k++) { const j = []; for (let i = 0; i < n / 2; i++) { const a = ids[i], b = ids[n - 1 - i]; j.push(k % 2 ? [b, a] : [a, b]); } rod.push(j); ids.splice(1, 0, ids.pop()); }
    return { tipo: 'liga', lid, nome: l[0], pais: l[1], times: ts, meu: cl(meu || 0, 0, n - 1), seed: seed || 1, rodadas: rod, r: 0, tab: ts.map(() => [0, 0, 0, 0, 0, 0, 0]), mata: null, fim: false, hist: [] };
  },
  novaCopa(cid, meuTime, seed) { // mata-mata com 8: quartas, semifinal e final
    const c = N().copas[cid] || N().copas.mundial, r = M.criarRng(M.hash(seed || 1, cid)); let ts = [];
    if (c[1]) for (const lid of c[1]) { const l = N().ligas[lid]; if (l) ts.push(...l[2].slice().sort((a, b) => b[4] - a[4]).slice(0, 3)); } ts.push(...c[2]); ts = ts.slice(0, 8); while (ts.length < 8) ts.push(['Convidado ' + ts.length, 'CV' + ts.length, '#555', '#fff', 72]);
    let meu = meuTime ? ts.findIndex(t => t[0] === meuTime[0]) : 0; if (meu < 0) { ts[7] = meuTime; meu = 7; } const ord = ts.map((_, i) => i).sort(() => r() - .5);
    return { tipo: 'copa', cid, nome: c[0], times: ts.map(t => [...t]), meu, seed: seed || 1, mata: { fase: 0, chaves: [[ord[0], ord[1]], [ord[2], ord[3]], [ord[4], ord[5]], [ord[6], ord[7]]] }, fim: false, hist: [] };
  },
  FASES: ['Quartas de final', 'Semifinal', 'Final'],
  proximo(S) { // o jogo do meu time: { casa, fora, mata, nome }
    if (S.fim) return null; if (!S.mata) { const j = S.rodadas[S.r].find(x => x.includes(S.meu)); return { casa: j[0], fora: j[1], mata: false, nome: `${S.r + 1}ª rodada` }; }
    const k = S.mata.chaves.find(x => x.includes(S.meu)); if (!k) return null; const f = S.tipo === 'liga' ? S.mata.fase + 1 : S.mata.fase; return { casa: k[0], fora: k[1], mata: true, nome: FL.FASES[f] || 'Final' };
  },
  cfg(S, jogo, eu, seed) { const t = i => elenco(S.times[i], S.seed, i === S.meu ? eu : null); return { seed: M.hash(seed || S.seed, S.r || 0, S.mata ? S.mata.fase : 0, jogo.casa), casa: t(jogo.casa), fora: t(jogo.fora), desempate: jogo.mata, meuLado: jogo.casa === S.meu ? 'CASA' : 'FORA' }; },
  registrar(S, res) { // res = { placar, pen } do meu jogo; simula os outros e avança
    const r = M.criarRng(M.hash(S.seed, 'sim', S.r, S.mata ? S.mata.fase : -1)), jogo = FL.proximo(S); if (!jogo) return S; const conta = (a, b, ga, gb) => { const A = S.tab[a], B = S.tab[b]; A[1]++; B[1]++; A[5] += ga; A[6] += gb; B[5] += gb; B[6] += ga; if (ga > gb) { A[0] += 3; A[2]++; B[4]++; } else if (gb > ga) { B[0] += 3; B[2]++; A[4]++; } else { A[0]++; B[0]++; A[3]++; B[3]++; } };
    S.hist.push({ nome: jogo.nome, casa: jogo.casa, fora: jogo.fora, pl: [res.placar.CASA, res.placar.FORA], pen: res.pen ? [res.pen.CASA, res.pen.FORA] : null });
    if (!S.mata) { for (const [a, b] of S.rodadas[S.r]) { if (a === jogo.casa && b === jogo.fora) conta(a, b, res.placar.CASA, res.placar.FORA); else { const [ga, gb] = simRapido(S.times[a], S.times[b], r); conta(a, b, ga, gb); } } S.r++;
      if (S.r >= S.rodadas.length) { const o = FL.classificacao(S); S.mata = { fase: 0, chaves: [[o[0], o[3]], [o[1], o[2]]] }; if (!o.slice(0, 4).includes(S.meu)) S.fora = true; } return S; }
    const venc = []; for (const [a, b] of S.mata.chaves) { if (a === jogo.casa && b === jogo.fora) { const v = res.placar.CASA > res.placar.FORA || res.placar.CASA === res.placar.FORA && res.pen && res.pen.CASA > res.pen.FORA ? a : b; venc.push(v); } else { const [ga, gb, pen] = simRapido(S.times[a], S.times[b], r, true); venc.push(ga > gb || ga === gb && pen[0] > pen[1] ? a : b); } }
    if (!venc.includes(S.meu)) S.fora = true; if (venc.length === 1) { S.fim = true; S.campeao = venc[0]; return S; } S.mata = { fase: S.mata.fase + 1, chaves: [] }; for (let i = 0; i < venc.length; i += 2) S.mata.chaves.push([venc[i], venc[i + 1]]); return S;
  },
  simularResto(S) { // depois de eliminado, o campeonato termina sozinho
    const r = M.criarRng(M.hash(S.seed, 'resto')); while (!S.fim) { if (!S.mata) { FL.registrar(S, { placar: { CASA: 0, FORA: 0 } }); continue; } const venc = S.mata.chaves.map(([a, b]) => { const [ga, gb, pen] = simRapido(S.times[a], S.times[b], r, true); return ga > gb || ga === gb && pen[0] > pen[1] ? a : b; }); if (venc.length === 1) { S.fim = true; S.campeao = venc[0]; } else { S.mata = { fase: S.mata.fase + 1, chaves: [] }; for (let i = 0; i < venc.length; i += 2) S.mata.chaves.push([venc[i], venc[i + 1]]); } } return S;
  },
  classificacao(S) { return S.times.map((_, i) => i).sort((a, b) => { const A = S.tab[a], B = S.tab[b]; return B[0] - A[0] || (B[5] - B[6]) - (A[5] - A[6]) || B[5] - A[5]; }); },
  elenco, simRapido, timeAmistoso: (nome, sigla, cor, cor2, nivel) => [nome, sigla, cor, cor2, nivel]
};
WF.FutsalLiga = FL;
})(typeof window !== 'undefined' ? window : globalThis);
