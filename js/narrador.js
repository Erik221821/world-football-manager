/* NARRADOR e AUXILIAR: transformam eventos reais do log em frases. Não alteram nada. */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor;
const F = {
  GOL: ['GOOOL do {T}! {a} manda para a rede!', 'É gol! {a} não perdoa e faz para o {T}!', 'Balançou a rede! {a}, do {T}!', 'Gol do {T}! Que momento de {a}!', 'Tá lá dentro! {a} marca e corre para a torcida!', 'Agora sim! {a} escolheu o canto e comemorou!', 'É rede, é festa, é do {T}! {a}!', '{a} viu o espaço e não pensou duas vezes: gol!', 'Solta o grito, torcida do {T}! {a} marcou!', 'Que pintura de {a}! O estádio veio abaixo!'],
  GOL_PEN: ['Gol de pênalti! {a} cobra com categoria.', 'Bola de um lado, goleiro do outro: gol de {a}!', '{a} não treme e converte o pênalti!', '{a} respirou fundo, bateu firme e fez!', 'Cobrança perfeita de {a}. Nem adiantava pular!'],
  DIFICIL: ['Que defesa de {a}! Salvou o {T}!', 'Milagre de {a}! Estava quase dentro!', '{a} voa e evita o gol!', 'Espetacular! {a} segura o resultado para o {T}!', 'De mão trocada! {a} tira o gol do adversário!', '{a} cresceu na frente do atacante e fechou tudo!', 'Como é que {a} chegou nessa bola?'],
  SIMPLES: ['{a} defende com tranquilidade.', 'Chute fraco, {a} fica com ela.', 'Sem problemas para {a}.', 'Segura firme, {a}.', 'Nas mãos de {a}, sem rebote.'],
  FORA: ['{a} finaliza e a bola vai para fora.', 'Passou longe o chute de {a}.', '{a} arrisca, mas sem direção.', 'Para fora! {a} lamenta.', '{a} pegou embaixo demais e mandou na arquibancada.', 'Saiu torto o chute de {a}.', '{a} bateu de primeira e errou o alvo.'],
  QUASE: ['Uhhh! {a} perde uma chance clara!', 'Inacreditável! {a} tinha tudo para marcar!', 'Passou raspando o chute de {a}!', 'Não acredito! {a} sozinho, e a bola saiu!', 'Essa {a} vai sonhar de noite!'],
  TRAVE: ['NA TRAVE! {a} quase marca!', 'O travessão salva! Que chute de {a}!', 'Explode no poste a bola de {a}!', 'Beijou a trave! {a} já ia comemorar!', 'O poste jogou de goleiro contra {a}!'],
  BLOQUEADO: ['{a} chuta em cima da marcação.', 'A defesa trava o chute de {a}.', 'Bloqueado! {a} tinha espaço.', 'Na hora H apareceu uma perna na frente de {a}.', '{a} bateu, a zaga se jogou e salvou.'],
  PEN_PERDIDO: ['{a} desperdiça o pênalti!', 'Perdeu! {a} não converte a cobrança!', 'Que chance jogada fora por {a}!'],
  PEN_NERVO: ['{a} tremeu na hora H e perdeu o pênalti!', 'O nervosismo pesou: {a} desperdiça a cobrança!', 'A perna pesou! {a} não aguentou a pressão.'],
  CONFUSAO: ['CONFUSÃO! {a} e {b} se estranham e os dois times se empurram!', 'O tempo fechou! Empurra-empurra depois da falta de {a} em {b}!', 'Virou bagunça: {a} e {b} peito com peito, e o árbitro corre para separar!'],
  FALTA_PEN: ['PÊNALTI! {a} derruba {b} na área!', 'O árbitro aponta a marca da cal! Falta de {a} em {b}!', 'É penal! {b} foi ao chão depois do toque de {a}!'],
  PERIGOSA: ['Falta perigosa de {a} em {b}.', '{b} é derrubado perto da área.', 'Boa chance de bola parada: {a} parou {b} na força.'],
  AMARELO: ['Cartão amarelo para {a}.', '{a} chega atrasado e leva o amarelo.', 'O árbitro adverte {a}.', '{a} passou do ponto e está pendurado.', 'Amarelo bem dado para {a}.'],
  VERMELHO: ['VERMELHO! {a} está expulso! {T} com um a menos!', '{a} vai para o chuveiro mais cedo! Expulso!', 'Complicou para o {T}! {a} leva o vermelho!'],
  SUB: ['Muda o {T}: sai {a}, entra {b}.', 'Substituição no {T}: {b} no lugar de {a}.', 'O técnico mexe: {b} entra e {a} vai descansar.', 'Sangue novo no {T}: {b} na vaga de {a}.'],
  LESAO: ['{a} sente e não consegue continuar.', 'Preocupação no {T}: {a} está machucado.', '{a} pede para sair. Tomara que não seja nada.'],
  ESCANTEIO: ['Escanteio para o {T}.', '{a} vai para a cobrança do escanteio.', 'Todo mundo na área! Escanteio para o {T}.', 'Bola na bandeirinha: {a} cobra.'],
  IMPEDIMENTO: ['Impedimento de {a}.', 'A bandeira sobe: {a} estava adiantado.', '{a} saiu cedo demais. Impedido.', 'Lance parado: {a} estava na frente.'],
  DRIBLE: ['Lindo drible de {a}!', '{a} deixa {b} para trás!', '{a} passou como se não houvesse ninguém!', 'Olha o que {a} fez com {b}!'],
  VAR_GOL: ['VAR em ação! O gol de {a} está em revisão...', 'Espera! O árbitro põe a mão no ouvido: revisão no gol de {a}.', 'Calma, torcida! A cabine chamou: gol de {a} em análise.'],
  VAR_PENALTI: ['O VAR chama! Pênalti em revisão...', 'O árbitro vai ao monitor conferir o pênalti.'],
  VAR_CONFIRMADO: ['Lance confirmado pelo VAR!', 'Vale! O VAR confirma a decisão.', 'Tudo certo! A cabine confirma e o jogo segue.'],
  VAR_ANULADO: ['ANULADO! O VAR aponta {m}.', 'Não vale! Decisão revista: {m}.', 'Não valeu! A imagem mostrou: {m}.'],
  PEN_DEFESA: ['PEGOU! {a} defende o pênalti de {b}!', 'Que defesa! {a} adivinha o canto e para a cobrança de {b}!', 'O goleiro venceu o duelo! {a} pega o pênalti!'],
  CORTE: ['{a} afasta o perigo.', '{a} corta o cruzamento.', '{a} sobe mais que todo mundo e corta.', 'Tira daí, {a}!']
};
const BT = raiz.WFM.Textos; // mais frases do banco (lib/textos-dados.js); sem ele valem só as daqui
if (BT) for (const k in F) F[k] = BT.lista('narrador.' + k, F[k]);
/* Narradores: cada um com o seu jeito. Os bordões foram escritos para o jogo; não são de nenhum narrador de verdade.
   ritmo e tom mudam a voz do aparelho quando a narração falada está ligada. */
const ESTILOS = {
  classico: { nome: 'Léo Andrade', rotulo: 'Clássico', desc: 'Calmo no meio, gigante no gol', ritmo: 1.08, tom: 1, F: { GOL: ['Preparou, olhou, bateu... é gooool! {a}, para o {T}!', 'Pode gritar, pode abraçar quem está do lado! Gol de {a}!', 'O relógio para, o estádio explode: gol do {T}! {a}!'], DIFICIL: ['Que mão é essa, {a}? Defesa para rever mil vezes!'], TRAVE: ['O ferro disse não para {a}!'], QUASE: ['Coração parado! {a} perdeu na cara do gol!'] }, INICIO: 'Senhoras e senhores, a bola vai rolar!', FIM: 'Acabou! Fim de papo no estádio!' },
  empolgado: { nome: 'Juca Trovão', rotulo: 'Empolgado', desc: 'Grita em todo lance', ritmo: 1.28, tom: 1.15, F: { GOL: ['GOOOOOL! É do {T}! É do povo! {a} incendiou o estádio!', 'Explodiu! Explodiu! {a} mandou um foguete! GOOOL!', 'Segura a emoção, minha gente! {a} faz um golaço!'], DIFICIL: ['Não é possível! Não é possível! {a} pegou tudo!', 'Parede! Muralha! {a} não deixa passar nada!'], TRAVE: ['Ai, ai, ai! Balançou a trave e o meu coração! {a}!'], QUASE: ['Pelo amor da bola, {a}! Essa era para fazer!'], FORA: ['Lá em cima! Lá na arquibancada! {a} caprichou na força!'], AMARELO: ['Pintou o amarelo para {a}! Segura essa perna!'], DRIBLE: ['Entortou! {a} deixou {b} procurando a bola!'] }, INICIO: 'Começou! Começou! Aperta o cinto que hoje tem!', FIM: 'Acabou! Que jogo, minha gente!' },
  poeta: { nome: 'Bento Alencar', rotulo: 'Poeta', desc: 'Cada lance vira um verso', ritmo: .98, tom: .92, F: { GOL: ['A bola beijou a rede como quem volta para casa. Gol de {a}!', 'Há gols que se fazem, e há gols que se escrevem. {a} escreveu este!', 'Silêncio de um lado, trovão do outro: {a}, gol do {T}!'], DIFICIL: ['{a} voou como quem não conhece o chão!', 'As mãos de {a} guardaram o sonho do {T}.'], TRAVE: ['A trave, essa velha ciumenta, negou o gol a {a}.'], QUASE: ['Por um fio de destino, a bola de {a} não entrou.'], FORA: ['{a} chutou para as estrelas.'], DRIBLE: ['{a} dançou, e {b} ficou olhando a música passar.'], LESAO: ['Dói em todo mundo: {a} não consegue seguir.'] }, INICIO: 'Abre-se a cortina: noventa minutos de história.', FIM: 'Apaga-se a luz do palco. Fim de jogo.' },
  raiz: { nome: 'Zé da Várzea', rotulo: 'Raiz', desc: 'Papo de beira de campo', ritmo: 1.14, tom: .86, F: { GOL: ['Guardou! {a} empurrou para dentro e correu para o abraço!', 'Tá no barbante, meu povo! {a}, do {T}!', 'Caixa! {a} não quis saber de enfeite e fez!'], DIFICIL: ['Goleirão de responsa! {a} foi lá e buscou!'], SIMPLES: ['Essa até meu tio pegava. Tranquilo, {a}.'], TRAVE: ['Carimbou o poste! Quase, {a}!'], QUASE: ['Ô, {a}! Essa nem na pelada de domingo se perde!'], FORA: ['Isolou! Alguém vai ter que pular o muro para buscar a bola de {a}.'], BLOQUEADO: ['Bateu na canela do zagueiro! Para a próxima, {a}.'], CONFUSAO: ['Ih, azedou! {a} e {b} querem resolver no braço!'], AMARELO: ['{a} chegou rasgando e levou o amarelinho.'], DRIBLE: ['Deu nó! {a} passou por {b} igual vento.'] }, INICIO: 'Rolou a redonda! Bora para o jogo!', FIM: 'Apitou! Agora é churrasco e resenha!' },
  tatico: { nome: 'Marina Prado', rotulo: 'Comentarista', desc: 'Explica o porquê de cada lance', ritmo: 1.1, tom: 1.12, voz: 1, F: { GOL: ['Gol do {T}! {a} atacou o espaço certo e definiu bem.', 'Repare no movimento: {a} saiu da marcação e fez o gol!', 'Gol construído com paciência, e {a} termina a jogada.'], DIFICIL: ['Bem colocado, {a} reagiu rápido e salvou o {T}.'], QUASE: ['Tomou a decisão certa, errou a execução: {a} perde a chance.'], FORA: ['{a} apressou o chute. Dava para dar mais um toque.'], BLOQUEADO: ['Boa leitura da defesa, que fecha o ângulo de {a}.'], IMPEDIMENTO: ['A linha subiu junta e deixou {a} impedido.'], CORTE: ['{a} leu o cruzamento antes de todo mundo.'], SUB: ['Mudança pensada no {T}: {b} entra para dar fôlego, sai {a}.'] }, INICIO: 'Começa o jogo. Vamos observar como cada time se arruma.', FIM: 'Fim de jogo. Venceu quem errou menos.' }
};
if (BT) for (const n in ESTILOS) for (const k in F) { const v = BT.lista(`narrador.${n}.${k}`, ESTILOS[n].F[k]); if (v.length) ESTILOS[n].F[k] = v; }
const FINTA = { corte: ['{a} cortou seco e deixou {b} no chão!', 'Corte de {a}! {b} passou lotado!'], pedalada: ['Pedala, {a}! {b} ficou só olhando!', 'Olha as pedaladas de {a} para cima de {b}!'], roleta: ['Roleta de {a}! Girou em cima de {b}!', 'Que giro de {a}! {b} procurou a bola e não achou!'], elastico: ['Elástico! {a} humilhou {b}!', '{a} puxou o elástico e levou {b} junto!'], caneta: ['Caneta! {a} passou a bola no meio das pernas de {b}!', 'Entre as pernas! {a} vai buscar do outro lado de {b}!'] };
const FRASE_PERIODO = { INTERVALO: 'Fim do primeiro tempo.', FIM90: 'Empate no tempo normal. Vamos para a prorrogação!', FIM: 'Apita o árbitro! Fim de jogo.' };
class Narrador {
  constructor(cfg) {
    this.j = {}; this.t = { CASA: cfg.casa.time.nome, FORA: cfg.fora.time.nome }; this.artilheiro = cfg.artilheiro; this.usos = {}; this.cache = {};
    this.cfg = cfg; this.estilo = ESTILOS[cfg.narrador] ? cfg.narrador : 'classico'; this.E = ESTILOS[this.estilo]; this.listas = {};
    const TR = raiz.WFM.Transmissao; this.EM = TR ? TR.escolher(cfg) : null; /* a emissora do jogo traz os bordões dela (ver transmissao.js) */ this.jog = {}; this.golsJ = {}; this.ctx = {}; this.classico = !!(cfg.regras && cfg.regras.classico); for (const L of ['casa', 'fora']) cfg[L].time.jogadores.forEach(x => { this.j[x.id] = x.nome; this.jog[x.id] = x; });
    if (raiz.WFM.Voz && raiz.WFM.Voz.preparar) raiz.WFM.Voz.preparar(this); // a voz falada já separa os nomes dos dois times
  }
  chave(e) {
    switch (e.tipo) {
      case 'GOL': return e.penalti ? 'GOL_PEN' : 'GOL';
      case 'DEFESA': return this.penDef && e.id === this.penDef.id + 1 ? 'PEN_DEFESA' : e.resultado;
      case 'CONFUSAO': return e.tipo;
      case 'FINALIZACAO': return e.resultado === 'GOL' || e.resultado === 'DEFENDIDO' || e.resultado === 'ANULADO' ? null : e.resultado === 'FORA' && e.xg >= .2 ? 'QUASE' : e.resultado;
      case 'PENALTI': if (e.resultado === 'DEFENDIDO') this.penDef = e; return e.resultado === 'GOL' || e.resultado === 'DEFENDIDO' ? null : e.nervo ? 'PEN_NERVO' : 'PEN_PERDIDO';
      case 'FALTA': return e.resultado === 'PENALTI' ? 'FALTA_PEN' : e.resultado === 'PERIGOSA' ? 'PERIGOSA' : null;
      case 'CARTAO': return e.resultado;
      case 'VAR': return e.resultado === 'REVISAO' ? 'VAR_' + e.lance : 'VAR_' + e.resultado;
      case 'SUBSTITUICAO': return 'SUB';
      case 'DRIBLE': return e.resultado === 'CERTO' && e.id % 3 === 0 ? 'DRIBLE' : null;
      case 'CORTE': return e.id % 3 === 0 ? 'CORTE' : null;
      case 'LESAO': case 'ESCANTEIO': case 'IMPEDIMENTO': return e.tipo;
    }
    return null;
  }
  frase(e) { const s = this.texto(e); Narrador.ultimo = { nar: this, e, txt: s }; return s; } // a voz falada (js/voz.js) pega daqui o lance da frase
  /* FALA: o que o narrador diz em voz alta (js/voz.js toca). Pedaços gravados (lib/vozes-narrador.js), nomes e times.
     Devolve { p: importância, partes: ['chave', { nome }, { time }] } ou null. Só os lances que valem a pena: não fala o tempo todo. */
  fala(e, txt) {
    const a = this.j[e.autor], b = this.j[e.alvo], T = this.t[e.time], n = x => x ? { nome: x } : null, P = (p, ...v) => { v = v.filter(Boolean); return v.length ? { p, partes: v } : null; }, k = e.tipo === 'LANCE' ? 'LANCE' : this.chave(e), t = String(txt || '');
    switch (e.tipo) {
      case 'GOL': { const pl = e.placar || [0, 0], grande = e.virou || e.acrescimo || /hat-trick/i.test(t) || e.id % 3 === 0;
        return P(5, grande ? 'gol_longo' : 'gol', n(a), T ? { time: T } : null, /golaço|pintura|foguete|incendiou/i.test(t) || e.id % 5 === 0 ? 'golaco' : null, e.virou ? 'virada' : e.empatou ? 'empate' : null, /hat-trick/i.test(t) ? 'hattrick' : null, e.acrescimo && e.periodo >= 2 ? 'acrescimos' : null,
          ...(pl[0] <= 6 && pl[1] <= 6 ? (pl[0] >= pl[1] ? [`placar_${pl[0]}_${pl[1]}`] : [`n${pl[0]}`, 'a', `n${pl[1]}`]) : [])); }
      case 'DEFESA': return k === 'PEN_DEFESA' ? P(4, 'defesa_de', n(a)) : k === 'DIFICIL' ? P(3, a ? 'defesa_de' : 'defesa', n(a)) : P(1, 'defendeu');
      case 'FINALIZACAO': return k === 'TRAVE' ? P(3, n(a), 'trave') : k === 'QUASE' ? P(3, n(a), 'chutou', 'perdeu') : k === 'FORA' ? P(2, n(a), 'chutou', 'fora') : null;
      case 'PENALTI': return k ? P(4, 'perdeu', n(a)) : null;
      case 'FALTA': return k === 'FALTA_PEN' ? P(4, 'penalti') : k === 'PERIGOSA' ? P(1, 'falta') : null;
      case 'CARTAO': return k === 'VERMELHO' ? P(4, 'vermelho_para', n(a), 'expulso') : k === 'AMARELO' ? P(2, a ? 'amarelo_para' : 'amarelo', n(a)) : null;
      case 'VAR': return e.resultado === 'REVISAO' ? P(4, 'var') : e.resultado === 'ANULADO' ? P(4, 'var_anulado') : e.resultado === 'CONFIRMADO' ? P(3, 'var_ok') : null;
      case 'SUBSTITUICAO': return b ? P(2, 'sub', 'entra', n(b)) : P(2, 'sub');
      case 'ESCANTEIO': return P(1, 'escanteio');
      case 'IMPEDIMENTO': return P(1, 'impedimento');
      case 'DRIBLE': return k || e.finta ? P(1, 'drible_de', n(a)) : null;
      case 'LANCE': return a ? P(1, e.area ? 'area' : 'domina', n(a)) : null; // quem domina a bola perto da área (só no arcade)
      case 'PERIODO': return e.resultado === 'INICIO' ? P(4, e.periodo === 1 ? 'inicio' : e.periodo === 2 ? 'segundo' : null) : e.resultado === 'INTERVALO' && e.periodo === 1 ? P(4, 'intervalo') : e.resultado === 'FIM90' ? P(4, 'prorrogacao') : e.resultado === 'FIM' ? P(4, 'fim') : null;
    }
    return null;
  }
  texto(e) {
    const EM = this.EM; if (e.tipo === 'PERIODO') return e.resultado === 'INICIO' && e.periodo === 1 ? (this.classico ? 'É clássico! ' : '') + (EM ? EM.INICIO + ' ' : '') + this.E.INICIO : e.resultado === 'FIM' ? this.E.FIM + (EM ? ' ' + EM.FIM : '') : e.resultado === 'INTERVALO' && e.periodo <= 2 && EM ? FRASE_PERIODO.INTERVALO + ' ' + EM.INTERVALO :e.resultado === 'INICIO' ? { 1: 'Bola rolando!', 2: 'Começa o segundo tempo!', 3: 'Começa a prorrogação!', 4: 'Últimos 15 minutos da prorrogação!' }[e.periodo] : e.resultado === 'INTERVALO' && e.periodo > 2 ? 'Fim do primeiro tempo da prorrogação.' : FRASE_PERIODO[e.resultado];
    if (e.tipo === 'TATICA') return `${this.t[e.time]} ${e.texto}.`;
    if (e.tipo === 'CONVERSA') return `${this.t[e.time]}: o técnico decide ${e.resultado} o time.`;
    if (e.tipo === 'DRIBLE' && e.finta && FINTA[e.finta]) return FINTA[e.finta][e.id % 2].replace('{a}', this.j[e.autor]).replace('{b}', this.j[e.alvo] || 'o marcador');
    const k = this.chave(e); if (!k) return null; const alvo = k === 'PEN_DEFESA' ? this.penDef.autor : e.alvo;
    let s = this.lista(k)[this.variante(e, k)].replace('{T}', this.t[e.time]).replace('{a}', this.j[e.autor]).replace('{m}', e.motivo || '').replace('{b}', this.j[alvo] || 'o adversário');
    if (e.tipo === 'GOL') {
      if (e.acrescimo) s = `Aos ${e.minuto}+${e.acrescimo}! ` + s;
      if (e.virou) s += ' É a virada!'; else if (e.empatou) s += ' Tudo igual!';
      if (this.artilheiro === e.autor) s += ' É o artilheiro da temporada!'; s += this.contexto(e);
      if (e.assistencia) s += ` Passe de ${this.j[e.assistencia]}.`;
      s += ` (${e.placar[0]} x ${e.placar[1]})`;
    }
    if (e.segundoAmarelo) s += ' Foi o segundo amarelo.';
    if (e.tipo === 'SUBSTITUICAO' && e.motivo !== 'técnico') s += ` (${e.motivo})`;
    if (e.evitouDerrota) s += ' Defesa que valeu ponto!';
    return s;
  }
  contexto(e) { // o que torna este gol especial, só com o que a partida já sabe: gols dele no jogo, estreia, sequência, acréscimos e clássico
    if (this.ctx[e.id] !== undefined) return this.ctx[e.id]; const id = e.autor, n = this.golsJ[id] = (this.golsJ[id] || 0) + 1, j = this.jog[id] || {}, C = this.cfg.contexto || {}, v = [], q = e.id % 3;
    if (n === 2) v.push(['É o segundo dele no jogo!', 'Dobrou a conta: dois gols dele hoje!', 'De novo ele! Dois no jogo!'][q]); else if (n === 3) v.push(['HAT-TRICK! Três gols no mesmo jogo!', 'Três! Pode levar a bola para casa!', 'É hat-trick! Noite histórica!'][q]); else if (n > 3) v.push(`Já são ${n} gols dele nesta partida!`);
    const gc = C.golsClube && C.golsClube[id]; if (gc === 0) v.push('É o primeiro gol dele com esta camisa!'); else if (j.jogos === 0 && n === 1) v.push('E logo na estreia!');
    const sq = C.seqGols && C.seqGols[id]; if (sq >= 2 && n === 1) v.push(`É o ${sq + 1}º jogo seguido dele balançando a rede!`);
    const dif = Math.abs(e.placar[0] - e.placar[1]); if (e.acrescimo && e.periodo >= 2 && dif <= 1) v.push(['No apagar das luzes!', 'Já nos acréscimos, quando ninguém esperava!', 'No último suspiro do jogo!'][q]);
    if (this.classico && (n === 1 || e.virou)) v.push(['Gol em clássico vale em dobro!', 'Clássico é assim: quem faz vira herói!', 'Num clássico, esse gol fica na história!'][q]);
    return this.ctx[e.id] = v.length ? ' ' + v.join(' ') : '';
  }
  lista(k) { // as frases do narrador aparecem alternadas com as gerais e com os bordões da emissora
    if (this.listas[k]) return this.listas[k]; const a = this.E.F[k] || [], em = this.EM && this.EM.F[k] || [], r = []; F[k].forEach((f, i) => { if (a.length) r.push(a[i % a.length]); if (em.length && i % 2 === 0) r.push(em[(i / 2) % em.length]); r.push(f); }); return this.listas[k] = r;
  }
  variante(e, k) { // roda as frases em sequência para não repetir; o mesmo lance mantém a mesma frase
    const c = e.id + k; if (this.cache[c] === undefined) { if (this.usos[k] === undefined) this.usos[k] = e.id; this.cache[c] = this.usos[k]++ % this.lista(k).length; }
    return this.cache[c];
  }
  ambiente(k) { // comentário entre os lances: torcida, mascote, clima e bandeirão
    const org = t => t.organizada.replace(/^Torcida /, 'do '), A = this.cfg.casa.time, B = this.cfg.fora.time, v = [], m = A.mascote, c = this.cfg.clima, vis = this.cfg.visita; if (A.organizada) v.push(`A torcida ${org(A)} não para de cantar.`, `Sobe o bandeirão: “${A.bandeirao}”!`); if (m) v.push(`O mascote do ${A.nome}, ${m.artigo} ${m.nome}, agita a beira do campo.`); if (B.organizada && vis > .6) v.push(`A torcida ${org(B)} viajou em peso e faz barulho.`); else if (B.organizada && vis < .25) v.push(`Pouca gente do ${B.nome} no setor visitante.`);
    if (c === 'chuva') v.push('A chuva deixa a bola rápida e o gramado escorregadio.'); if (c === 'calor') v.push('Calor forte: quem dosar melhor o fôlego leva vantagem.'); if (c === 'neve') v.push('Neva no estádio, e a bola corre menos.'); if (c === 'vento') v.push('O vento atrapalha os lançamentos.'); if (A.patro && A.patro.estadio) v.push(`Jogo com o apoio de ${A.patro.estadio}.`); return v.length ? v[k % v.length] : '';
  }
  minuto(e) { return e.acrescimo ? `${e.minuto}+${e.acrescimo}'` : `${e.minuto}'`; }
  alertas(partida, lado, tl) { // mensagens curtas do auxiliar, só com o que já aconteceu
    const i = Math.min(partida.minutos.length, Math.floor(tl / 60)) - 1; if (i < 8) return [];
    const out = [], q = partida.quadros.filter(x => x.tl <= tl).pop()[lado], cond = partida.minutos[i].cond, s = lado === 'CASA' ? 1 : -1, rival = lado === 'CASA' ? 'FORA' : 'CASA';
    const R = M.resumo(partida, tl), eu = R[lado], ele = R[rival];
    const c = q.filter(p => p.slot[0] !== 'GOL' && cond[p.id] !== undefined).sort((a, b) => cond[a.id] - cond[b.id])[0];
    if (c && cond[c.id] < 80) out.push({ ico: '🔋', txt: `${this.j[c.id]} está cansado (${cond[c.id]}%).` });
    const mom = partida.minutos.slice(Math.max(0, i - 6), i + 1).reduce((a, m) => a + m.mom, 0) / 7 * s;
    if (mom > .15) out.push({ ico: '📈', txt: 'O momento é nosso. Vale arriscar mais.' }); else if (mom < -.15) out.push({ ico: '📉', txt: 'Eles estão melhores agora. Cuidado.' });
    if (ele.posse >= 54) out.push({ ico: '🎯', txt: 'Eles dominam o meio-campo. Um meia a mais ajudaria.' });
    const am = q.find(p => R.jogadores[p.id] && R.jogadores[p.id].amarelo && (p.slot[0] === 'ZAG' || p.slot[0] === 'LAT'));
    if (am) out.push({ ico: '🟨', txt: `${this.j[am.id]} está amarelado na defesa.` });
    if (eu.xg - eu.gols > 1) out.push({ ico: '⚽', txt: 'Criamos bastante, falta caprichar na finalização.' });
    if (q.length < 11) out.push({ ico: '🟥', txt: `Estamos com ${q.length} em campo.` });
    return out.slice(0, 3);
  }
}
Narrador.ESTILOS = ESTILOS;
raiz.WFM.Narrador = Narrador;
if (typeof module !== 'undefined' && module.exports) module.exports = Narrador;
})(typeof window !== 'undefined' ? window : globalThis);
