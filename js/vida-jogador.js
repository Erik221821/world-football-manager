/* VIDA FORA DE CAMPO DO JOGADOR: amizades e brigas no vestiário, chance de ir para a seleção, coletivas e programas de TV,
   fofoca, caridade, pedidos de ajuda, ONG, time de várzea próprio, investimentos e bens de luxo.
   Na carreira de técnico: brigas entre jogadores chegam como conversa. Completa jogador.js e craque.js; sem tela.
   Tudo é ficção: programas, veículos, empresas e pessoas não existem. Os campos novos ficam em C.eu.vida e nascem sozinhos em saves antigos. */
(function (raiz) {
'use strict';
const W = raiz.WFM, { Motor: M, Dados: D, Carreira: K } = W, E = W.ECONOMIA, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10;
const antes = {}; for (const k of ['avancar', 'depoisDoJogoEu', 'entrevistaEu', 'responderEntrevistaEu', 'ofertasVarzea', 'aceitarEu', 'puxarConversa', 'comprarLoja']) antes[k] = K[k];
const ex = C => C.eu && C.eu.id && C.eu.id !== 'eu_1' ? [C.eu.id] : [];
const base = () => Math.max(60, E.salario * K.valorBase(66)); // a mesma régua de preço da loja
const BT = raiz.WFM.Textos || { um: (C, k, r) => r, alt: (k, r) => r, hash: () => 0 }; // variações das frases: lib/textos-dados.js
const sobrenome = n => String(n || '').trim().split(' ').pop();

/* ---------- loja: mais coisas para comprar (entram nas abas da loja que já existe) ---------- */
const NOVOS = {
  ro_bone: { cat: 'roupa', nome: 'Boné com o seu número', ico: '🧢', k: .02, txt: 'A torcida copia. Um pouco de torcida.', torcida: .5 },
  ro_tenis: { cat: 'roupa', nome: 'Tênis de colecionador', ico: '👟', k: .05, txt: 'Edição limitada. Todo mundo pergunta onde comprou.', fama: .5 },
  ro_terno: { cat: 'roupa', nome: 'Terno sob medida', ico: '🤵', k: .08, txt: 'Elegante nas premiações.', fama: 1 },
  ro_jaqueta: { cat: 'roupa', nome: 'Jaqueta de grife', ico: '🧥', k: .15, txt: 'Chegada ao estádio de capa de revista.', fama: 1.5 },
  re_esporte: { cat: 'relogio', nome: 'Relógio esportivo', ico: '⌚', k: .06, txt: 'Bonito e resistente.', fama: .5 },
  re_ouro: { cat: 'relogio', nome: 'Relógio de ouro', ico: '⌚', k: .6, txt: 'Brilha em todas as fotos.', fama: 2 },
  re_diamante: { cat: 'relogio', nome: 'Relógio cravejado de diamantes', ico: '💎', k: 2.2, txt: 'Muita fama. Alguns acham ostentação.', fama: 4, img: -1 },
  jo_anel: { cat: 'joia', nome: 'Anel de campeão', ico: '💍', k: .3, txt: 'Para lembrar das conquistas.', fama: 1 },
  jo_brinco: { cat: 'joia', nome: 'Brinco de diamante', ico: '💎', k: .4, txt: 'Aparece em todo close da TV.', fama: 2 },
  jo_cordao: { cat: 'joia', nome: 'Cordão com o seu número', ico: '📿', k: .5, txt: 'Pesado e dourado.', fama: 2 },
  jo_alianca: { cat: 'joia', nome: 'Aliança de noivado', ico: '💍', k: .25, txt: 'O pedido de casamento comoveu a torcida. Ânimo sempre alto.', torcida: 2, moral: 70, img: 2 },
  ga_eletrico: { cat: 'garagem', nome: 'Carro elétrico', ico: '🔌', k: .7, txt: 'Silencioso e bom para o planeta. A imagem melhora.', moral: 58, img: 2 },
  ga_blindado: { cat: 'garagem', nome: 'Carro blindado', ico: '🚐', k: 1.2, txt: 'Segurança para a família.', moral: 60 },
  ga_classico: { cat: 'garagem', nome: 'Carro clássico restaurado', ico: '🚗', k: 1.4, txt: 'Peça de museu. Os colecionadores piram.', fama: 2, moral: 60 },
  ca_praia: { cat: 'casa', nome: 'Casa de praia', ico: '🏖️', k: 2.5, txt: 'Folga com o pé na areia. Ânimo alto.', moral: 74 },
  ca_cobertura: { cat: 'casa', nome: 'Cobertura de frente para o mar', ico: '🌇', k: 3.5, txt: 'Vista para o mar e festa de aniversário famosa.', fama: 3, moral: 73 },
  ca_fazenda: { cat: 'casa', nome: 'Fazenda no interior', ico: '🐄', k: 4, txt: 'Paz para descansar. O fôlego volta mais rápido.', moral: 75, cond: 1 },
  lx_cavalo: { cat: 'luxo', nome: 'Cavalo de corrida', ico: '🐎', k: 1.5, txt: 'Corre no seu nome no hipódromo.', fama: 2 },
  lx_lancha: { cat: 'luxo', nome: 'Lancha', ico: '🚤', k: 2, txt: 'Passeios no fim de semana.', fama: 3, moral: 66 },
  lx_arte: { cat: 'luxo', nome: 'Quadro de pintor famoso', ico: '🖼️', k: 3, txt: 'Arte na sala. Os jornais elogiam o bom gosto.', fama: 2, img: 1 },
  lx_iate: { cat: 'luxo', nome: 'Iate', ico: '🛥️', k: 8, txt: 'Festa no mar. Muita fama, e um pouco de ostentação.', fama: 6, img: -1, moral: 70 },
  lx_jatinho: { cat: 'luxo', nome: 'Jatinho particular', ico: '🛩️', k: 18, txt: 'Viaja sem cansar. O fôlego volta mais rápido.', fama: 8, cond: 2 },
  ro_smoking: { cat: 'roupa', nome: 'Smoking de gala', ico: '🤵', k: .9, txt: 'Feito para a noite do melhor do mundo.', fama: 2, img: 1 },
  re_lenda: { cat: 'relogio', nome: 'Relógio Eterno', ico: '⌚', k: 5, txt: 'Ouro, ônix e diamantes. Só fizeram dez no mundo.', fama: 5 },
  jo_mundo: { cat: 'joia', nome: 'Anel do Dono do Mundo', ico: '💍', k: 4.5, txt: 'Rubi do tamanho de uma uva.', fama: 4 },
  te_simulador: { cat: 'tecnologia', nome: 'Simulador de jogo', ico: '🕹️', k: 1.6, txt: 'Treina a leitura do jogo em casa. Cada treino rende mais.', xp: 6 },
  te_crio: { cat: 'tecnologia', nome: 'Câmara de gelo seco', ico: '❄️', k: 2.8, txt: 'Dois minutos a 110 graus negativos. O corpo volta novo.', cond: 2, cura: 1 },
  ga_conversivel: { cat: 'garagem', nome: 'Conversível de passeio', ico: '🏎️', k: 1.8, txt: 'Vento no rosto e foto em todo farol.', fama: 3, moral: 64 },
  ga_hiper: { cat: 'garagem', nome: 'Supercarro Cometa', ico: '🏎️', k: 7, txt: 'Fibra de carbono e motor de avião. Param o trânsito para ver.', fama: 7, moral: 70, conf: -1 },
  lx_superiate: { cat: 'luxo', nome: 'Superiate Negro', ico: '🛥️', k: 14, txt: 'Heliponto, cinema e piscina. As revistas seguem de barco.', fama: 8, moral: 75, img: -1 },
  lx_ilha: { cat: 'luxo', nome: 'Ilha particular', ico: '🏝️', k: 40, txt: 'O sonho de qualquer um. Ânimo sempre lá em cima.', fama: 10, moral: 80 }
};
if (K.LOJA) { for (const k in NOVOS) if (!K.LOJA[k]) K.LOJA[k] = NOVOS[k]; Object.assign(K.CATS_LOJA, { roupa: ['👔', 'Roupas'], relogio: ['⌚', 'Relógios'], joia: ['💍', 'Joias'], luxo: ['🛥️', 'Luxo'] }); }
const BENS = ['garagem', 'casa', 'relogio', 'joia', 'luxo', 'estilo', 'roupa', 'tecnologia']; // o que conta como patrimônio e dá para vender

/* ---------- imprensa ---------- */
const VEIC = ['Revista Bola de Ouro', 'Programa Fofoca FC', 'Portal Bastidores', 'TV Resenha', 'Coluna da Arquibancada', 'Canal Vestiário Aberto', 'Jornal da Tarde Esportiva'];
/* respostas: [rótulo, frase, efeitos]. Efeitos: conf (técnico), torcida, fama, img (imagem), moral (ânimo), forma */
const POS = {
  fora: [['Você ficou fora hoje. Está chateado com o técnico?', [['🙏 Respeitar', 'O professor sabe o que faz. Vou treinar mais.', { conf: 2, img: 1 }], ['😎 Confiante', 'Quando eu entrar, vou mostrar o meu valor.', { fama: 1, torcida: 1 }], ['🔥 Reclamar', 'Eu merecia jogar. Todo mundo viu os treinos.', { fama: 2.5, conf: -4, img: -2, torcida: 1 }], ['🤝 Apoiar o grupo', 'Dentro ou fora, eu torço pelos meus companheiros.', { conf: 1, torcida: 1.5, img: 2 }]]],
    ['Dizem que você pode sair por falta de chances. É verdade?', [['🙏 Ficar e lutar', 'Vou brigar pela minha vaga aqui.', { conf: 2, torcida: 2 }], ['🤐 Desconversar', 'Isso é com o meu empresário.', { fama: .5 }], ['🔥 Admitir', 'Jogador quer jogar. Se não for aqui, será em outro lugar.', { fama: 2, conf: -3, torcida: -3 }], ['😂 Brincar', 'Só saio daqui se for para a seleção!', { fama: 1, torcida: 1, img: 1 }]]]],
  show: [['Dois gols ou mais hoje! Dá para falar em seleção?', [['🙏 Humilde', 'O mérito é do grupo. Eu só faço a minha parte.', { conf: 1.5, torcida: .5, img: 1 }], ['😎 Confiante', 'Estou pronto. Se o técnico da seleção chamar, eu vou.', { fama: 2, torcida: 1 }], ['🔥 Provocar', 'Quem duvidou de mim que engula.', { fama: 3, conf: -2, img: -2 }], ['❤️ Dedicar', 'Esses gols são para a minha família, que me trouxe até aqui.', { torcida: 2, img: 2, moral: 4 }]]],
    ['Vai levar a bola do jogo para casa?', [['🏠 Para a mãe', 'Vai para a estante da minha mãe.', { torcida: 1.5, img: 2 }], ['🎁 Dar a um fã', 'Vou dar para o menino que estava com a minha camisa no alambrado.', { torcida: 3, img: 3, fama: 1 }], ['😎 Pedir mais', 'Quero levar muitas bolas ainda nesta temporada.', { fama: 2 }]]]],
  gol: [['Você marcou. O que passou pela cabeça na hora do gol?', [['🙏 Humilde', 'Só agradeci. O passe foi perfeito.', { conf: 1.5, img: 1 }], ['😎 Confiante', 'Eu sabia que ia sair. Treino isso todo dia.', { fama: 1, torcida: 1 }], ['🔥 Polêmico', 'Pensei nos críticos. Esse foi para eles.', { fama: 2.5, conf: -2, img: -2 }], ['❤️ Torcida', 'Pensei na torcida, que nunca deixou de me apoiar.', { torcida: 2.5, img: 1 }]]],
    ['Como foi a comemoração?', [['🕺 Divertida', 'Combinei com os meninos no vestiário. Deu certo!', { fama: 1, moral: 3 }], ['🙏 Simples', 'Só apontei para o céu. Foi para o meu avô.', { torcida: 1.5, img: 2 }], ['🤫 Silêncio', 'Pedi silêncio para quem estava vaiando.', { fama: 2.5, img: -2, torcida: 1 }]]]],
  craque: [['Grande atuação. Você é o melhor do time hoje?', [['🙏 Humilde', 'O melhor foi o grupo. Sem eles eu não faço nada.', { conf: 2, img: 1 }], ['😎 Confiante', 'Joguei bem, sim. E posso mais.', { fama: 1.5, torcida: 1 }], ['🔥 Exibido', 'Hoje ficou claro quem manda aqui.', { fama: 3, conf: -3, img: -2, moral: -1 }], ['🧢 Técnico', 'O professor pediu isso no treino e deu certo.', { conf: 3 }]]]],
  derrota: [['Derrota dura. O que faltou?', [['🙏 Assumir', 'Eu podia ter feito mais. Vamos levantar a cabeça.', { conf: 1.5, torcida: 1, img: 1 }], ['🤝 Defender o grupo', 'Não é hora de apontar dedo. Perde o time todo.', { conf: 1, torcida: .5, img: 1 }], ['🔥 Cobrar', 'Tem gente aqui que não está correndo.', { fama: 2.5, conf: -3, torcida: 2, img: -1, moral: -3 }], ['⚖️ Juiz', 'O juiz decidiu o jogo. Todo mundo viu.', { fama: 1.5, torcida: 1.5, img: -1 }]]],
    ['A torcida vaiou no fim. Como você recebe isso?', [['🙏 Entender', 'Eles têm razão de cobrar. Vamos responder em campo.', { torcida: 3, img: 1 }], ['😤 Pedir apoio', 'Na hora difícil é que a gente precisa da torcida.', { torcida: -1, fama: 1 }], ['🔥 Responder', 'Quem vaia não sabe o que a gente passa aqui dentro.', { torcida: -4, fama: 2, img: -2 }]]]],
  ruim: [['Não foi o seu melhor dia. A crítica incomoda?', [['🙏 Aceitar', 'Crítica faz parte. Vou melhorar.', { conf: 1, img: 1 }], ['😎 Mostrar força', 'Jogo ruim todo mundo tem. Semana que vem eu respondo.', { fama: 1, forma: 3 }], ['🔥 Atacar', 'Muito comentarista nunca chutou uma bola.', { fama: 2.5, img: -3, conf: -1 }], ['🤐 Pedir licença', 'Hoje prefiro não falar. Desculpa, pessoal.', { img: -1 }]]]],
  vitoria: [['Como está o clima no vestiário depois da vitória?', [['🎶 Festa', 'Tem pagode no ônibus! O grupo está muito unido.', { moral: 5, torcida: 1 }], ['🧢 Pés no chão', 'Feliz, mas já pensando no próximo jogo.', { conf: 2 }], ['😎 Sonhar alto', 'Este time pode ser campeão. Pode escrever.', { torcida: 2.5, fama: 1.5, conf: -1 }]]],
    ['Qual foi o segredo hoje?', [['🧢 O técnico', 'O plano do professor funcionou certinho.', { conf: 3 }], ['🤝 União', 'Um correu pelo outro do começo ao fim.', { moral: 3, torcida: 1, img: 1 }], ['❤️ A torcida', 'A torcida empurrou a gente. É o nosso décimo segundo jogador.', { torcida: 3 }]]]],
  empate: [['Ponto ganho ou dois perdidos?', [['🙂 Ponto ganho', 'Em jogo difícil, somar também conta.', { conf: 1 }], ['😤 Dois perdidos', 'Tínhamos que ter vencido. Faltou capricho.', { torcida: 2, fama: .5 }], ['🤝 Elogiar a luta', 'Ninguém pode reclamar da entrega deste grupo.', { moral: 3, img: 1 }]]]],
  selecao: [['Como é vestir a camisa do seu país?', [['❤️ Emoção', 'É o sonho de criança. Chorei no hino.', { torcida: 2, img: 2, fama: 1 }], ['😎 Merecido', 'Trabalhei muito por isso e quero ficar.', { fama: 2 }], ['🙏 Agradecer o clube', 'Só estou aqui pelo que o meu clube me deu.', { conf: 3, torcida: 2 }]]]]
};
/* coletiva antes do jogo */
const COL = {
  normal: ['O que esperar do jogo contra o {r}?', [['🙏 Respeitar', 'Time difícil. Vamos com respeito e muita entrega.', { conf: 1, img: 1 }], ['⚽ Prometer gol', 'Pode escrever: amanhã tem gol meu.', { fama: 1.5, torcida: 2, forma: 2, promessa: 1 }], ['🔥 Provocar', 'Eles é que precisam se preocupar com a gente.', { fama: 2.5, img: -2, torcida: 2, conf: -1 }], ['🤝 Falar do grupo', 'O foco é o grupo. O resto é conversa.', { conf: 1.5, moral: 2 }]]],
  classico: ['É clássico contra o {r}. Recado para a torcida?', [['⚽ Prometer vitória', 'Pode vir para o estádio: vamos ganhar e eu vou marcar.', { torcida: 4, fama: 2, promessa: 1, forma: 2 }], ['🙏 Respeito', 'Clássico se ganha com respeito e trabalho.', { conf: 2, img: 2 }], ['🔥 Provocar o rival', 'Do lado de lá eu não vejo ninguém que me assuste.', { fama: 3.5, torcida: 3, img: -3, conf: -1 }], ['❤️ Pedir apoio', 'Precisamos da torcida cantando os 90 minutos.', { torcida: 3, moral: 2 }]]],
  decisao: ['É jogo de mata-mata contra o {r}. Está nervoso?', [['😎 Nada de nervoso', 'Nasci para esse tipo de jogo.', { fama: 1.5, forma: 3 }], ['🙏 Sincero', 'Um friozinho na barriga sempre tem. É bom.', { img: 2, torcida: 1 }], ['⚽ Prometer gol', 'Vou fazer o gol da classificação.', { fama: 2, torcida: 3, promessa: 1 }], ['🧢 Confiar no técnico', 'O professor preparou a gente muito bem.', { conf: 3 }]]],
  banco: ['Você deve começar no banco contra o {r}. Aceita bem?', [['🙏 Aceitar', 'Decisão do técnico. Quando entrar, vou dar o meu melhor.', { conf: 3, img: 1 }], ['😎 Mostrar confiança', 'Entro e resolvo. Podem esperar.', { fama: 1.5, forma: 2 }], ['🔥 Reclamar', 'Não entendo por que estou no banco.', { fama: 2, conf: -5, img: -2 }], ['🤝 Apoiar quem joga', 'Quem entrar vai jogar por todos nós.', { conf: 1.5, moral: 2, img: 2 }]]],
  selecao: ['Jogo pela seleção contra o {r}. Como você está?', [['❤️ Orgulho', 'Vestir esta camisa é o que eu sonhei a vida toda.', { torcida: 2, img: 2 }], ['⚽ Prometer gol', 'Quero marcar e deixar o meu nome na história.', { fama: 3, promessa: 1 }], ['🙏 Humilde', 'Estou aqui para ajudar. Titular ou não.', { conf: 2, img: 1 }]]]
};
/* programas de TV: chegam como convite */
const TV = {
  domingo: { ico: '📺', nome: 'Domingo da Bola', txt: 'O programa de esportes mais visto do domingo quer você no estúdio.', p: 'Ao vivo: quem é o melhor jogador do país hoje?', ops: [['🙏 Elogiar um rival', 'Tem muita gente boa. Eu admiro o camisa 10 do maior rival.', { img: 3, fama: 2, torcida: -1 }], ['😎 Eu mesmo', 'Com todo respeito: sou eu. E vou provar.', { fama: 4, img: -2 }], ['🤝 Um companheiro', 'O meu companheiro de time merece mais destaque.', { conf: 2, moral: 3, img: 2, fama: 1 }], ['🙅 Recusar o convite', '', { cond: 3 }]] },
  auditorio: { ico: '🎤', nome: 'Show de Sábado', txt: 'Um programa de auditório quer você no palco, com plateia e dança.', p: 'O apresentador pede: “Dança com a gente?”', ops: [['🕺 Dançar no palco', 'Arrasou na dança. O vídeo viralizou.', { fama: 4, img: 1, cond: -3 }], ['🎶 Cantar o hino do clube', 'Cantou o hino com a plateia.', { torcida: 5, fama: 2 }], ['👋 Só acenar', 'Foi simpático e discreto.', { fama: 1, img: 1 }], ['🙅 Recusar o convite', '', { conf: 1 }]] },
  mesa: { ico: '🎙️', nome: 'Mesa Redonda', txt: 'Comentaristas querem você na mesa para falar do campeonato.', p: 'Um comentarista diz que o seu time não tem chance de título. E agora?', ops: [['😎 Rebater com calma', 'Vamos ver no fim. Futebol se decide em campo.', { fama: 2, torcida: 2, img: 1 }], ['🔥 Bater boca', 'Você nunca jogou futebol, então não fala do que não sabe.', { fama: 4, img: -4, torcida: 2 }], ['🙏 Concordar em parte', 'Temos muito a melhorar. Mas o grupo acredita.', { conf: 2, img: 1 }], ['🙅 Recusar o convite', '', {}]] },
  podcast: { ico: '🎧', nome: 'Podcast Resenha', txt: 'Um podcast famoso quer contar a sua história desde a várzea.', p: 'Qual foi o momento mais difícil da sua vida?', ops: [['❤️ Falar da infância', 'Contou da infância difícil e emocionou o país.', { img: 4, fama: 3, torcida: 2 }], ['😂 Contar histórias engraçadas', 'Rendeu risada e muitos cortes nas redes.', { fama: 3, img: 1 }], ['🔥 Falar mal de um ex-técnico', 'Rendeu manchete, mas pegou mal.', { fama: 4, img: -3, conf: -2 }], ['🙅 Recusar o convite', '', {}]] },
  culinaria: { ico: '🍳', nome: 'Cozinha dos Craques', txt: 'Um programa de culinária quer você cozinhando com a sua mãe.', p: 'Qual prato vocês vão fazer?', ops: [['🍲 Receita da família', 'A receita da sua mãe virou moda no país.', { img: 3, fama: 2, moral: 4 }], ['🍔 Lanche de atleta', 'Mostrou a dieta de jogador.', { fama: 1.5, conf: 1 }], ['🔥 Pedir delivery ao vivo', 'Todo mundo riu, mas tem gente que achou feio.', { fama: 3, img: -1 }], ['🙅 Recusar o convite', '', {}]] },
  documentario: { ico: '🎬', nome: 'Série documentário', txt: 'Uma plataforma de vídeo quer gravar um documentário sobre a sua carreira.', p: 'Vão poder filmar o vestiário?', ops: [['🎬 Liberar tudo', 'O documentário estourou, mas o técnico não gostou das câmeras.', { fama: 6, conf: -3, img: 1 }], ['🏠 Só a sua casa', 'Mostrou a família e a rotina. Ficou lindo.', { fama: 4, img: 3 }], ['🙅 Recusar o convite', '', { conf: 1 }]] }
};
/* polêmicas: a fofoca pede uma reação */
const POLEM = {
  foto: { ico: '📸', tit: 'Foto vazou', txt: 'Uma foto sua em uma festa de madrugada vazou nas redes.', ops: [['Pedir desculpas em público', 'O pedido de desculpas foi bem recebido.', { img: 2, torcida: 1, conf: 1 }], ['Dizer que é vida pessoal', 'Dividiu opiniões.', { fama: 1, img: -1 }], ['Processar o site', 'O site tirou a foto do ar. Teve custo, mas ganhou respeito.', { din: -.03, img: 1, fama: 1 }]] },
  saida: { ico: '✈️', tit: 'Boato de saída', txt: 'Um programa de TV afirma que você quer deixar o clube.', ops: [['Desmentir: “Sou feliz aqui”', 'A torcida cantou o seu nome no treino.', { torcida: 4, img: 1, conf: 1 }], ['Não comentar', 'O silêncio alimentou o boato.', { fama: 1, torcida: -3 }], ['Dizer que ouve propostas', 'Os clubes ouviram. A torcida, também.', { fama: 3, torcida: -6, conf: -3 }]] },
  tecnico: { ico: '🧢', tit: 'Briga inventada', txt: 'Um site inventou que você brigou com o técnico.', ops: [['Gravar um vídeo com o técnico', 'Os dois riram da mentira. Ficou bonito.', { conf: 3, img: 2 }], ['Ignorar', 'O assunto morreu sozinho.', { img: -.5 }], ['Responder com raiva', 'Virou briga com o site.', { fama: 2, img: -3 }]] },
  apelido: { ico: '😂', tit: 'Apelido engraçado', txt: 'Os comentaristas te deram um apelido engraçado e ele pegou.', ops: [['Entrar na brincadeira', 'O apelido virou música da torcida.', { fama: 3, img: 2, torcida: 2 }], ['Pedir respeito', 'Pararam de usar. Ficou sério demais.', { conf: 1 }]] },
  transito: { ico: '🚓', tit: 'Multa no trânsito', txt: 'Você foi multado por excesso de velocidade e virou notícia.', ops: [['Pagar e pedir desculpas', 'Reconheceu o erro. Pegou bem.', { din: -.01, img: 1 }], ['Culpar o motorista', 'Ninguém acreditou.', { img: -3 }]] },
  dancinha: { ico: '📱', tit: 'Dancinha viral', txt: 'Um vídeo seu dançando no vestiário viralizou.', ops: [['Gravar mais vídeos', 'Mais seguidores. O técnico pediu foco.', { fama: 3, conf: -2 }], ['Agradecer e parar', 'Ficou só a lembrança boa.', { fama: 1, img: 1 }]] },
  comparacao: { ico: '⚖️', tit: 'Comparação com ídolo', txt: 'Um jornal comparou você a um grande ídolo do passado.', ops: [['“Ainda falta muito”', 'Humildade elogiada por todos.', { img: 3, conf: 1 }], ['“Vou ser maior”', 'Rendeu manchetes no mundo todo.', { fama: 4, img: -2 }]] }
};
/* manchetes sem escolha: [ícone, título, texto, imagem, outros efeitos, condição] */
const MANCH = [
  ['🍾', 'Flagra na balada', n => `${n} foi visto em uma festa até de madrugada.`, -3, { conf: -1 }, e => e.vida.img < 60],
  ['💘', 'Novo amor?', n => `${n} foi fotografado jantando com uma pessoa misteriosa. Os fãs estão curiosos.`, 0, { fama: 1 }],
  ['🌙', 'Último a sair do CT', n => `Funcionários contam que ${n} fica treinando sozinho depois que todos vão embora.`, 3, { conf: 1 }],
  ['🤳', 'Gesto bonito', n => `${n} parou o carro para tirar foto com um fã que chorava na porta do CT.`, 3, { torcida: 2 }],
  ['📱', 'Post polêmico', n => `Um post de ${n} nas redes foi apagado depois de muitas críticas.`, -3, { fama: 1 }, e => e.vida.img < 55],
  ['🧥', 'Look do dia', n => `O estilo de ${n} na chegada ao estádio virou assunto.`, 0, { fama: 1 }],
  ['🎂', 'Festa de aniversário', n => `${n} fez festa para a família e chamou os companheiros. Clima ótimo.`, 1, { moral: 3 }],
  ['🏎️', 'Acelerou demais', n => `${n} foi visto em alta velocidade com o carro esportivo.`, -3, {}, e => e.loja && e.loja.ga_esportivo],
  ['🏝️', 'Festão na mansão', n => `Vizinhos de ${n} reclamaram do som alto na mansão.`, -2, { fama: 1 }, e => e.loja && e.loja.ca_mansao],
  ['🏥', 'Visita surpresa', n => `${n} visitou crianças em um hospital, sem avisar a imprensa.`, 4, { torcida: 2 }, e => e.vida.doado > 0 || e.vida.ong],
  ['🍔', 'Dieta furada', n => `${n} foi flagrado comendo três hambúrgueres na véspera do treino.`, -1, { fama: .5 }],
  ['📚', 'De volta aos estudos', n => `${n} voltou a estudar à noite. Exemplo para os mais novos.`, 3, {}],
  ['🐶', 'Novo amigo', n => `${n} adotou um cachorro de abrigo e o vídeo emocionou as redes.`, 3, { fama: 1 }]
];
/* pedidos de ajuda: [texto, custo (x base), efeitos de ajudar, chance de ser golpe] */
const PEDIDOS = {
  cirurgia: { ico: '🏥', txt: 'A mãe de um torcedor precisa de uma cirurgia, e a família pede ajuda.', k: .1, ef: { img: 4, torcida: 3 } },
  enchente: { ico: '🌧️', txt: 'Uma enchente deixou famílias do seu bairro de infância sem casa.', k: .3, ef: { img: 5, torcida: 4, fama: 1 } },
  amigo: { ico: '🧑‍🔧', txt: 'Um amigo dos tempos da várzea perdeu o emprego e pede uma força.', k: .05, ef: { moral: 6, img: 1 } },
  descalco: { ico: '👣', txt: 'Um garoto escreveu dizendo que joga bola descalço. Ele sonha com uma chuteira.', k: .02, ef: { img: 3, torcida: 2, fama: 1 } },
  escola: { ico: '🏫', txt: 'A escola onde você estudou está com o telhado caindo.', k: .2, ef: { img: 4, torcida: 2, fama: 1 } },
  golpe: { ico: '📞', txt: 'Um “empresário” pede dinheiro para um projeto social que ninguém conhece.', k: .15, ef: { img: 2 }, golpe: .6 },
  rifa: { ico: '🎟️', txt: 'Um asilo faz uma rifa e pede uma camisa autografada e uma doação.', k: .03, ef: { img: 2, torcida: 1 } }
};
const CAUSAS = { hospital: ['🏥', 'Hospital infantil', 'Remédios e brinquedos para as crianças internadas.'], animais: ['🐾', 'Abrigo de animais', 'Ração, vacinas e castração.'], fome: ['🍲', 'Combate à fome', 'Cestas básicas para famílias do bairro.'], escola: ['📚', 'Escola pública', 'Material escolar e reforma das salas.'], clima: ['🌳', 'Meio ambiente', 'Plantio de árvores e limpeza de rios.'] };
const DOACAO = [['Pequena', .04, 1, .5, 0], ['Média', .15, 3, 1.5, .5], ['Grande', .5, 6, 3, 1.5]]; // [nome, x base, imagem, torcida, fama]
const FOCO_ONG = { escolinha: ['⚽', 'Escolinha de futebol', 'Tira as crianças da rua com esporte.'], estudo: ['📚', 'Reforço escolar', 'Aulas e livros para quem precisa.'], comida: ['🍲', 'Cozinha comunitária', 'Comida todo dia para quem tem fome.'], saude: ['🩺', 'Saúde no bairro', 'Consultas e remédios de graça.'] };
/* investimentos: ano = quanto rende por temporada em média; vol = quanto balança; renda = quanto paga em dinheiro por temporada; quebra = chance por data de dar errado */
const INV = {
  poupanca: { nome: 'Poupança', ico: '🏦', txt: 'Rende pouco, mas nunca perde.', ano: .06, vol: 0, min: .02, risco: 0 },
  imovel: { nome: 'Apartamento para alugar', ico: '🏢', txt: 'Paga aluguel e o imóvel valoriza devagar.', ano: .03, vol: .06, renda: .07, min: .5, risco: 1 },
  acoes: { nome: 'Ações de grandes empresas', ico: '📈', txt: 'Sobe e desce, mas costuma subir com o tempo.', ano: .12, vol: .25, min: .05, risco: 2 },
  franquia: { nome: 'Franquia de hamburgueria', ico: '🍔', txt: 'Lucro todo mês se o negócio der certo. Pode fechar.', ano: 0, vol: .12, renda: .17, quebra: .003, min: .4, risco: 2 },
  marca: { nome: 'Sua marca de roupas', ico: '👕', txt: 'Quanto maior a sua fama, mais vende.', ano: 0, vol: .15, renda: 'fama', min: .6, risco: 2, fama0: 30 },
  startup: { nome: 'Startup de tecnologia', ico: '🚀', txt: 'Pode multiplicar o dinheiro ou virar pó.', ano: .15, vol: .7, quebra: .006, estoura: .004, min: .1, risco: 3 },
  cripto: { nome: 'Moeda digital', ico: '🪙', txt: 'Montanha-russa. Só coloque o que pode perder.', ano: .05, vol: 1.1, min: .02, risco: 3 }
};
/* brigas e convites no vestiário */
const VEST = {
  treino: { ico: '🥊', txt: (a, b) => `${a} e ${b} se estranharam no treino. Empurrão, xingamento e todo mundo olhando para você.`, ops: ['Separar e acalmar os dois', 'Ficar do lado de {a}', 'Ficar do lado de {b}', 'Chamar o técnico', 'Não se meter'] },
  musica: { ico: '🎶', txt: (a, b) => `${a} e ${b} discutem feio por causa da música do vestiário. Ninguém se entende.`, ops: ['Separar e acalmar os dois', 'Ficar do lado de {a}', 'Ficar do lado de {b}', 'Chamar o técnico', 'Não se meter'] },
  provoca: { ico: '😤', txt: a => `${a} provocou você no treino: “Você só joga porque é queridinho da imprensa.”`, ops: ['Revidar na hora', 'Chamar para conversar depois', 'Reclamar com o técnico', 'Responder com bola no pé'] },
  vaga: { ico: '🪑', txt: a => `${a}, que joga na sua posição, reclama para o grupo que você tomou a vaga dele.`, ops: ['Dizer que a vaga é de quem treina mais', 'Oferecer ajuda a ele no treino', 'Ignorar'] },
  churrasco: { ico: '🍖', txt: a => `${a} chamou você para um churrasco na casa dele, com metade do elenco.`, ops: ['Ir e levar a família', 'Passar rapidinho', 'Recusar'] },
  conselho: { ico: '🧓', txt: a => `${a}, o mais experiente do elenco, quer te dar uns conselhos sobre a carreira.`, ops: ['Ouvir com atenção', 'Agradecer e seguir o seu jeito'] }
};

function prep(e) { if (!e) return null; const v = e.vida = e.vida || {}; if (v.img === undefined) v.img = 50; v.rel = v.rel || {}; v.fof = v.fof || []; v.inv = v.inv || []; v.hist = v.hist || []; if (!v.doado) v.doado = 0; if (!v.ajudou) v.ajudou = 0; if (!v.ganhoInv) v.ganhoInv = 0; return v; }
function aplicar(C, x) { // mexe nos números do atleta; devolve o que mudou de verdade
  const e = C.eu, v = prep(e), j = K.eu(C); if (!x || !j) return; const s = (o, k, d, a, b) => { o[k] = r1(lim((+o[k] || 0) + d, a === undefined ? 0 : a, b === undefined ? 100 : b)); };
  if (x.conf) s(e, 'conf', x.conf); if (x.torcida) s(e, 'torcida', x.torcida); if (x.fama) s(e, 'fama', x.fama > 0 ? x.fama * Math.max(.15, 1 - e.fama / 120) : x.fama); if (x.img) s(v, 'img', x.img);
  if (x.moral) s(j, 'moral', x.moral, 20); if (x.cond) s(j, 'cond', x.cond, 30); if (x.forma) s(j, 'forma', x.forma); if (x.din) e.din = Math.round(e.din + (Math.abs(x.din) < 1 ? x.din * base() : x.din)); if (x.rep && K.mudaMoralEu) K.mudaMoralEu(C, x.rep);
}
const ROT = { conf: 'Técnico', torcida: 'Torcida', fama: 'Fama', img: 'Imagem', moral: 'Ânimo', cond: 'Fôlego', forma: 'Forma', din: 'Dinheiro', rel: 'Amizade' };
const relDe = (v, id) => +(v.rel[id] || 0);
const mexeRel = (v, id, d) => { v.rel[id] = Math.round(lim(relDe(v, id) + d, -100, 100)); };
const mexeMoral = (j, d) => { if (j) j.moral = lim(Math.round(j.moral + d), 20, 100); };
function normal(r) { const a = r.entre(1e-9, 1), b = r.entre(0, 1); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); }

Object.assign(K, {
  LOJA_NOVOS: NOVOS, BENS_CAT: BENS, TV_PROG: TV, POLEM_EU: POLEM, PEDIDOS_EU: PEDIDOS, CAUSAS_EU: CAUSAS, DOACAO_EU: DOACAO, FOCO_ONG: FOCO_ONG, INVEST_EU: INV, VEST_EU: VEST,
  vidaEu(C) { return prep(C.eu); },
  efeitosVida(x) { return Object.entries(x || {}).filter(([k, d]) => ROT[k] && d).map(([k, d]) => ({ k, nome: ROT[k], d, txt:`${ROT[k]} ${d > 0 ? '▲' : '▼'}${Math.abs(d) >= 3 && k !== 'din' ? (d > 0 ? '▲' : '▼') : ''}` })); },
  imagemTxt(v) { return v >= 80 ? 'Exemplo para todos' : v >= 62 ? 'Querido pelo público' : v >= 42 ? 'Imagem normal' : v >= 25 ? 'Polêmico' : 'Encrenqueiro'; },
  fofoca(C, ico, tit, txt, img, tv) { // guarda a manchete e mexe na imagem
    const e = C.eu, v = prep(e), r = this.rng(C, 'fofV', C.data, v.fof.length, tit, ...ex(C)); v.fof.unshift({ ico, tit, txt, img: img || 0, veic: tv ? 'TV Resenha · ao vivo' : r.item(VEIC), tv: tv ? 1 : 0, q: this.nomeData(C), a: this.ano(C), nova: 1 }); v.fof.length = Math.min(v.fof.length, 30);
    if (img) aplicar(C, { img }); if (tv && Math.abs(img || 0) >= 3 && !e.marco) e.marco = { ico: '📺', tit: img > 0 ? 'Você é notícia na TV' : 'Polêmica na TV', txt: `${tit}: ${txt}` };
  },
  // ---------- elenco e vestiário ----------
  elencoEu(C) { // o meu clube: quem é titular, quem é reserva e como está a amizade comigo
    const t = this.meuClube(C), me = this.eu(C), v = prep(C.eu); if (!t || !me) return []; let tit = new Set(); try { tit = new Set(this.titularesDe ? this.titularesDe(C, t) : M.escalar(t, C.taticas[t.id].formacao)); } catch (x) { /* sem escalação */ }
    const jg = this.jogosDaData(C).find(x => !x.res && this.euNoJogo(C, x)), s = jg && this.statusEu(C, jg); if (s && !s.sel) { if (s.s === 'titular' && !tit.has(me.id)) { const p = t.jogadores.filter(x => tit.has(x.id) && x.pos === me.pos).sort((a, b) => M.geral(a) - M.geral(b))[0]; if (p) tit.delete(p.id); tit.add(me.id); } else if (s.s !== 'titular') tit.delete(me.id); }
    return t.jogadores.map(j => ({ j, tit: tit.has(j.id), eu: !!j.eu && j.id === me.id, rel: j.id === me.id ? null : relDe(v, j.id) }));
  },
  amizadeTxt: r => r >= 60 ? ['🤝', 'Melhor amigo'] : r >= 25 ? ['😀', 'Amigo'] : r > -25 ? ['😐', 'Colega'] : r > -60 ? ['😒', 'Não vai com a sua cara'] : ['😠', 'Desafeto'],
  climaVestiario(C) { const t = this.meuClube(C); if (!t) return 50; return Math.round(t.jogadores.reduce((s, j) => s + j.moral, 0) / t.jogadores.length); },
  brigaEu(C) { // a confusão que está esperando uma decisão, com os nomes de quem está nela
    const v = prep(C.eu), b = v.briga, t = this.meuClube(C); if (!b || !t || !VEST[b.k]) return null; const A = t.jogadores.find(x => x.id === b.a), B = b.b ? t.jogadores.find(x => x.id === b.b) : null; if (!A || b.b && !B) { v.briga = null; return null; }
    const x = VEST[b.k]; return { ...b, A, B, ico: x.ico, txt: x.txt(A.nome, B && B.nome), ops: x.ops.map(o => o.replace('{a}', A.nome.split(' ').pop()).replace('{b}', B ? B.nome.split(' ').pop() : '')) };
  },
  novaBriga(C, r) {
    const v = prep(C.eu), t = this.meuClube(C), me = this.eu(C); if (!t || !me) return; const os = t.jogadores.filter(x => !x.eu && !x.lesao); if (os.length < 3) return;
    const k = r.peso(Object.keys(VEST), x => ({ treino: 3, musica: 1.5, provoca: 2, vaga: 1.5, churrasco: 2.5, conselho: 1.2 })[x]), mesma = os.filter(x => x.pos === me.pos), velho = os.slice().sort((a, b) => b.idade - a.idade)[0];
    const a = k === 'vaga' ? (mesma.length ? r.item(mesma) : null) : k === 'conselho' ? (velho && velho.idade >= 29 ? velho : null) : r.item(os); if (!a) return; const b = ['treino', 'musica'].includes(k) ? r.item(os.filter(x => x !== a)) : null;
    v.briga = { k, a: a.id, b: b ? b.id : null, d: C.data, vence: C.data + 4 };
  },
  responderBriga(C, i) { // devolve a frase do que aconteceu
    const v = prep(C.eu), x = this.brigaEu(C); if (!x || !x.ops[i]) return null; v.briga = null; const r = this.rng(C, 'briga', x.a, C.data, i, ...ex(C)), A = x.A, B = x.B, a = A.nome.split(' ').pop(), b = B ? B.nome.split(' ').pop() : '', t = this.meuClube(C); let f = '', ef = {};
    if (x.k === 'treino' || x.k === 'musica') {
      if (i === 0) { if (r.chance(.7)) { mexeRel(v, A.id, 8); mexeRel(v, B.id, 8); mexeMoral(A, 3); mexeMoral(B, 3); ef = { conf: 2, img: 1 }; f = `Você acalmou os dois. ${a} e ${b} apertaram as mãos, e o técnico gostou da sua liderança.`; } else { mexeRel(v, A.id, 3); mexeRel(v, B.id, 3); ef = { cond: -4, moral: -2 }; f = 'Sobrou um empurrão para você, mas a briga acabou.'; } }
      else if (i === 1 || i === 2) { const [P, Q, p, q] = i === 1 ? [A, B, a, b] : [B, A, b, a]; mexeRel(v, P.id, 15); mexeRel(v, Q.id, -22); mexeMoral(P, 5); mexeMoral(Q, -7); ef = { moral: 1 }; f = `${p} agradeceu o apoio. ${q} ficou de cara fechada com você.`; }
      else if (i === 3) { mexeRel(v, A.id, -6); mexeRel(v, B.id, -6); mexeMoral(A, -4); mexeMoral(B, -4); ef = { conf: 3 }; f = `O técnico multou os dois. Ele gostou de ser avisado, mas ${a} e ${b} acharam que você dedurou.`; }
      else { if (r.chance(.4)) { this.fofoca(C, '🥊', `Briga no CT do ${t.nome}`, `${A.nome} e ${B.nome} brigaram no treino. Dizem que ninguém separou.`, -1); f = 'Ninguém separou, e a briga vazou para a imprensa.'; } else f = 'A briga acabou sozinha. Ninguém comentou mais.'; }
    } else if (x.k === 'provoca') {
      if (i === 0) { mexeRel(v, A.id, -30); mexeMoral(A, -5); ef = { conf: -6, img: -4, fama: 1 }; this.fofoca(C, '🥊', 'Confusão no treino', `${this.eu(C).nome} e ${A.nome} trocaram empurrões no treino do ${t.nome}.`, 0); f = `Vocês trocaram empurrões. O técnico ficou furioso, e a briga saiu no jornal.`; }
      else if (i === 1) { mexeRel(v, A.id, 12); ef = { conf: 2, img: 1 }; f = `A conversa foi boa. ${a} pediu desculpas.`; }
      else if (i === 2) { mexeRel(v, A.id, -12); mexeMoral(A, -3); ef = { conf: 1, moral: -2 }; f = `O técnico deu uma bronca em ${a}. Alguns do elenco acharam que você foi dedo-duro.`; }
      else { mexeRel(v, A.id, -4); ef = { forma: 4 }; f = 'Você guardou para o próximo jogo. A resposta vai ser em campo.'; }
    } else if (x.k === 'vaga') {
      if (i === 0) { mexeRel(v, A.id, -12); ef = { conf: 2 }; f = `${a} não gostou, mas o técnico concordou com você.`; } else if (i === 1) { mexeRel(v, A.id, 18); mexeMoral(A, 6); ef = { img: 2, conf: 1, moral: 2 }; f = `${a} se surpreendeu com o gesto. Vocês viraram parceiros de treino.`; } else { mexeRel(v, A.id, -3); f = 'O assunto esfriou.'; }
    } else if (x.k === 'churrasco') {
      if (i === 0) { mexeRel(v, A.id, 14); t.jogadores.filter(y => !y.eu && y !== A && r.chance(.35)).forEach(y => mexeRel(v, y.id, 5)); ef = { moral: 7, cond: -2 }; f = 'Churrasco ótimo. Você ficou mais próximo de muita gente do elenco.'; }
      else if (i === 1) { mexeRel(v, A.id, 7); ef = { moral: 3 }; f = `${a} gostou de ver você lá.`; } else { mexeRel(v, A.id, -5); f = `${a} entendeu, mas ficou um pouco chateado.`; }
    } else if (x.k === 'conselho') {
      if (i === 0) { mexeRel(v, A.id, 15); ef = { conf: 2, forma: 3, img: 1 }; this.xpEu(C, 20); f = `${a} contou tudo o que aprendeu. Você saiu mais maduro.`; } else { mexeRel(v, A.id, -4); f = 'Você agradeceu e seguiu o seu caminho.'; }
    }
    aplicar(C, ef); v.hist.unshift({ ico: x.ico, txt: f, q: this.nomeData(C) }); v.hist.length = Math.min(v.hist.length, 12); return { f, ef };
  },
  churrascoEu(C) { // você convida o elenco: uma vez a cada 6 datas
    const v = prep(C.eu), t = this.meuClube(C), c = Math.max(3, Math.round(base() * .03)); if (v.churras !== undefined && v.churrasT === C.temporada && C.data - v.churras < 6) return { ok: false, msg: `Você fez churrasco há pouco. Espere ${6 - (C.data - v.churras)} datas.` }; if (C.eu.din < c) return { ok: false, msg: `Faltam ${this.dinheiro(c - C.eu.din)}.` };
    v.churras = C.data; v.churrasT = C.temporada; C.eu.din -= c; t.jogadores.forEach(j => { if (!j.eu) { mexeRel(v, j.id, 6); mexeMoral(j, 2); } }); aplicar(C, { moral: 5, conf: 1 }); return { ok: true, msg: `🍖 Churrasco para o elenco (${this.dinheiro(c)}). Todo mundo ficou mais próximo de você.` };
  },
  // ---------- seleção ----------
  chanceSelecaoEu(C) { // a % de ir para a próxima lista e o que falta, com a mesma conta da convocação (convocarEu)
    const e = C.eu, j = this.eu(C), S = e && e.sel, t = S && S.id && C.selecoes && C.selecoes.find(x => x.id === S.id); if (!j) return null; const n = this.numeros(j), media = j.notas && j.notas.length ? j.notas.reduce((a, b) => a + b, 0) / j.notas.length : 0;
    if (!t) return { sem: true, pais: S && S.id ? (D.SELECOES || []).find(x => x.id === S.id) : null, jogos: n.jogos, media };
    const ja = !!(S.j && t.jogadores.some(x => x.id === S.j && x.eu)), riv = t.jogadores.filter(x => x.pos === j.pos && !x.eu).sort((a, b) => M.geral(b) - M.geral(a)), pior = riv[riv.length - 1], corte = Math.max(pior ? M.geral(pior) : 0, t.forca - 9);
    const g = M.geral(j), bForma = (j.forma - 50) * .05, bFama = Math.min(2, e.fama / 30), meu = g + bForma + bFama, dif = meu - corte, machucado = j.lesao > 1;
    const pct = ja ? 100 : machucado ? 0 : Math.round(lim(100 / (1 + Math.exp(-(dif + .4) * 1.1)), 1, 99));
    const falta = []; if (!ja) { if (dif < 0) falta.push(`Subir o geral: faltam uns ${Math.ceil(-dif)} ponto${Math.ceil(-dif) > 1 ? 's' : ''} para passar o último da lista (geral ${corte}).`); if (j.forma < 60) falta.push('Notas mais altas nos jogos: a forma sobe e conta pontos.'); if (bFama < 2) falta.push(`Mais fama: ela vale até +2 (hoje vale +${String(r1(bFama)).replace('.', ',')}).`); if (n.jogos < 5) falta.push('Jogar mais: quem não entra em campo perde forma.'); if (machucado) falta.push('Se recuperar da lesão.'); }
    return { sel: t, ja, pct, g, corte, meu: r1(meu), bForma: r1(bForma), bFama: r1(bFama), forma: j.forma, fama: e.fama, media: r1(media), jogos: n.jogos, machucado, riv, pior, falta, jogosSel: S.jogos, golsSel: S.gols };
  },
  // ---------- imprensa ----------
  entrevistaEu(C) { // a mesma entrevista de depois do jogo, com mais perguntas e quatro respostas
    const q0 = antes.entrevistaEu ? antes.entrevistaEu.call(this, C) : null; if (!q0) return q0; const e = C.eu, u = e.ult, r = this.rng(C, 'entrevista2', u.jogo), ganhou = u.casa === e.clube ? u.pl[0] - u.pl[1] : u.pl[1] - u.pl[0];
    const k = !u.jogou ? 'fora' : u.sel && r.chance(.6) ? 'selecao' : u.gols >= 2 ? 'show' : u.gols ? 'gol' : u.nota >= 7.5 ? 'craque' : ganhou < 0 ? 'derrota' : u.nota < 6 ? 'ruim' : ganhou > 0 ? 'vitoria' : 'empate', [p, ops] = r.item(POS[k]);
    return { p: BT.um(C, `entrevista.jogador.${k}.${POS[k].findIndex(x => x[0] === p)}`, p, null, BT.hash(String(u.jogo)) % 9973), ops, tema: k }; // a pergunta não muda enquanto a entrevista é a mesma
  },
  responderEntrevistaEu(C, i) {
    const q = this.entrevistaEu(C), o = q && q.ops[i], x = o ? o[2] : null; const h = antes.responderEntrevistaEu.call(this, C, i); if (!h || !x) return h; aplicar(C, { img: x.img, moral: x.moral, forma: x.forma });
    const v = prep(C.eu); v.hist.unshift({ ico: '🎙️', txt: `“${o[1]}”`, q: this.nomeData(C) }); v.hist.length = Math.min(v.hist.length, 12); if ((x.img || 0) <= -2) this.fofoca(C, '🎙️', 'Declaração polêmica', `${this.eu(C).nome}: “${o[1]}”`, 0); return h;
  },
  coletivaEu(C) { // perguntas antes do próximo jogo
    const e = C.eu, v = prep(e); if (!e || C.fim) return null; const jg = this.jogosDaData(C).find(x => !x.res && this.euNoJogo(C, x)); if (!jg || v.colJ === jg.id) return null; const s = this.statusEu(C, jg); if (!s || s.s === 'fora') return null;
    const meu = s.t, r = this.time(C, jg.casa === meu.id ? jg.fora : jg.casa), k = s.sel ? 'selecao' : s.s === 'banco' ? 'banco' : (this.ehClassico ? this.ehClassico(C, meu, r) : meu.rival === r.id) ? 'classico' : jg.comp !== 'liga' && !jg.rodada ? 'decisao' : 'normal', [p, ops] = COL[k];
    return { jogo: jg.id, rival: r, tema: k, p: BT.um(C, 'coletiva.' + k, p.replace('{r}', r.nome), { r: r.nome }, BT.hash(String(jg.id)) % 9973), ops };
  },
  responderColetiva(C, i) {
    const q = this.coletivaEu(C), o = q && q.ops[i]; if (!o) return null; const v = prep(C.eu); v.colJ = q.jogo; const x = o[2]; aplicar(C, x); if (x.promessa) v.promessa = q.jogo;
    const j = this.eu(C); this.noticia(C, '🎙️', `${j.nome} na coletiva: “${o[1]}”`, 'clube', 'Coletiva'); v.hist.unshift({ ico: '🎤', txt: `“${o[1]}”`, q: this.nomeData(C) }); v.hist.length = Math.min(v.hist.length, 12);
    if ((x.img || 0) <= -2) this.fofoca(C, '🔥', 'Provocação na coletiva', `${j.nome} provocou o ${q.rival.nome}: “${o[1]}”`, 0, 1); return o[1];
  },
  tvEu(C) { const v = prep(C.eu), x = v.tv && TV[v.tv.k]; return x ? { k: v.tv.k, ...x } : null; },
  responderTv(C, i) {
    const v = prep(C.eu), x = this.tvEu(C), o = x && x.ops[i]; if (!o) return null; v.tv = null; const j = this.eu(C); if (!o[1]) { aplicar(C, o[2]); return 'Você agradeceu o convite e ficou em casa.'; }
    aplicar(C, { ...o[2], cond: (o[2].cond || 0) - 2 }); v.tvs = (v.tvs || 0) + 1; this.fofoca(C, x.ico, `${j.nome} no ${x.nome}`, o[1], 0, 1); C.eu.seg = Math.round((C.eu.seg || 0) + 600 * (1 + C.eu.fama / 20)); return `${x.ico} ${o[1]}`;
  },
  polemicaEu(C) { const v = prep(C.eu), x = v.polem && POLEM[v.polem.k]; return x ? { k: v.polem.k, ...x } : null; },
  responderPolemica(C, i) { const v = prep(C.eu), x = this.polemicaEu(C), o = x && x.ops[i]; if (!o) return null; v.polem = null; aplicar(C, o[2]); this.fofoca(C, x.ico, x.tit, `${x.txt} Reação: ${o[0].toLowerCase()}. ${o[1]}`, 0); return o[1]; },
  verFofocas(C) { prep(C.eu).fof.forEach(f => { f.nova = 0; }); },
  fofocasNovas(C) { return prep(C.eu).fof.filter(f => f.nova).length; },
  // ---------- caridade e pedidos ----------
  doacaoValor: i => Math.max(2, Math.round(base() * DOACAO[i][1])),
  doarEu(C, causa, i) {
    const v = prep(C.eu), c = CAUSAS[causa], d = DOACAO[i]; if (!c || !d) return { ok: false, msg: 'Causa desconhecida.' }; const p = this.doacaoValor(i), dd = C.temporada * 1000 + C.data; if (v.doouD === dd) return { ok: false, msg: 'Uma doação por data. Jogue e volte depois.' }; if (C.eu.din < p) return { ok: false, msg: `Faltam ${this.dinheiro(p - C.eu.din)}.` };
    C.eu.din -= p; v.doouD = dd; v.doado += p; v.causas = v.causas || {}; v.causas[causa] = (v.causas[causa] || 0) + p; const j = this.eu(C), fator = Math.max(.35, 1 - (v.img - 50) / 90); aplicar(C, { img: d[2] * fator, torcida: d[3], fama: d[4] });
    if (i >= 1) this.fofoca(C, c[0], 'Coração de ouro', `${j.nome} doou ${this.dinheiro(p)} para: ${c[1].toLowerCase()}.`, 0, i === 2); if (i === 2) this.noticia(C, c[0], `${j.nome} faz grande doação (${this.dinheiro(p)}): ${c[1].toLowerCase()}.`, 'clube', 'Solidariedade'); return { ok: true, msg: `${c[0]} Doação de ${this.dinheiro(p)} feita. Obrigado!` };
  },
  pedidoEu(C) { const v = prep(C.eu), x = v.pedido && PEDIDOS[v.pedido.k]; return x ? { k: v.pedido.k, ...x, custo: Math.max(2, Math.round(base() * x.k)) } : null; },
  responderPedido(C, i) { // 0 ajudar e contar, 1 ajudar em silêncio, 2 recusar
    const v = prep(C.eu), x = this.pedidoEu(C); if (!x) return null; v.pedido = null; const j = this.eu(C); if (i === 2) { aplicar(C, { img: -.5 }); return 'Você disse que não pode ajudar agora.'; } if (C.eu.din < x.custo) return `Faltou dinheiro: precisa de ${this.dinheiro(x.custo)}.`;
    C.eu.din -= x.custo; v.ajudou++; if (x.golpe && this.rng(C, 'golpe', C.data, ...ex(C)).chance(x.golpe)) { aplicar(C, { img: -1, moral: -4 }); this.fofoca(C, '🕵️', 'Caiu no golpe', `${j.nome} doou ${this.dinheiro(x.custo)} para um projeto que não existia.`, -1); return '🕵️ Era golpe! O dinheiro sumiu, e a história vazou.'; }
    if (i === 0) { aplicar(C, x.ef); this.fofoca(C, x.ico, 'Ajuda de verdade', `${j.nome} ajudou: ${x.txt.charAt(0).toLowerCase() + x.txt.slice(1)}`, 0); return `${x.ico} Ajuda feita. A história correu a cidade.`; }
    aplicar(C, { moral: 4, img: (x.ef.img || 0) * .4 }); return `${x.ico} Ajuda feita em silêncio. Quem precisava agradeceu de coração.`;
  },
  // ---------- ONG ----------
  custoOng: nv => Math.round(base() * (nv ? .7 * nv : 1.2)), manterOng: o => Math.max(1, Math.round(base() * .008 * o.nv)),
  fundarOng(C, foco) {
    const v = prep(C.eu), f = FOCO_ONG[foco], c = this.custoOng(0), j = this.eu(C); if (v.ong) return 'Você já tem um instituto.'; if (!f) return 'Escolha o foco.'; if (C.eu.din < c) return `Faltam ${this.dinheiro(c - C.eu.din)}.`;
    C.eu.din -= c; v.ong = { nome: `Instituto ${sobrenome(j.nome)}`, foco, nv: 1, desde: this.ano(C), ajudados: 0, crise: 0 }; aplicar(C, { img: 8, torcida: 4, fama: 2 }); this.noticia(C, '🏛️', `${j.nome} funda o ${v.ong.nome}: ${f[1].toLowerCase()}.`, 'clube', 'Solidariedade'); this.fofoca(C, '🏛️', 'Nasce um instituto', `${j.nome} abriu o ${v.ong.nome}, com foco em ${f[1].toLowerCase()}.`, 0, 1); return null;
  },
  melhorarOng(C) { const v = prep(C.eu), o = v.ong; if (!o) return 'Funde o instituto primeiro.'; if (o.nv >= 5) return 'O instituto já está no tamanho máximo.'; const c = this.custoOng(o.nv); if (C.eu.din < c) return `Faltam ${this.dinheiro(c - C.eu.din)}.`; C.eu.din -= c; o.nv++; o.crise = 0; aplicar(C, { img: 3, torcida: 2 }); this.noticia(C, '🏛️', `O ${o.nome} cresce e chega a mais bairros.`, 'clube'); return null; },
  eventoOng(C) { // jantar beneficente: um por temporada
    const v = prep(C.eu), o = v.ong, j = this.eu(C); if (!o) return { ok: false, msg: 'Funde o instituto primeiro.' }; if (o.evT === C.temporada) return { ok: false, msg: 'O jantar beneficente desta temporada já aconteceu.' }; o.evT = C.temporada;
    const arrecada = Math.round(base() * (.1 + C.eu.fama / 250) * o.nv); o.caixa = (o.caixa || 0) + arrecada; o.ajudados += Math.round(arrecada * 3); aplicar(C, { img: 4, fama: 2, torcida: 2, cond: -3 }); this.fofoca(C, '🥂', 'Jantar beneficente', `O jantar do ${o.nome} reuniu artistas e jogadores e arrecadou ${this.dinheiro(arrecada)}.`, 0, 1); return { ok: true, msg: `🥂 O jantar arrecadou ${this.dinheiro(arrecada)} para o instituto.` };
  },
  fecharOng(C) { const v = prep(C.eu), o = v.ong; if (!o) return; v.ong = null; aplicar(C, { img: -6, torcida: -2 }); this.fofoca(C, '🏚️', 'Instituto fecha as portas', `${this.eu(C).nome} fechou o ${o.nome}. As famílias atendidas lamentam.`, 0); },
  // ---------- time de várzea próprio ----------
  custoTime: nv => Math.round(base() * (nv ? .45 * nv : .8)), manterTime: x => Math.max(1, Math.round(base() * .004 * x.nv)),
  fundarTime(C) {
    const v = prep(C.eu), j = this.eu(C), c = this.custoTime(0); if (v.time) return 'Você já tem um time.'; if (C.eu.din < c) return `Faltam ${this.dinheiro(c - C.eu.din)}.`; C.eu.din -= c; const r = this.rng(C, 'meuTime', ...ex(C)), cores = r.item([['#1f6fd1', '#fff'], ['#d23c30', '#f2b705'], ['#178a52', '#fff'], ['#111', '#f2b705'], ['#6a3fb5', '#fff']]);
    v.time = { nome: `${sobrenome(j.nome)} Futebol Clube`, sigla: sobrenome(j.nome).slice(0, 3).toUpperCase(), cor: cores[0], cor2: cores[1], nv: 1, desde: this.ano(C), t: C.temporada, j: 0, v: 0, e: 0, d: 0, tit: 0, rev: 0, res: [] };
    aplicar(C, { img: 4, torcida: 3, fama: 1 }); this.noticia(C, '⚽', `${j.nome} funda o ${v.time.nome}, time da várzea do bairro onde cresceu.`, 'clube', 'Várzea'); return null;
  },
  melhorarTime(C) { const v = prep(C.eu), x = v.time; if (!x) return 'Funde o time primeiro.'; if (x.nv >= 5) return 'O time já tem a melhor estrutura da várzea.'; const c = this.custoTime(x.nv); if (C.eu.din < c) return `Faltam ${this.dinheiro(c - C.eu.din)}.`; C.eu.din -= c; x.nv++; aplicar(C, { img: 1, torcida: 1 }); return null; },
  MELHORIAS_TIME: ['Uniforme novo', 'Campo com grama', 'Ônibus próprio', 'Alojamento para a base', 'Centro de treinamento'],
  jogoDoTime(C, r) { // o meu time da várzea joga de vez em quando
    const v = prep(C.eu), x = v.time; if (x.t !== C.temporada) { x.t = C.temporada; x.j = x.v = x.e = x.d = 0; x.res = []; } if (!r.chance(.35)) return; const p = .3 + x.nv * .07, s = r.entre(0, 1), res = s < p ? 'V' : s < p + .25 ? 'E' : 'D', gp = res === 'V' ? 1 + r.int(4) : res === 'E' ? r.int(3) : r.int(2), gc = res === 'V' ? r.int(gp) : res === 'E' ? gp : gp + 1 + r.int(2);
    x.j++; x[res === 'V' ? 'v' : res === 'E' ? 'e' : 'd']++; x.res.unshift([res, gp, gc, r.item(['Unidos da Vila', 'Estrela do Morro', 'Juventude do Bairro', 'Real Várzea', 'Laje FC', 'Beco United', 'Represa EC'])]); x.res.length = Math.min(8, x.res.length);
    if (x.j === 10 && x.v >= 6) { x.tit++; aplicar(C, { img: 2, torcida: 2, fama: 1 }); this.noticia(C, '🏆', `O ${x.nome}, time de ${this.eu(C).nome}, é campeão da Copa da Várzea.`, 'clube', 'Várzea'); }
    if (r.chance(.012 * x.nv)) { const t = r.item(C.times.filter(c => !D.LIGAS[c.div].convidados && !c.selecao)), g = Math.round(base() * .04 * x.nv); x.rev++; C.eu.din += g; aplicar(C, { img: 2 }); this.fofoca(C, '🌟', 'Revelação da várzea', `Um garoto do ${x.nome} foi contratado pelo ${t.nome}. ${this.eu(C).nome} ganha ${this.dinheiro(g)} pela formação.`, 0); }
  },
  // ---------- investimentos ----------
  investirEu(C, k, quanto) {
    const v = prep(C.eu), x = INV[k], e = C.eu; if (!x) return 'Investimento desconhecido.'; if (x.fama0 && e.fama < x.fama0) return `Precisa de fama ${x.fama0}.`; const q = Math.round(quanto), min = Math.max(2, Math.round(base() * x.min)); if (q < min) return `O mínimo é ${this.dinheiro(min)}.`; if (q > e.din) return 'Você não tem esse dinheiro.'; if (v.inv.length >= 10) return 'Você já tem 10 investimentos. Venda algum antes.';
    e.din -= q; v.inv.push({ id: (v.invN = (v.invN || 0) + 1), k, pago: q, val: q, desde: this.ano(C), renda: 0 }); if (q >= base() * 2) this.fofoca(C, x.ico, 'Investidor', `${this.eu(C).nome} colocou ${this.dinheiro(q)} em: ${x.nome.toLowerCase()}.`, 0); return null;
  },
  minimoInv: k => Math.max(2, Math.round(base() * INV[k].min)),
  venderInv(C, id) { const v = prep(C.eu), i = v.inv.findIndex(x => x.id === id); if (i < 0) return null; const x = v.inv.splice(i, 1)[0], val = Math.round(x.val); C.eu.din += val; v.ganhoInv += val - x.pago; return { val, lucro: val - x.pago + x.renda }; },
  andarInvest(C, r) {
    const v = prep(C.eu), n = Math.max(10, C.calendario.length), e = C.eu, j = this.eu(C);
    for (const x of v.inv.slice()) { const I = INV[x.k]; if (!I || x.val <= 0) continue; const z = normal(r); x.val = Math.max(0, x.val * Math.exp((I.ano - I.vol * I.vol / 2) / n + I.vol * z / Math.sqrt(n)));
      const rd = I.renda === 'fama' ? (e.fama - 20) / 200 : I.renda || 0; if (rd) { const g = x.val * rd / n; e.din = Math.round((e.din + g) * 10) / 10; x.renda = r1(x.renda + g); }
      if (I.quebra && r.chance(I.quebra)) { x.val = 0; this.fofoca(C, '📉', 'Negócio deu errado', `O investimento de ${j.nome} em ${I.nome.toLowerCase()} quebrou. Prejuízo de ${this.dinheiro(x.pago)}.`, -1); } else if (I.estoura && r.chance(I.estoura)) { x.val *= 4; this.fofoca(C, '🚀', 'Tacada de mestre', `A ${I.nome.toLowerCase()} em que ${j.nome} investiu foi vendida por uma fortuna.`, 1); }
      x.val = r1(x.val); }
    e.din = Math.round(e.din);
  },
  patrimonioEu(C) { const e = C.eu, v = prep(e), L = this.LOJA || {}, bens = Object.keys(e.loja || {}).filter(k => e.loja[k] && L[k] && BENS.includes(L[k].cat)).reduce((s, k) => s + this.precoLoja(C, k), 0), inv = v.inv.reduce((s, x) => s + x.val, 0); return { bens, inv: Math.round(inv), din: e.din, total: Math.round(bens + inv + e.din) }; },
  venderBem(C, k) { const e = C.eu, x = (this.LOJA || {})[k]; if (!x || !e.loja || !e.loja[k] || !BENS.includes(x.cat)) return null; const p = Math.round(this.precoLoja(C, k) * .6); delete e.loja[k]; e.din += p; return p; },
  comprarLoja(C, k) {
    const r = antes.comprarLoja.call(this, C, k); if (r === null && C.eu && this.LOJA[k]) { const x = this.LOJA[k], j = this.eu(C), p = this.precoLoja(C, k); if (x.img) aplicar(C, { img: x.img }); if (p >= base() * 1.5 && BENS.includes(x.cat)) this.fofoca(C, x.ico, 'Compra milionária', `${j.nome} comprou: ${x.nome.toLowerCase()}. Dizem que custou ${this.dinheiro(p)}.`, (prep(C.eu).doado || prep(C.eu).ong) ? 0 : -1); }
    return r;
  },
  // ---------- tudo o que acontece a cada data ----------
  diaVidaEu(C) {
    const e = C.eu, v = prep(e), j = this.eu(C), t = this.meuClube(C); if (!j || !t) return; const r = this.rng(C, 'vidaFora', C.data, ...ex(C)), nome = j.nome;
    this.andarInvest(C, r);
    if (v.ong) { const o = v.ong, c = this.manterOng(o); if (e.din >= c) { e.din -= c; o.crise = 0; o.ajudados += o.nv * (4 + r.int(9)); aplicar(C, { img: .15 * o.nv * Math.max(.15, 1 - (v.img - 55) / 50), torcida: .06 * o.nv }); } else { o.crise++; aplicar(C, { img: -1 }); if (o.crise === 1) this.fofoca(C, '🏚️', 'Instituto em crise', `O ${o.nome} atrasou as contas: falta dinheiro.`, -1); } }
    if (v.time) { const c = this.manterTime(v.time); if (e.din >= c) { e.din -= c; this.jogoDoTime(C, r); } }
    const ids = new Set(t.jogadores.map(x => x.id)); let am = 0, de = 0; for (const id in v.rel) { if (!ids.has(id)) continue; const q = v.rel[id]; if (q >= 25) am++; else if (q <= -25) de++; if (q) v.rel[id] = Math.round(q * .985); } mexeMoral(j, lim(am * .4 - de * .6, -2, 2));
    if (v.briga && v.briga.vence <= C.data) { const b = this.brigaEu(C); v.briga = null; if (b && b.B) { mexeRel(v, b.a, -3); mexeRel(v, b.b, -3); } }
    if (v.tv && v.tv.vence <= C.data) v.tv = null; if (v.pedido && v.pedido.vence <= C.data) v.pedido = null; if (v.polem && v.polem.vence <= C.data) { const x = POLEM[v.polem.k]; v.polem = null; if (x) aplicar(C, { img: -1 }); }
    if (C.fim || e.semClube) return;
    if (!v.briga && r.chance(.09)) this.novaBriga(C, r);
    else if (!v.polem && e.fama >= 6 && r.chance(.035 + e.fama / 1500)) v.polem = { k: r.item(Object.keys(POLEM)), vence: C.data + 4 };
    else if (!v.tv && e.fama >= 10 && r.chance(.03 + e.fama / 1200)) { const k = r.item(Object.keys(TV).filter(x => x !== v.tvUlt)); v.tv = { k, vence: C.data + 3 }; v.tvUlt = k; }
    else if (!v.pedido && r.chance(.05 + e.fama / 2000)) v.pedido = { k: r.item(Object.keys(PEDIDOS)), vence: C.data + 4 };
    if (e.fama >= 4 && r.chance(.07 + e.fama / 900)) { const ok = MANCH.filter(m => !m[5] || m[5](e)), m = r.item(ok); aplicar(C, m[4]); this.fofoca(C, m[0], m[1], BT.um(C, 'manchete.' + MANCH.indexOf(m), m[2](nome), { n: nome }), m[3], e.fama >= 40 && r.chance(.3)); }
    if (e.patro && e.patro.fim >= C.temporada && v.img < 22 && r.chance(.08)) { const marca = e.patro.marca; e.patro = null; this.fofoca(C, '💔', 'Patrocinador vai embora', `A ${marca} encerrou o contrato com ${nome}: “Não combina com os nossos valores.”`, 0, 1); }
  },
  avancar(C, op) {
    const r = antes.avancar.call(this, C, op); if (C.eu) this.cadaEu(C, () => { try { this.diaVidaEu(C); } catch (x) { if (typeof console !== 'undefined') console.error('vida fora de campo:', x); } }); return r;
  },
  depoisDoJogoEu(C, jogo, partida, x, fora) {
    const r = antes.depoisDoJogoEu.call(this, C, jogo, partida, x, fora), e = C.eu, v = prep(e), u = e.ult || {}, j = this.eu(C); if (!j) return r;
    if (v.promessa === jogo.id) { v.promessa = null; if (u.gols) { aplicar(C, { fama: 2, torcida: 3, img: 1 }); this.fofoca(C, '🎯', 'Promessa cumprida', `${j.nome} prometeu gol na coletiva e cumpriu.`, 0, e.fama >= 20); } else if (u.jogou) { aplicar(C, { torcida: -2, img: -1 }); this.fofoca(C, '🤐', 'Promessa não cumprida', `${j.nome} prometeu gol, mas passou em branco.`, 0); } }
    if (u.gols >= 3 && e.fama >= 15) this.fofoca(C, '🎩', 'Noite de gala', `${j.nome} fez ${u.gols} gols e é o assunto do país.`, 1, 1);
    return r;
  },
  aceitarEu(C, i) { const r = antes.aceitarEu.call(this, C, i); if (r && C.eu) { const v = prep(C.eu); v.briga = null; } return r; },
  // ---------- começar num clube pequeno ----------
  porteClube(t, todos) { const nv = this.nivel(t), v = (todos || []).map(x => this.nivel(x)).sort((a, b) => a - b), q1 = v.length ? v[Math.floor(v.length / 3)] : 60, q2 = v.length ? v[Math.floor(v.length * 2 / 3)] : 66; return nv <= q1 ? 0 : nv <= q2 ? 1 : 2; },
  ofertasVarzea(C) { // os clubes escolhem você, e sempre tem um pequeno na lista: quem prefere começar com calma pode
    const ja = C.varzea && C.varzea.ofertas, v = antes.ofertasVarzea.call(this, C); if (ja || !v || !v.length || C.varzea.pequeno) return v; C.varzea.pequeno = 1; const e = C.eu, j = this.eu(C), sel = (D.SELECOES || []).find(s => s.id === (e.sel && e.sel.id)), pais = sel ? sel.nome : 'Brasil';
    const ok = t => t.jogadores.length && !t.selecao && !D.LIGAS[t.div].convidados && !this.reserva(t) && this.exige(t) <= 2 && !v.some(o => o.clube === t.id); let p = C.times.filter(t => ok(t) && D.LIGAS[t.div].pais === pais); if (!p.length) p = C.times.filter(ok); if (!p.length) return v;
    const menor = Math.min(...v.map(o => this.nivel(this.time(C, o.clube)))); p = p.filter(t => this.nivel(t) < menor - 1).sort((a, b) => this.nivel(a) - this.nivel(b)); if (!p.length) return v; const t = p[Math.min(p.length - 1, M.hash(C.varzea.seed, 'pequeno') % Math.min(6, p.length))], sal = Math.round(this.salarioEu(C, j, t));
    v.push({ clube: t.id, sal, anos: 2, papel: 'Titular', luvas: Math.round(sal * .1), vence: C.data + 30, pediu: 0, olheiro: 'quer você de titular desde o primeiro jogo, num clube pequeno e com menos pressão' }); return v;
  }
});

/* ---------- desafios de XP e metas de quem manda (técnico, diretoria e torcida) ---------- */
/* contadores: gols, assist, jogos, tit (começou jogando), n7 e n8 (notas), mvp, vit, dribles, limpo (jogos seguidos sem cartão), classico (clássicos vencidos), treinos */
const DES = {
  semana: [['gols', 2, '⚽', 'Marcar {n} gols', 70], ['assist', 2, '👟', 'Dar {n} assistências', 60], ['n7', 2, '⭐', 'Tirar nota 7 ou mais em {n} jogos', 55], ['jogos', 2, '👕', 'Jogar {n} partidas', 35], ['dribles', 6, '🪄', 'Acertar {n} dribles', 45], ['vit', 2, '🏆', 'Vencer {n} jogos em que você entrar', 50], ['treinos', 3, '🏃', 'Fazer {n} treinos escolhidos por você', 30]],
  temp: [['gols', 10, '⚽', 'Marcar {n} gols na temporada', 260], ['assist', 8, '👟', 'Dar {n} assistências na temporada', 230], ['n8', 3, '🌟', 'Tirar nota 8 ou mais em {n} jogos', 260], ['limpo', 5, '🟨', 'Jogar {n} jogos seguidos sem cartão', 180], ['mvp', 3, '🏅', 'Ser o melhor em campo {n} vezes', 260], ['jogos', 20, '👕', 'Jogar {n} partidas na temporada', 160], ['tit', 12, '📋', 'Começar {n} jogos como titular', 200]]
};
const QUEM = { tec: ['🧢', 'Técnico'], dir: ['💼', 'Diretoria'], tor: ['📣', 'Torcida'] };
/* metas: [quem, chave, contador, alvo, prazo em datas, texto, prêmio, castigo] — prazo 0 = até o fim da temporada */
const METAS_P = [
  ['tec', 'titular', 'tit', 3, 9, 'Começar {n} jogos como titular', { conf: 6, forma: 3 }, { conf: -4 }],
  ['tec', 'notas', 'n7', 2, 8, 'Tirar nota 7 ou mais em {n} jogos', { conf: 6, xp: 40 }, { conf: -4 }],
  ['tec', 'limpo', 'limpo', 4, 12, 'Jogar {n} jogos seguidos sem levar cartão', { conf: 5 }, { conf: -3 }],
  ['tec', 'treino', 'treinos', 4, 8, 'Fazer {n} treinos escolhidos por você', { conf: 4, xp: 30 }, { conf: -3 }],
  ['dir', 'gols', 'gaa', 0, 0, 'Fazer {n} gols ou assistências na temporada', { sal: .08, rep: 3 }, { conf: -3, rep: -2 }],
  ['dir', 'imagem', 'img', 60, 8, 'Manter a imagem pública em {n} ou mais', { sal: .05, img: 2 }, { conf: -3, img: -2 }],
  ['dir', 'mvp', 'mvp', 1, 12, 'Ser o melhor em campo {n} vez', { sal: .04, fama: 2 }, { conf: -2 }],
  ['tor', 'classico', 'classico', 1, 0, 'Ganhar o clássico contra o {r}', { torcida: 10, fama: 2 }, { torcida: -8 }],
  ['tor', 'golsT', 'gols', 3, 9, 'Fazer {n} gols nos próximos jogos', { torcida: 7, fama: 2 }, { torcida: -5 }],
  ['tor', 'carinho', 'ajuda', 1, 8, 'Fazer uma doação ou ajudar alguém', { torcida: 6, img: 3 }, { torcida: -3 }],
  ['tor', 'vitorias', 'vit', 3, 10, 'Vencer {n} jogos', { torcida: 6 }, { torcida: -4 }]
];
function contaV(v) { v.cont = v.cont || {}; for (const k of ['gols', 'assist', 'jogos', 'tit', 'n7', 'n8', 'mvp', 'vit', 'dribles', 'limpo', 'classico', 'treinos', 'ajuda']) if (!v.cont[k]) v.cont[k] = 0; v.des = v.des || []; v.metasP = v.metasP || []; v.avisos = v.avisos || []; return v.cont; }
function valorDe(C, v, k) { const c = contaV(v); return k === 'gaa' ? c.gols + c.assist : k === 'img' ? Math.round(v.img) : c[k] || 0; }
Object.assign(K, {
  DESAFIOS_EU: DES, QUEM_PEDE: QUEM,
  progressoEu(C, x) { const v = prep(C.eu), now = valorDe(C, v, x.c), feito = x.c === 'limpo' || x.c === 'img' ? now : now - x.ini; return { v: Math.max(0, feito), pct: lim(Math.round(Math.max(0, feito) / x.n * 100), 0, 100), ok: feito >= x.n, falta: x.fim ? Math.max(0, x.fim - C.data) : null }; },
  desafiosEu(C) { const v = prep(C.eu); contaV(v); return v.des.map(x => ({ ...x, ...this.progressoEu(C, x) })); },
  metasPedidasEu(C) { const v = prep(C.eu); contaV(v); return v.metasP.map(x => ({ ...x, ...this.progressoEu(C, x), quem: QUEM[x.q] })); },
  premioTxt(x) { const o = []; if (x.xp) o.push(`+${x.xp} de experiência`); if (x.attr) o.push('+1 em uma qualidade'); if (x.sal) o.push(`salário +${Math.round(x.sal * 100)}%`); if (x.rep) o.push(`moral no futebol ${x.rep > 0 ? '+' : ''}${x.rep}`); return o.concat(this.efeitosVida(x).map(f => f.txt)).join(' · '); },
  novoDesafio(C, tipo, r) {
    const v = prep(C.eu), usados = v.des.filter(x => x.tipo === tipo).map(x => x.c), op = DES[tipo].filter(d => !usados.includes(d[0])), d = r.item(op.length ? op : DES[tipo]), n = C.calendario.length, curta = n < 30;
    const alvo = tipo === 'temp' && curta ? Math.max(2, Math.round(d[1] * .6)) : d[1]; v.des.push({ id: (v.desN = (v.desN || 0) + 1), tipo, c: d[0], n: alvo, ico: d[2], txt: d[3].replace('{n}', alvo), xp: d[4], attr: tipo === 'temp' ? 1 : 0, ini: d[0] === 'limpo' ? 0 : valorDe(C, v, d[0]), fim: tipo === 'semana' ? C.data + 6 : 0, t: C.temporada });
  },
  novaMetaP(C, r) {
    const v = prep(C.eu), j = this.eu(C), t = this.meuClube(C), ativos = v.metasP.map(x => x.k), quem = new Set(v.metasP.map(x => x.q)); let op = METAS_P.filter(m => !ativos.includes(m[1]) && !quem.has(m[0]) && !(v.feitas || []).includes(m[1] + C.temporada));
    if (!t.rival || !this.time(C, t.rival)) op = op.filter(m => m[1] !== 'classico'); if (v.img < 66) op = op.filter(m => m[1] !== 'imagem'); if (!op.length) return; const m = r.item(op), mg = (C.eu.metas || []).find(x => x.k === 'ga'), metaGols = mg ? mg.n : 2;
    const alvo = m[1] === 'gols' ? metaGols : m[3], ini = ['limpo', 'img'].includes(m[2]) ? 0 : valorDe(C, v, m[2]), txt = m[5].replace('{n}', alvo).replace('{r}', t.rival ? this.time(C, t.rival).nome : 'rival');
    v.metasP.push({ id: (v.desN = (v.desN || 0) + 1), q: m[0], k: m[1], c: m[2], n: alvo, ini, txt, fim: m[4] ? C.data + m[4] : 0, t: C.temporada, pr: m[6], cs: m[7], nova: 1 });
    v.avisos.push(`${QUEM[m[0]][0]} Nova meta da ${QUEM[m[0]][1].toLowerCase() === 'técnico' ? 'comissão técnica' : QUEM[m[0]][1].toLowerCase()}: ${txt}.`);
  },
  premiarEu(C, x, bom) { // aplica prêmio ou castigo de uma meta/desafio
    const e = C.eu, j = this.eu(C), p = bom ? (x.pr || { xp: x.xp, attr: x.attr }) : x.cs; if (!p) return; if (p.xp) this.xpEu(C, p.xp); if (p.sal) e.contrato.sal = Math.round(e.contrato.sal * (1 + p.sal)); if (p.attr && j) { const a = this.rng(C, 'desAttr', x.id, ...ex(C)).item(D.PRINCIPAIS[j.pos]); if (j.attr[a] < 97) j.attr[a]++; }
    const { xp, sal, attr, ...resto } = p; void xp; void sal; void attr; aplicar(C, resto);
  },
  andarMetasEu(C) { // confere o que foi cumprido ou venceu; chama desafios e metas novas
    const v = prep(C.eu); contaV(v); const r = this.rng(C, 'metasEu', C.data, ...ex(C));
    v.des = v.des.filter(x => { if (x.t !== C.temporada) return false; const p = this.progressoEu(C, x); if (p.ok) { this.premiarEu(C, x, true); v.desFeitos = (v.desFeitos || 0) + 1; v.avisos.push(`🎯 Desafio cumprido: ${x.txt}! ${this.premioTxt({ xp: x.xp, attr: x.attr })}.`); return false; } return !(x.fim && C.data >= x.fim); });
    v.metasP = v.metasP.filter(x => { if (x.t !== C.temporada) return false; const p = this.progressoEu(C, x), Q = QUEM[x.q]; if (p.ok && x.c !== 'img') { this.premiarEu(C, x, true); (v.feitas = v.feitas || []).push(x.k + C.temporada); v.avisos.push(`${Q[0]} Meta cumprida (${Q[1]}): ${x.txt}. ${this.premioTxt(x.pr)}.`); return false; }
      const venceu = x.fim ? C.data >= x.fim : C.fim; if (venceu) { if (x.c === 'img' && p.ok) { this.premiarEu(C, x, true); v.avisos.push(`${Q[0]} Meta cumprida (${Q[1]}): ${x.txt}. ${this.premioTxt(x.pr)}.`); } else { this.premiarEu(C, x, false); v.avisos.push(`${Q[0]} Meta perdida (${Q[1]}): ${x.txt}. ${this.premioTxt(x.cs)}.`); } (v.feitas = v.feitas || []).push(x.k + C.temporada); return false; }
      if (x.c === 'img' && !p.ok) { this.premiarEu(C, x, false); v.avisos.push(`${Q[0]} Meta perdida (${Q[1]}): a imagem caiu abaixo de ${x.n}.`); (v.feitas = v.feitas || []).push(x.k + C.temporada); return false; } return true; });
    v.avisos = v.avisos.slice(-8); if (C.fim || C.eu.semClube) return;
    if (v.des.filter(x => x.tipo === 'semana').length < 2) this.novoDesafio(C, 'semana', r); if (v.des.filter(x => x.tipo === 'temp').length < 2) this.novoDesafio(C, 'temp', r);
    if (v.metasP.length < 3 && r.chance(v.metasP.length ? .12 : .3)) this.novaMetaP(C, r);
  },
  treinarEu: (f => function (C, k) { const r = f.call(this, C, k); if (r && r.ok && C.eu && k !== 'descanso' && !this._autoTreino) contaV(prep(C.eu)).treinos++; return r; })(K.treinarEu),
  contarJogoEu(C, jogo, partida, x) { // guarda os números do jogo para desafios e metas
    const e = C.eu, v = prep(e), c = contaV(v), u = e.ult || {}, j = this.eu(C); if (!u.jogou || !j) return; const id = x.j.id, venc = jogo.res.vencedor === x.L, ev = partida.eventos || [];
    c.jogos++; c.gols += u.gols || 0; c.assist += u.assist || 0; c.dribles += u.dribles || 0; c.mvp += u.mvp || 0; if (u.nota >= 7) c.n7++; if (u.nota >= 8) c.n8++; if (venc) c.vit++;
    if (!ev.some(q => q.tipo === 'SUBSTITUICAO' && q.alvo === id)) c.tit++; c.limpo = ev.some(q => q.tipo === 'CARTAO' && q.autor === id) ? 0 : c.limpo + 1; const ri = x.t.rival; if (venc && ri && (jogo.casa === ri || jogo.fora === ri)) c.classico++;
  }
});
{ const d0 = K.depoisDoJogoEu, a0 = K.avancar, doar0 = K.doarEu, ped0 = K.responderPedido;
  K.depoisDoJogoEu = function (C, jogo, partida, x, fora) { const r = d0.call(this, C, jogo, partida, x, fora); if (C.eu && !x.sel) try { this.contarJogoEu(C, jogo, partida, x); } catch (er) { if (typeof console !== 'undefined') console.error('metas:', er); } return r; };
  K.avancar = function (C, op) { this._autoTreino = true; let r; try { r = a0.call(this, C, op); } finally { this._autoTreino = false; } if (C.eu) this.cadaEu(C, () => { try { this.andarMetasEu(C); } catch (er) { if (typeof console !== 'undefined') console.error('metas:', er); } }); return r; };
  K.doarEu = function (C, causa, i) { const r = doar0.call(this, C, causa, i); if (r && r.ok) contaV(prep(C.eu)).ajuda++; return r; };
  K.responderPedido = function (C, i) { const r = ped0.call(this, C, i); if (i < 2 && r && !/Faltou/.test(r)) contaV(prep(C.eu)).ajuda++; return r; }; }

/* ---------- carreira de técnico: brigas entre jogadores chegam como conversa ---------- */
if (K.FALAS && !K.FALAS.briga) {
  const nm = (t, x) => { const o = t.jogadores.find(y => y.id === x); return o ? o.nome : 'um colega'; }, mx = (j, d) => mexeMoral(j, d);
  K.FALAS.briga = { ico: '🥊', ops: ['Separar e conversar com os dois', 'Dar razão a ele', 'Dar razão ao outro', 'Multar os dois'],
    cria: (C, t, j, x) => BT.um(C, 'conversa.briga', `Professor, o ${nm(t, x)} passou do limite no treino e a gente se pegou. Todo mundo viu. O senhor vai fazer alguma coisa?`, { x: nm(t, x) }),
    faz: [(C, h, t, j, rng, x) => { const o = t.jogadores.find(y => y.id === x); if (rng.chance(.65)) { mx(j, 4); mx(o, 4); return `${j.nome} e ${o ? o.nome : 'o colega'} apertaram as mãos. O vestiário respirou aliviado.`; } mx(j, -2); mx(o, -2); return 'A conversa não resolveu. Os dois ainda se olham torto.'; },
      (C, h, t, j, rng, x) => { const o = t.jogadores.find(y => y.id === x); mx(j, 8); mx(o, -12); return `${j.nome} gostou. ${o ? o.nome : 'O outro'} saiu revoltado.`; },
      (C, h, t, j, rng, x) => { const o = t.jogadores.find(y => y.id === x); mx(j, -12); mx(o, 8); return `${j.nome} saiu revoltado. ${o ? o.nome : 'O outro'} agradeceu.`; },
      (C, h, t, j, rng, x) => { const o = t.jogadores.find(y => y.id === x); mx(j, -7); mx(o, -7); t.jogadores.forEach(y => { if (y !== j && y !== o) mx(y, 1); }); if (K.confianca) K.confianca(h, 1); return 'Os dois foram multados. A diretoria apoiou, e o resto do elenco entendeu o recado.'; }] };
  K.puxarConversa = function (C, h, rng) {
    const t = h.clube && this.time(C, h.clube), q = this.rng(C, 'brigaTec', h.nome, C.data), os = t ? t.jogadores.filter(j => !j.lesao) : []; if (!t || os.length < 3 || !q.chance(.2)) return antes.puxarConversa.call(this, C, h, rng); // de vez em quando, a conversa é uma briga
    const a = q.item(os), b = q.item(os.filter(j => j !== a)); a.falou = C.temporada * 1000 + C.data; h.conversa = { tipo: 'briga', j: a.id, x: b.id, txt: K.FALAS.briga.cria(C, t, a, b.id), vence: C.data + 3 };
  };
}
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
