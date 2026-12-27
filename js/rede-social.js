/* REDE SOCIAL DO ATLETA (carreira de jogador): depois de cada jogo sai um post automático seu, e torcedores e imprensa
   comentam conforme a nota, os gols, a derrota, o clássico contra o rival e as polêmicas. Alguns comentários pedem
   resposta: a escolha mexe no ânimo, na fama, na torcida, na imagem e nos seguidores. As manchetes da fofoca
   (vida-jogador.js) também aparecem no feed. Campos novos em C.eu.atl.rs; nascem sozinhos em saves antigos. Sem tela. */
(function (raiz) {
'use strict';
const W = raiz.WFM, { Motor: M, Carreira: K } = W, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10, vg = v => String(v).replace('.', ',');
const antes = {}; for (const k of ['depoisDoJogoEu', 'fofoca']) antes[k] = K[k];
const TORC = ['@torcedor_raiz', '@arquibancada10', '@doidopelotime', '@vovó_do_gol', '@meninodaGeral', '@camisa12oficial', '@fiel_desde_1999', '@resenhaFC'];
const RIVAL = ['@rival_secador', '@zueiraRival', '@anti_você'], IMPR = ['📰 Jornal da Tarde Esportiva', '🎙️ TV Resenha', '📻 Rádio Bola Cheia', '🗞️ Portal Bastidores'];
const BT = raiz.WFM.Textos || { lista: (k, r) => r, um: (C, k, r) => r }; // mais frases: lib/textos-dados.js
/* frases por clima: {n} = seu nome, {t} = seu time, {r} = rival */
const FR = {
  craque: ['Que jogo, {n}! Joga muito!', 'Melhor em campo de novo 🔥', 'Esse é o cara do {t}!', 'Pode pedir música!', 'Renova logo com esse menino!'],
  bom: ['Boa partida, {n} 👏', 'Tá evoluindo a cada jogo', 'Assim que se joga!', 'Gostei da entrega hoje'],
  gol: ['GOLAÇO! ⚽⚽', 'Artilheiro da galera!', 'Bota na conta do {n}!', 'Que finalização!'],
  ruim: ['Hoje não foi o seu dia...', 'Precisa melhorar, {n}', 'Cadê aquele jogador da temporada passada?', 'Treina mais e fala menos'],
  derrota: ['Que derrota doída 😢', 'Cabeça erguida, {t}!', 'Time apático hoje...', 'Vamos virar essa página'],
  rival: ['Ganhar do {r} não tem preço!! 😎', 'Freguês é freguês 😂', 'O {r} vai sonhar com você'],
  rivalPerde: ['Perder pro {r} é inadmissível!', 'Vergonha no clássico...', 'Clássico se ganha, {n}!'],
  rivalEmpata: ['Clássico empatado, ninguém saiu feliz', 'Faltou pouco para ganhar do rival'],
  zoa: ['Mais um jogo de figurante 🥱', 'Superestimado demais', 'Esse aí só sabe dar entrevista'],
  imprensa: ['{n} foi o destaque do {t} na rodada.', 'Os números de {n} chamam a atenção dos grandes clubes.', 'Comissão técnica elogia a evolução de {n}.'],
  imprensaRuim: ['{n} vive fase irregular no {t}.', 'Atuação de {n} preocupa a torcida.'],
  vermelho: ['Expulsão boba, deixou o time na mão 😡', 'Cabeça quente atrapalha, {n}', 'Esse cartão vai custar caro']
};
for (const k in FR) FR[k] = BT.lista('rede.' + k, FR[k]);
/* o mesmo sorteio de sempre; se a frase saiu há pouco no feed, vale a próxima da lista (sem gastar outro sorteio) */
const semRepetir = (v, i, C, ri, agora) => { const ja = new Set(agora.concat(...rs(C.eu).posts.slice(0, 4).map(p => p.coms || [])).map(c => c.txt)); for (let n = 0; n < v.length; n++) { const s = troca(v[(i + n) % v.length], C, ri); if (!ja.has(s)) return s; } return troca(v[i], C, ri); };
/* comentários que pedem resposta: [texto do comentário, quem, [botão, resposta pública, efeitos]] */
const PEDE = {
  critica: { ico: '😠', txt: 'Tem torcedor dizendo que você não merece a camisa.', quem: 'torcida', ops: [['Responder com educação', '“Respeito a crítica. Vou dar a resposta em campo.”', { torcida: 2, img: 2, seg: 1500 }], ['Rebater na lata', '“Quem fala muito não entende de futebol.”', { fama: 2, torcida: -4, img: -3, seg: 4000 }], ['Ignorar', '', { moral: -2 }]] },
  rival: { ico: '😏', txt: 'A torcida rival está provocando você nos comentários.', quem: 'rival', ops: [['Provocar de volta', '“Freguês é freguês. 😎”', { fama: 3, torcida: 3, img: -2, seg: 6000 }], ['Mostrar respeito', '“Clássico é festa. Respeito ao adversário.”', { img: 3, fama: 1, seg: 1000 }], ['Postar só o placar', '⚽ (só o placar, sem legenda)', { torcida: 1, seg: 2500 }]] },
  polemica: { ico: '🔥', txt: 'Um lance seu virou polêmica e todo mundo está pedindo uma explicação.', quem: 'imprensa', ops: [['Pedir desculpas', '“Errei e peço desculpas. Não vai se repetir.”', { img: 3, moral: -1, conf: 1, seg: 1000 }], ['Dizer que faria de novo', '“Futebol é contato. Faria tudo de novo.”', { fama: 3, img: -4, conf: -2, seg: 7000 }], ['Ficar calado', '', { img: -1 }]] },
  elogio: { ico: '🌟', txt: 'Uma lenda do clube elogiou você nas redes.', quem: 'imprensa', ops: [['Agradecer com humildade', '“Obrigado, ídolo! Aprendi vendo você jogar.”', { torcida: 3, img: 2, moral: 3, seg: 3000 }], ['Dizer que vai superá-lo', '“Vou passar o seu recorde, pode anotar.”', { fama: 4, torcida: -1, img: -1, seg: 8000 }]] },
  derrota: { ico: '💬', txt: 'Depois da derrota, a torcida quer ouvir você.', quem: 'torcida', ops: [['Assumir a culpa junto', '“A culpa é de todos nós. Vamos dar a volta por cima.”', { torcida: 3, conf: 1, moral: 1, seg: 1500 }], ['Culpar a arbitragem', '“Fomos prejudicados de novo.”', { fama: 2, img: -2, conf: -1, seg: 3500 }], ['Não postar nada hoje', '', {}]] },
  fofoca: { ico: '📰', txt: 'Uma manchete sobre você está bombando.', quem: 'imprensa', ops: [['Desmentir com bom humor', '“Inventaram de novo 😂 Foco total no próximo jogo.”', { img: 2, fama: 1, seg: 3000 }], ['Postar uma indireta', '“Tem gente que adora falar da vida dos outros…”', { fama: 3, img: -2, seg: 6000 }], ['Ignorar', '', {}]] },
  janela: { ico: '⏳', txt: 'Dizem que o maior rival quer contratar você.', quem: 'imprensa', ops: [['Desmentir na hora', '“Nem de férias eu passo naquela rua.”', { torcida: 4, conf: 1, seg: 2000 }], ['Postar uma ampulheta ⏳', '⏳', { fama: 3, torcida: -5, seg: 12000 }, 'propostas'], ['Fingir que não viu', '', { torcida: -1 }]] }
};
const ROT = { conf: 'Técnico', torcida: 'Torcida', fama: 'Fama', img: 'Imagem', moral: 'Ânimo', seg: 'Seguidores' };
function rs(e) { const a = K.atlEu(e), r = a.rs = a.rs || {}; r.posts = r.posts || []; if (typeof r.n !== 'number') r.n = 0; if (typeof r.vistos !== 'number') r.vistos = 0; return r; }
function aplicar(C, x) {
  const e = C.eu, j = K.eu(C), v = K.vidaEu ? K.vidaEu(C) : null, s = (o, k, d, a, b) => { o[k] = r1(lim((+o[k] || 0) + d, a, b)); }; if (!x || !j) return;
  if (x.conf) s(e, 'conf', x.conf, 0, 100); if (x.torcida) s(e, 'torcida', x.torcida, 0, 100); if (x.fama) s(e, 'fama', x.fama > 0 ? x.fama * Math.max(.15, 1 - e.fama / 120) : x.fama, 0, 100); if (x.img && v) s(v, 'img', x.img, 0, 100);
  if (x.moral) j.moral = Math.round(lim(j.moral + x.moral, 20, 100)); if (x.seg) e.seg = Math.max(0, Math.round((+e.seg || 0) + x.seg * (1 + e.fama / 50)));
}
const troca = (s, C, ri) => { const j = K.eu(C), t = K.meuClube(C); return s.replace(/\{n\}/g, j ? j.nome.split(' ')[0] : 'craque').replace(/\{t\}/g, t ? t.nome : 'time').replace(/\{r\}/g, ri ? ri.nome : 'rival'); };
Object.assign(K, {
  PEDIDOS_REDE: PEDE, ROT_REDE: ROT, efeitoRede: aplicar,
  redeSocialEu(C) { return rs(C.eu); },
  efeitosRedeTxt(x) { return Object.entries(x || {}).filter(([k, d]) => ROT[k] && d).map(([k, d]) => ({ k, d, txt: `${ROT[k]} ${d > 0 ? '▲' : '▼'}` })); },
  postRede(C, p) { // põe um post no topo do feed
    const r = rs(C.eu); p.id = 'p' + ++r.n; p.q = this.nomeData(C); p.a = this.ano(C); r.posts.unshift(p); r.posts.length = Math.min(r.posts.length, 25); return p;
  },
  postsNovosRede(C) { const r = rs(C.eu); return r.posts.filter(p => p.nova).length; },
  pendenteRede(C) { return rs(C.eu).posts.find(p => p.pede && p.resp === undefined) || null; },
  vistoRede(C) { rs(C.eu).posts.forEach(p => { delete p.nova; }); },
  responderRede(C, id, i) { // responde ao comentário que pede resposta
    const p = rs(C.eu).posts.find(x => x.id === id), P = p && PEDE[p.pede], o = P && P.ops[i]; if (!o || p.resp !== undefined) return null; p.resp = i; aplicar(C, o[2]); if (o[3] === 'propostas' && this.gerarPropostas && this.janela(C)) this.gerarPropostas(C); // a ampulheta acorda os empresários
    if (o[1]) { p.coms.push({ eu: 1, txt: o[1] }); const mais = o[2].img < 0 ? BT.lista('rede.respostaRuim', ['Que mancada 🤦', 'Respeita o torcedor!', 'KKKK polêmico']) : BT.lista('rede.respostaBoa', ['Esse é o cara! 👏', 'Que classe', 'Respeito total']); p.coms.push({ quem: TORC[(rs(C.eu).n + i) % TORC.length], txt: mais[(rs(C.eu).n + i) % mais.length], h: o[2].img < 0 ? -1 : 1 }); }
    if (o[2].img <= -3 && this.fofoca) this.fofoca(C, '📱', 'Resposta nas redes', `${this.eu(C).nome} respondeu: ${o[1]}`, -1); return o;
  },
  gerarPostJogo(C, jogo, u, x) { // o post de depois do jogo e os comentários de quem viu
    if (!u || !C.eu) return null; const r = this.rng(C, 'rede', jogo.id, ...(C.eu.id && C.eu.id !== 'eu_1' ? [C.eu.id] : [])), meu = x.L, ri = this.time(C, meu === 'CASA' ? jogo.fora : jogo.casa), t = x.t;
    const g = u.pl[meu === 'CASA' ? 0 : 1], s = u.pl[meu === 'CASA' ? 1 : 0], venc = g > s, perd = g < s, classico = !!(t && ri && (this.ehClassico ? this.ehClassico(C, t, ri) : t.rival === ri.id || ri.rival === t.id)), verm = !!(u.verm);
    let txt, ico, fama = this.eu(C) ? C.eu.fama : 0; const nome = ri ? ri.nome : 'adversário';
    if (!u.jogou) { if (!r.chance(.35)) return null; ico = '🙌'; txt = venc ? `Vitória do grupo contra o ${nome}! Seguimos juntos. 💪` : perd ? 'Dia difícil. Vamos trabalhar para a próxima.' : 'Ponto fora de casa também conta. Bora!'; }
    else if (u.gols >= 2) { ico = '⚽'; txt = `${u.gols} gols ${venc ? 'e vitória' : ''} contra o ${nome}! Obrigado, torcida! 🔥`; }
    else if (u.gols) { ico = '⚽'; txt = venc ? `Gol e vitória! Que noite! #${(t.sigla || 'TIME')}` : `Deixei o meu, mas queria a vitória. Seguimos.`; }
    else if (u.assist) { ico = '👟'; txt = 'Passe para o gol é tão bom quanto fazer! 🤝'; }
    else if (u.nota >= 7.5) { ico = '⭐'; txt = venc ? 'Mais três pontos! Trabalho de todos.' : 'Dei o meu máximo hoje.'; }
    else if (perd) { ico = '😔'; txt = classico ? `Doeu perder o clássico. A resposta vem no próximo.` : 'Não era o resultado que a gente queria. Cabeça erguida.'; }
    else { ico = venc ? '💪' : '🤝'; txt = venc ? 'Vitória importante! Vamos que vamos.' : 'Um ponto. Agora é descansar e voltar.'; }
    const caso = !u.jogou ? (venc ? 'foraVenceu' : perd ? 'foraPerdeu' : 'foraEmpatou') : u.gols >= 2 ? (venc ? 'variosGolsVenceu' : 'variosGols') : u.gols ? (venc ? 'golVenceu' : 'gol') : u.assist ? 'assistencia' : u.nota >= 7.5 ? (venc ? 'destaqueVenceu' : 'destaque') : perd ? (classico ? 'perdeuClassico' : 'perdeu') : venc ? 'venceu' : 'empatou'; txt = BT.um(C, 'rede.post.' + caso, txt, { g: u.gols });
    const coms = [], diz = (q, k, h) => { const v = FR[k]; coms.push({ quem: q, txt: semRepetir(v, r.int(v.length), C, ri, coms), h }); }, T = () => r.item(TORC);
    if (u.jogou) { if (u.nota >= 7.8 || u.mvp) { diz(T(), 'craque', 1); diz(T(), 'craque', 1); } else if (u.nota >= 6.8) diz(T(), 'bom', 1); else if (u.nota < 6.1) { diz(T(), 'ruim', -1); if (r.chance(.6)) diz(T(), 'ruim', -1); } if (u.gols) diz(T(), 'gol', 1); if (verm) diz(T(), 'vermelho', -1); }
    if (perd) diz(T(), 'derrota', perd && u.nota >= 7 ? 1 : -1); if (classico) diz(T(), venc ? 'rival' : perd ? 'rivalPerde' : 'rivalEmpata', venc ? 1 : -1); if (classico && !perd && r.chance(.7)) diz(r.item(RIVAL), 'zoa', -1);
    if (u.jogou && fama >= 15 && r.chance(.6)) diz(r.item(IMPR), u.nota >= 6.8 ? 'imprensa' : 'imprensaRuim', u.nota >= 6.8 ? 1 : -1);
    if (!coms.length) diz(T(), 'bom', 1);
    const pede = verm ? 'polemica' : classico && !perd && u.jogou ? 'rival' : perd && u.jogou && u.nota < 6.4 ? 'critica' : perd && r.chance(.4) ? 'derrota' : u.jogou && (u.nota >= 8 || u.mvp) && r.chance(.35) ? 'elogio' : null;
    const curt = Math.round((400 + fama * fama * 6) * (u.jogou ? .6 + Math.max(0, u.nota - 6) * .4 + u.gols * .5 : .3) * r.entre(.8, 1.3));
    const p = this.postRede(C, { tipo: 'jogo', ico, txt, coms, curt, pede: pede || undefined, nova: 1, jogo: jogo.id, pl: u.pl.slice(), casa: jogo.casa, fora: jogo.fora });
    C.eu.seg = Math.max(0, Math.round((+C.eu.seg || 0) + curt * .4)); return p;
  },
  depoisDoJogoEu(C, jogo, partida, x, fora) {
    const r = antes.depoisDoJogoEu.call(this, C, jogo, partida, x, fora), u = C.eu && C.eu.ult; if (u && u.jogo === jogo.id && !u.rede) { u.verm = (partida.eventos || []).some(e => e.tipo === 'CARTAO' && e.autor === x.j.id && e.resultado !== 'AMARELO') ? 1 : 0; u.rede = 1; try { this.gerarPostJogo(C, jogo, u, x); } catch (er) { /* o post é enfeite: nunca atrapalha o jogo */ } } return r;
  },
  fofoca(C, ico, tit, txt, img, tv) { // manchete nova também aparece no feed, com reação da galera
    const r = antes.fofoca.apply(this, arguments); if (C.eu && tit !== 'Resposta nas redes') { const g = this.rng(C, 'redeFof', C.data, rs(C.eu).n), boa = (img || 0) >= 0; this.postRede(C, { tipo: 'fofoca', ico: ico || '📰', txt: `${tit}: ${txt}`, quem: 'imprensa', coms: [{ quem: g.item(TORC), txt: (v => semRepetir(v, g.int(v.length), C, null, []))(img > 0 || !BT.B ? (boa ? BT.lista('rede.fofocaBoa', ['Orgulho! ❤️', 'Que exemplo!', 'Esse é dos nossos']) : ['Ihhh, será?', 'Fake news!', 'Foca no futebol!']) : boa ? BT.lista('rede.fofocaNeutra', ['Só se fala nisso']) : BT.lista('rede.fofocaRuim', ['Ihhh, será?', 'Fake news!', 'Foca no futebol!'])), h: boa ? 1 : -1 }], pede: !boa && g.chance(.5) ? 'fofoca' : undefined, nova: 1, curt: Math.round(300 + C.eu.fama * 40) }); } return r;
  }
});
})(typeof window !== 'undefined' ? window : globalThis);
