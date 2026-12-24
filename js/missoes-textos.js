/* TEXTOS DAS MISSÕES DO MUNDO ABERTO: personagens, história, bicos, eventos de rua, negócios, notícias e conversas de calçada.
   Só dados (sem tela). Para criar uma missão nova, copie uma da lista HISTORIA e troque as etapas. As regras estão em js/missoes.js.

   Missão: { id, cap, nome, quem (quem liga), onde (ponto de partida), tel (o que diz no telefone), ets: [etapas], k (prêmio: parte da base de preço),
             fama, rep, moral, se: { escolha: valor }, manchete }
   Etapa:  { t: tipo, txt: objetivo no alto da tela, falas: [[quem, frase]], tempo ou folga (1 = apertado, 2 = tranquilo), se: { escolha: valor } }
     ir { a }                 chegar a um ponto                         falar { a, quem, dito }     conversar com alguém (E)
     veiculo { tipo, em }     entrar no veículo da missão (qualquer: 1 = vale o seu)
     entregar { a, cuid }     parar o veículo no destino (cuid: 1 = bater estraga)
     seguir { de, por }       seguir um carro sem ser visto             perseguir { de, tipo }      alcançar e parar um carro
     fugir { n }              despistar carros (ou estrelas: n)         derrotar { a, n, tipo }     vencer os adversários
     proteger { a, seg, n }   segurar o lugar até o tempo acabar        pegar { a, n, ico }         juntar coisas espalhadas
     apagar { a, n }          apagar focos de fogo (segurar E)          foto { a }                  fotografar (E)
     chute { a, n }           acertar a barra de precisão               corrida { por, n }          chegar antes dos rivais
     engatar { em }           prender o carro no guincho                escolha { id, ops }         decidir (muda a história)
     esperar { seg }          ficar no lugar                            portaria { }                a fila da boate
   Pontos: 'casa', 'praca', 'ferro'... (lista PONTOS em js/missoes.js), 'q:3,5' (calçada do quarteirão), 's:120-300' (calçada sorteada a essa distância), 'aqui'.
   Nos textos: {nome} {cidade} {comu} {clube}. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {};

// ---------- personagens (todos inventados) ----------
const GENTE = {
  eu: { nome: 'Você', ico: '⭐', pele: '#b87b4e', cab: '#1d1713', cor: '#1f5fb0', est: 'curto' },
  biel: { nome: 'Biel Rolo', quem: 'Seu primo enrolado', ico: '🤙', pele: '#b87b4e', cab: '#2b1c12', cor: '#f2a21b', est: 'bone', extra: 'riso', roupa: 'camiseta', bermuda: 1, corte: 0 },
  valquiria: { nome: 'Valquíria Prado', quem: 'Empresária que não perde negócio', ico: '💼', pele: '#f0c9a4', cab: '#2a1a14', cor: '#7a1f3d', est: 'coque', extra: 'oculos', fem: 1, roupa: 'social' },
  ferrugem: { nome: 'Seu Ferrugem', quem: 'Dono do ferro-velho', ico: '🔧', pele: '#d9a679', cab: '#b9b4ad', cor: '#8a4b22', est: 'careca', extra: 'bigode', idade: 'idoso', roupa: 'regata' },
  jussara: { nome: 'Delegada Jussara', quem: 'Delegada que não aceita cafezinho', ico: '🚔', pele: '#8a5a3a', cab: '#17110d', cor: '#22335c', est: 'rabo', extra: 'distintivo', fem: 1, roupa: 'jaqueta' },
  nair: { nome: 'Dona Nair', quem: 'Líder da comunidade', ico: '🌻', pele: '#6e4428', cab: '#b9b4ad', cor: '#2a8c5a', est: 'lenco', extra: 'riso', fem: 1, idade: 'idoso', roupa: 'camiseta', saia: 1 },
  tranca: { nome: 'Major Tranca', quem: 'Chefe dos Zeladores', ico: '🗝️', pele: '#e0b08a', cab: '#3a3a3a', cor: '#3a4048', est: 'raspado', extra: 'cicatriz', roupa: 'jaqueta' },
  kiko: { nome: 'Kiko Flash', quem: 'Repórter fofoqueiro', ico: '📸', pele: '#c98f62', cab: '#e0b84a', cor: '#c23f8a', est: 'topete', extra: 'oculos', roupa: 'polo' },
  plinio: { nome: 'Vereador Palanque', quem: 'Promete tudo, cumpre nada', ico: '🎩', pele: '#f0c9a4', cab: '#8f8a84', cor: '#1b2a4a', est: 'lado', extra: 'gravata', idade: 'idoso', roupa: 'social' },
  tuca: { nome: 'Tuca', quem: 'Camisa 10 da escolinha', ico: '⚽', pele: '#8a5a3a', cab: '#17110d', cor: '#f2c230', est: 'rabo', extra: 'riso', fem: 1, idade: 'crianca', roupa: 'camiseta', bermuda: 1 },
  pipoca: { nome: 'Pipoca', quem: 'Rei dos rachas', ico: '🏁', pele: '#c98f62', cab: '#17110d', cor: '#d8231e', est: 'topete', extra: 'riso', roupa: 'jaqueta' }
};
const CAPITULOS = ['', 'De volta ao bairro', 'O campinho está à venda', 'Dois caminhos', 'Guerra pelo campinho', 'Apito final'];

// ---------- a história ----------
const HISTORIA = [
  // ===== capítulo 1 =====
  { id: 'c1', cap: 1, nome: 'O primo apareceu', quem: 'biel', onde: 'praca', k: .004, fama: .1,
    tel: [['biel', 'Craque! É o Biel, teu primo favorito!'], ['eu', 'Você é o único que me liga a cobrar, Biel.'], ['biel', 'Cola aqui na praça. É coisa rápida. Coisa rápida e totalmente dentro da lei... quase.']],
    ets: [
      { t: 'falar', a: 'praca', quem: 'biel', txt: 'Fale com o Biel na praça', dito: [['biel', 'Olha ele! O craque do {clube} em pessoa!'], ['biel', 'Preciso de carona até o ferro-velho. Meu carro está ali. Quer dizer, "meu".'], ['eu', 'Biel. De quem é o carro?'], ['biel', 'É uma longa história e o motor é curto. Vamos?']] },
      { t: 'veiculo', tipo: 'popular', cor: '#d9a02a', em: 'praca', txt: 'Entre no carro do Biel (F)', leva: 'biel' },
      { t: 'entregar', a: 'ferro', folga: 1.9, txt: 'Leve o Biel ao ferro-velho', falas: [['biel', 'Vai com calma que o porta-malas só fecha com fé.'], ['biel', 'Sabe o campinho onde a gente começou? Tão querendo vender.'], ['eu', 'Vender o campinho? Ninguém vende o campinho.'], ['biel', 'Pois é. Mas tem uns caras de colete cinza que acham que vendem.']] },
      { t: 'falar', a: 'ferro', quem: 'ferrugem', txt: 'Fale com o Seu Ferrugem', dito: [['ferrugem', 'Biel! Você me deve um motor, duas portas e um pedido de desculpas.'], ['biel', 'Eu trouxe meu primo famoso!'], ['ferrugem', 'Famoso não paga porta. Mas autógrafo para a neta desconta o pedido de desculpas.']] }
    ] },
  { id: 'c2', cap: 1, nome: 'Encomenda que faz tique-taque', quem: 'biel', onde: 'ferro', k: .005, fama: .1,
    tel: [['biel', 'Primo, lembra do motor que eu devo? Achei um jeito de pagar.'], ['eu', 'Trabalhando?'], ['biel', 'Quase! Buscando uma caixa. Passa no ferro-velho.']],
    ets: [
      { t: 'veiculo', qualquer: 1, tipo: 'sedan', cor: '#7f8a94', txt: 'Entre num veículo (F)' },
      { t: 'ir', a: 'cais', para: 1, folga: 2.4, txt: 'Busque a caixa na beira da cidade', falas: [['biel', 'A caixa faz tique-taque, mas é relógio, tá? Relógio de parede. Acho.']] },
      { t: 'pegar', a: 'cais', n: 1, raio: 7, ico: '📦', nome: 'a caixa', txt: 'Desça e pegue a caixa' },
      { t: 'fugir', n: 2, tipo: 'suv', cor: '#3a4048', txt: 'Despiste os homens de colete cinza', falas: [['biel', 'Primo... aqueles carros ali são dos Zeladores.'], ['eu', 'Zelam o quê?'], ['biel', 'A própria carteira. Acelera!']] },
      { t: 'entregar', a: 'ferro', txt: 'Leve a caixa ao Seu Ferrugem', fim: [['ferrugem', 'Um cuco! O cuco da minha avó! Esse bando tinha tomado de mim.'], ['ferrugem', 'Você ganhou um amigo com guincho, garoto. Vale mais que amigo com lancha.']] }
    ] },
  { id: 'c3', cap: 1, nome: 'Ferrugem não dorme', quem: 'ferrugem', onde: 'ferro', k: .005, rep: 1,
    tel: [['ferrugem', 'Aqui é o Ferrugem. A ambulância da comunidade enguiçou longe da oficina.'], ['ferrugem', 'Meu ajudante viajou. Você sabe dirigir um guincho?'], ['eu', 'Sei dirigir uma defesa inteira para trás.'], ['ferrugem', 'Serve.']],
    ets: [
      { t: 'veiculo', tipo: 'guincho', cor: '#f2b21b', em: 'ferro', txt: 'Pegue o guincho do Seu Ferrugem (F)' },
      { t: 'engatar', em: 'q:2,4', tipo: 'ambulancia', cor: '#f4f6f8', txt: 'Encoste no veículo quebrado e engate (E)', falas: [['ferrugem', 'Encosta de ré, de frente, de lado... o gancho não é orgulhoso.']] },
      { t: 'entregar', a: 'oficina', cuid: 1, folga: 2.2, txt: 'Reboque até a oficina sem bater', falas: [['ferrugem', 'Devagar! Ali dentro tem maca, soro e a marmita do motorista.']], fim: [['ferrugem', 'Inteirinha! Hoje mesmo ela volta a rodar no {comu}.']] }
    ], manchete: 'Ambulância do {comu} volta a rodar com ajuda de {nome}' },
  { id: 'c4', cap: 1, nome: 'A dona do morro', quem: 'nair', onde: 'comunidade', k: .004, rep: 3, moral: 4,
    tel: [['nair', 'Meu filho, aqui é a Dona Nair, do {comu}. Eu te dava bolinho quando você tinha esse tamanhinho.'], ['eu', 'Dona Nair! Ainda sonho com aquele bolinho.'], ['nair', 'Então vem comer. E aproveita e me ajuda com uma coisa.']],
    ets: [
      { t: 'falar', a: 'comunidade', quem: 'nair', txt: 'Fale com a Dona Nair', dito: [['nair', 'O vento e os Zeladores espalharam as bolas da escolinha. Um dos dois fez de propósito.'], ['nair', 'As crianças têm treino hoje. Junta para mim?']] },
      { t: 'pegar', a: 'comunidade', n: 5, raio: 46, ico: '⚽', nome: 'as bolas da escolinha', txt: 'Junte as bolas da escolinha', tempo: 150 },
      { t: 'falar', a: 'campinho', quem: 'tuca', txt: 'Leve as bolas para a Tuca no campinho', dito: [['tuca', 'Você é o {nome} mesmo? Na televisão você parece mais alto.'], ['eu', 'É o ângulo da câmera.'], ['tuca', 'Sei. Então bate três na gaveta para eu acreditar.']] },
      { t: 'chute', a: 'campinho', n: 3, erros: 4, txt: 'Mostre para a Tuca: acerte 3 chutes (E)', fim: [['tuca', 'Tá bom, é você. Mas a perna esquerda dá para melhorar.'], ['nair', 'Essa menina ainda vai te aposentar, meu filho.']] }
    ] },
  { id: 'c5', cap: 1, nome: 'Os Zeladores', quem: 'nair', onde: 'campinho', k: .006, rep: 3, fama: .1,
    tel: [['nair', 'Meu filho, corre! Tem uns homens de colete medindo o campinho com uma trena.'], ['eu', 'Trena?'], ['nair', 'Uma trena enorme! Ninguém mede o que não quer levar embora.']],
    ets: [
      { t: 'ir', a: 'campinho', txt: 'Corra até o campinho' },
      { t: 'derrotar', a: 'campinho', n: 2, tipo: 'zelador', vida: 60, txt: 'Expulse os Zeladores do campinho', falas: [['tranca', 'Você deve ser o jogador. Sou o Major Tranca. Cuido da segurança do bairro.'], ['eu', 'Cuida de quem?'], ['tranca', 'De quem paga. Rapazes, ajudem o craque a sair de campo.']] },
      { t: 'falar', a: 'campinho', quem: 'nair', txt: 'Fale com a Dona Nair', dito: [['nair', 'Esse Tranca cobra até sombra de árvore. Agora ele quer erguer um estacionamento em cima do campinho.'], ['eu', 'Só se for por cima de mim.'], ['nair', 'Não dá ideia, meu filho. Não dá ideia.']] }
    ], manchete: 'Confusão no campinho: {nome} encara homens de colete cinza' },
  // ===== capítulo 2 =====
  { id: 'c6', cap: 2, nome: 'Tempo é comissão', quem: 'valquiria', onde: 'escritorio', k: .006, fama: .2,
    tel: [['valquiria', 'Valquíria Prado. Eu cuido de craques, contratos e silêncios constrangedores.'], ['valquiria', 'Soube que você arrumou briga por um terreno. Venha ao meu escritório. Você tem oito minutos.'], ['eu', 'Bom dia para a senhora também.']],
    ets: [
      { t: 'veiculo', qualquer: 1, tipo: 'sedan', cor: '#14161a', txt: 'Entre num veículo (F)', leva: 'valquiria' },
      { t: 'entregar', a: 'aeroporto', folga: 1.25, cuid: 1, txt: 'Leve a Valquíria ao aeroporto sem bater', falas: [['valquiria', 'O terreno do campinho está no nome de uma empresa chamada Sombra e Água Fresca.'], ['valquiria', 'E a empresa está no nome de um cachorro.'], ['eu', 'Um cachorro?'], ['valquiria', 'Um poodle. Pertence ao Vereador Palanque.']], fim: [['valquiria', 'Pontual e sem arranhões. Raro num atacante.'], ['valquiria', 'Siga o motorista do vereador. Dinheiro sempre passeia de carro.']] }
    ] },
  { id: 'c7', cap: 2, nome: 'Siga o poodle', quem: 'valquiria', onde: 'gabinete', k: .006,
    tel: [['valquiria', 'O motorista do Palanque sai do gabinete daqui a pouco com o poodle e uma mala.'], ['valquiria', 'Siga de longe. Se ele te vir, finja que é fã.'], ['eu', 'Normalmente é o contrário.']],
    ets: [
      { t: 'veiculo', qualquer: 1, tipo: 'popular', cor: '#8f949a', txt: 'Entre num veículo (F)' },
      { t: 'seguir', de: 'gabinete', por: ['q:4,6', 'q:3,3', 'deposito'], tipo: 'sedan', cor: '#1b2a4a', txt: 'Siga o carro do vereador sem ser visto', falas: [['valquiria', 'Nem muito perto, nem muito longe. Como um bom contrato.']] },
      { t: 'foto', a: 'deposito', txt: 'Desça e fotografe o depósito (E)', falas: [['eu', 'Um depósito cheio de coletes cinza... e uma casinha de cachorro de mármore.']], fim: [['valquiria', 'Mande a foto só para mim. Não poste. Eu disse NÃO POSTE, {nome}.']] }
    ] },
  { id: 'c8', cap: 2, nome: 'Foto que vale mil', quem: 'kiko', onde: 'tv', k: .006, fama: .3,
    tel: [['kiko', 'Kiko Flash, o repórter que chega antes da notícia! Ouvi dizer que você tem uma foto boa.'], ['eu', 'Quem te disse?'], ['kiko', 'Você postou, querido. Por onze segundos.']],
    ets: [
      { t: 'falar', a: 'tv', quem: 'kiko', txt: 'Encontre o Kiko Flash', dito: [['kiko', 'Essa foto é ouro. Mas preciso de mais: nota fiscal, recibo, selfie com a mala.'], ['kiko', 'O lixo do gabinete sai hoje. Jornalismo é isso: glamour.']] },
      { t: 'pegar', a: 'gabinete', n: 4, raio: 26, ico: '📄', nome: 'os papéis do gabinete', txt: 'Junte os papéis jogados perto do gabinete' },
      { t: 'veiculo', qualquer: 1, tipo: 'scooter', cor: '#c23f8a', txt: 'Entre num veículo (F)' },
      { t: 'fugir', n: 2, tipo: 'suv', cor: '#3a4048', txt: 'Os Zeladores te viram: despiste!', falas: [['kiko', 'Vieram dois carros! Sorria, estou gravando!']] },
      { t: 'entregar', a: 'tv', txt: 'Leve os papéis para o Kiko', fim: [['kiko', 'Um recibo: "uma sombra, uma água fresca, três coletes". Esse povo guarda recibo de crime!']] }
    ], manchete: 'Kiko Flash promete bomba: "Tem poodle nessa história"' },
  { id: 'c9', cap: 2, nome: 'Pelada valendo o campo', quem: 'tuca', onde: 'campinho', k: .005, rep: 4, moral: 3,
    tel: [['tuca', 'Oi, é a Tuca. Peguei o celular da minha avó.'], ['tuca', 'O pessoal do colete apostou: se a gente ganhar nos pênaltis, eles somem por uma semana.'], ['eu', 'E se perder?'], ['tuca', 'Eu não pensei nessa parte. Eu não perco.']],
    ets: [
      { t: 'falar', a: 'campinho', quem: 'tuca', txt: 'Fale com a Tuca no campinho', dito: [['tuca', 'Eu bato os meus, você bate os seus. Sem cavadinha, hein?'], ['eu', 'Nem uma?'], ['tuca', 'NEM UMA.']] },
      { t: 'chute', a: 'campinho', n: 5, erros: 4, vel: 1.15, txt: 'Decisão por pênaltis: acerte 5 (E)', fim: [['tuca', 'GANHAMOS! Eu falei! Eu não perco!'], ['tranca', 'Uma semana, então. Eu sou homem de palavra. São só poucas palavras.']] },
      { t: 'derrotar', a: 'campinho', n: 3, tipo: 'zelador', vida: 60, txt: 'Alguns não aceitaram a derrota: resolva', falas: [['tranca', 'Eu cumpro a aposta. Já os rapazes não apostaram nada.']] }
    ], manchete: 'Pênaltis no campinho terminam com festa da criançada' },
  { id: 'c10', cap: 2, nome: 'Proposta indecente', quem: 'tranca', onde: 'balada:0', k: .004,
    tel: [['tranca', 'Aqui é o Tranca. Vamos conversar como adultos. Tem uma mesa no camarote com o seu nome.'], ['eu', 'E o seu nome está em quê?'], ['tranca', 'Em nada. Por isso ainda estou solto.']],
    ets: [
      { t: 'falar', a: 'balada:0', quem: 'tranca', txt: 'Encontre o Major Tranca na boate', dito: [['tranca', 'O campinho vira estacionamento com ou sem você. Com você, vira mais rápido e com sua foto no portão.'], ['tranca', 'Você ganha uma parte. Boa. Todo mês. E ninguém mais risca o seu carro.']] },
      { t: 'escolha', id: 'tranca', txt: 'O que você responde ao Major Tranca?', ops: [
        { v: 'nao', ico: '✊', txt: 'Recusar: "O campinho não está à venda"', moral: 15, falas: [['eu', 'Fica com o camarote. Eu fico com o campinho.'], ['tranca', 'Bonito. Vou mandar bordar na sua chuteira.']] },
        { v: 'sim', ico: '🤝', txt: 'Aceitar: "De quanto a gente está falando?"', moral: -20, k: .006, falas: [['tranca', 'Homem inteligente. Esse é o adiantamento.'], ['eu', 'Só negócio, Major.'], ['tranca', 'É o que todo mundo diz na primeira vez.']] }] },
      { t: 'fugir', n: 2, tipo: 'suv', cor: '#3a4048', se: { tranca: 'nao' }, carro: 1, txt: 'Saia daí: despiste os Zeladores', falas: [['tranca', 'Rapazes, acompanhem o craque até a saída. A saída da cidade.']] },
      { t: 'ir', a: 'casa', se: { tranca: 'sim' }, txt: 'Volte para casa sem chamar atenção', fim: [['biel', 'Primo... de onde veio esse envelope?'], ['eu', 'Patrocínio.'], ['biel', 'Até eu fiquei sem graça agora.']] }
    ] },
  // ===== capítulo 3: dois caminhos =====
  { id: 'c11b', cap: 3, se: { tranca: 'nao' }, nome: 'A delegada', quem: 'jussara', onde: 'delegacia', k: .006, moral: 5,
    tel: [['jussara', 'Delegada Jussara Reis. Relaxe, desta vez não é multa.'], ['eu', 'Desta vez?'], ['jussara', 'Eu tenho uma gaveta só sua. Venha à delegacia. Precisamos falar do Tranca.']],
    ets: [
      { t: 'falar', a: 'delegacia', quem: 'jussara', txt: 'Fale com a Delegada Jussara', dito: [['jussara', 'Três investigações, três arquivos que sumiram. Alguém daqui avisa o Tranca.'], ['jussara', 'Hoje um carro dele leva o livro de cobranças. Se eu mandar viatura, ele fica sabendo antes.'], ['eu', 'E um jogador de futebol dirigindo mal ninguém estranha.'], ['jussara', 'Exatamente.']] },
      { t: 'veiculo', tipo: 'sedan', cor: '#2a2f38', em: 'delegacia', txt: 'Entre no carro sem placa da delegada (F)' },
      { t: 'perseguir', de: 'q:5,2', tipo: 'suv', cor: '#3a4048', txt: 'Alcance o carro dos Zeladores e encoste nele', falas: [['jussara', 'Ali! Cole nele até ele desistir. Ele vai desistir. Eles não ganham hora extra.']] },
      { t: 'pegar', a: 'aqui', n: 1, raio: 7, ico: '📒', nome: 'o livro de cobranças', txt: 'Desça e pegue o livro de cobranças' },
      { t: 'entregar', a: 'delegacia', txt: 'Leve o livro à delegacia', fim: [['jussara', '"Sombra de árvore: 20. Uso de calçada: 15. Bom dia do Major: 5." Ele cobra pelo bom dia!'], ['eu', 'E o bom dia nem é bom.']] }
    ], manchete: 'Livro misterioso chega à delegacia: moradores pagavam até pela sombra' },
  { id: 'c11m', cap: 3, se: { tranca: 'sim' }, nome: 'Cobrança amigável', quem: 'tranca', onde: 'deposito', k: .009, moral: -6,
    tel: [['tranca', 'Sócio! Hora de sujar a chuteira. Três comerciantes esqueceram de pagar a zeladoria.'], ['eu', 'Zeladoria de quê?'], ['tranca', 'Da vitrine deles. Vitrine é uma coisa tão frágil...']],
    ets: [
      { t: 'veiculo', tipo: 'suv', cor: '#3a4048', em: 'deposito', txt: 'Pegue o carro dos Zeladores (F)' },
      { t: 'ir', a: 'q:3,6', para: 1, txt: 'Primeira cobrança: vá até o mercadinho', fim: [['eu', 'Boa tarde. Vim falar da... zeladoria.'], ['biel', 'Primo, o moço te deu o dinheiro e pediu autógrafo. Isso é a coisa mais triste que eu já vi.']] },
      { t: 'ir', a: 'q:4,8', para: 1, txt: 'Segunda cobrança: a barbearia', fim: [['eu', 'O barbeiro me deu um desconto e um olhar que eu não esqueço.']] },
      { t: 'derrotar', a: 'q:6,7', n: 3, tipo: 'ladrao', vida: 55, txt: 'Terceira cobrança: outros cobradores chegaram antes', falas: [['tranca', 'Tem concorrência. Mostre que o mercado já tem dono.']] },
      { t: 'entregar', a: 'deposito', txt: 'Volte ao depósito com o dinheiro', fim: [['tranca', 'Viu? Ninguém se machucou. Só a consciência, e essa não tem plano de saúde.']] }
    ], manchete: 'Comerciantes reclamam de "taxa da vitrine" e evitam dizer nomes' },
  { id: 'c12', cap: 3, nome: 'Noite de gala na boate', quem: 'kiko', onde: 'balada:1', k: .007, fama: .3,
    tel: [['kiko', 'Tenho tudo gravado num pen drive em forma de abacaxi. Sou organizado e tropical.'], ['kiko', 'Só que me acharam na boate. Vem AGORA. E traz um casaco, estou de lantejoula.']],
    ets: [
      { t: 'ir', a: 'balada:1', txt: 'Vá até a boate onde o Kiko está' },
      { t: 'proteger', a: 'balada:1', seg: 45, n: 5, quem: 'kiko', tipo: 'zelador', vida: 50, txt: 'Proteja o Kiko até a carona chegar', falas: [['kiko', 'São muitos! E nenhum sabe se vestir!'], ['kiko', 'Segura aí que a minha carona está a duas quadras!']] },
      { t: 'veiculo', qualquer: 1, tipo: 'conversivel', cor: '#c23f8a', txt: 'Leve o Kiko: entre num veículo (F)', leva: 'kiko' },
      { t: 'entregar', a: 'tv', folga: 1.5, txt: 'Leve o Kiko em segurança até a TV', falas: [['kiko', 'Você dirige como joga: bonito e pelo meio.']], fim: [['kiko', 'O abacaxi está seguro. A minha lantejoula, nem tanto.']] }
    ] },
  { id: 'c13b', cap: 3, se: { tranca: 'nao' }, nome: 'Comboio', quem: 'jussara', onde: 'delegacia', k: .008, moral: 5,
    tel: [['jussara', 'O Tranca vai tirar as máquinas do depósito hoje. Tratores. Para derrubar as traves.'], ['eu', 'As traves? Eu pintei aquelas traves!'], ['jussara', 'Então o assunto é pessoal. Venha.']],
    ets: [
      { t: 'veiculo', tipo: 'viatura', cor: '#f4f6f8', em: 'delegacia', txt: 'Entre na viatura reserva (F)', falas: [['jussara', 'Pode ligar a sirene. Não pode tirar selfie com a sirene.']] },
      { t: 'perseguir', de: 'q:2,4', tipo: 'caminhao', cor: '#5a5f66', vel: 15, txt: 'Pare o caminhão das máquinas' },
      { t: 'derrotar', a: 'aqui', n: 3, tipo: 'zelador', vida: 60, txt: 'Renda os homens do caminhão' },
      { t: 'ir', a: 'delegacia', txt: 'Volte à delegacia', fim: [['jussara', 'Um trator, dois tratores... e um carrinho de pipoca. O que é isso?'], ['eu', 'Prova do crime. Deixa que eu analiso a pipoca.']] }
    ], manchete: 'Tratores apreendidos a caminho do campinho' },
  { id: 'c13m', cap: 3, se: { tranca: 'sim' }, nome: 'Frete noturno', quem: 'tranca', onde: 'deposito', k: .011, moral: -6,
    tel: [['tranca', 'Preciso de um motorista que ninguém pare. Você assina a blitz e vai embora.'], ['eu', 'O que tem no caminhão?'], ['tranca', 'Progresso. Pesado, amarelo e barulhento.']],
    ets: [
      { t: 'veiculo', tipo: 'caminhao', cor: '#5a5f66', em: 'deposito', txt: 'Pegue o caminhão do Tranca (F)' },
      { t: 'entregar', a: 'q:4,10', cuid: 1, folga: 1.7, txt: 'Leve as máquinas para perto do campinho sem bater', falas: [['eu', 'São tratores. Vão derrubar as traves que eu pintei.'], ['biel', 'Dá tempo de errar o caminho, primo. Eu erro todo dia, é fácil.']] },
      { t: 'fugir', n: 2, tipo: 'viatura', cor: '#f4f6f8', estrelas: 2, txt: 'A polícia apareceu: suma!', falas: [['jussara', 'Encoste o caminhão! ...{nome}? Eu tinha uma figurinha sua!']] },
      { t: 'ir', a: 'casa', txt: 'Volte para casa', fim: [['tranca', 'Serviço limpo. Você nasceu para isso, sócio.'], ['eu', 'Eu nasci no {comu}.']] }
    ], manchete: 'Tratores aparecem perto do campinho; ninguém viu quem dirigia' },
  { id: 'c14', cap: 3, nome: 'O rei do racha', quem: 'pipoca', onde: 'q:7,8', k: .008, fama: .2,
    tel: [['pipoca', 'E aí, boleiro! Pipoca, rei das ruas. Quer saber onde o vereador esconde o cofre?'], ['pipoca', 'Eu conto. Se você ganhar de mim. Se perder, conta para todo mundo que eu dirijo melhor.']],
    ets: [
      { t: 'falar', a: 'q:7,8', quem: 'pipoca', txt: 'Encontre o Pipoca', dito: [['pipoca', 'Regra número um: quem bate, chora. Regra número dois: eu nunca choro.'], ['eu', 'Eu já bati pênalti com setenta mil vaiando.'], ['pipoca', 'Aqui só vaia a minha mãe. É pior.']] },
      { t: 'veiculo', qualquer: 1, tipo: 'esportivo', cor: '#e8202a', txt: 'Entre num veículo rápido (F)' },
      { t: 'corrida', por: ['q:7,8', 'q:7,4', 'q:4,4', 'q:4,7', 'q:6,9', 'q:8,9'], n: 2, tipo: 'esportivo', cor: '#f2c230', txt: 'Vença o racha do Pipoca', fim: [['pipoca', 'Perdi. Mas foi por um triz. Um triz e uns duzentos metros.'], ['pipoca', 'O cofre está no gabinete, atrás do quadro do poodle.']] }
    ] },
  { id: 'c15', cap: 3, nome: 'Biel sumiu', quem: 'nair', onde: 'casa', k: .008, rep: 2,
    tel: [['nair', 'Meu filho, o Biel não apareceu para o almoço.'], ['eu', 'O Biel? Não apareceu para COMER?'], ['nair', 'É grave. Eu fiz feijoada.']],
    ets: [
      { t: 'falar', a: 'ferro', quem: 'ferrugem', txt: 'Pergunte ao Seu Ferrugem', dito: [['ferrugem', 'Vi o Biel entrar num carro cinza. Ele estava reclamando do banco. Então está vivo.'], ['ferrugem', 'O carro foi para o lado da Vila Aurora.']] },
      { t: 'derrotar', a: 'com:1', n: 4, tipo: 'zelador', vida: 60, txt: 'Liberte o Biel na Vila Aurora', falas: [['biel', 'PRIMO! Eles não têm nem café! Que sequestro é esse?']] },
      { t: 'falar', a: 'com:1', quem: 'biel', txt: 'Solte o Biel', dito: [['biel', 'Eles queriam saber das provas. Eu enrolei os caras por seis horas.'], ['eu', 'Com o quê?'], ['biel', 'Contei a história do meu carro. Nem cheguei na metade.']] },
      { t: 'veiculo', qualquer: 1, tipo: 'picape', cor: '#6b1f2a', txt: 'Entre num veículo com o Biel (F)', leva: 'biel' },
      { t: 'fugir', n: 3, tipo: 'suv', cor: '#3a4048', txt: 'Fuja com o Biel' },
      { t: 'entregar', a: 'comunidade', txt: 'Leve o Biel para a feijoada', fim: [['nair', 'Biel Rolo! Lava essa mão e senta.'], ['biel', 'Primo, valeu. De verdade. Não vou nem pedir dinheiro hoje.']] }
    ] },
  // ===== capítulo 4 =====
  { id: 'c16', cap: 4, nome: 'Barricada de abraços', quem: 'nair', onde: 'campinho', k: .008, rep: 5, moral: 6, fama: .2,
    tel: [['nair', 'Estão vindo derrubar o campinho hoje! O povo desceu todo. Fizemos uma roda em volta da trave.'], ['eu', 'Segura aí, Dona Nair. Estou indo.'], ['nair', 'Vem com fome que tem bolo.']],
    ets: [
      { t: 'ir', a: 'campinho', folga: 2.2, txt: 'Chegue ao campinho a tempo' },
      { t: 'proteger', a: 'campinho', seg: 60, n: 8, quem: 'nair', tipo: 'zelador', vida: 55, txt: 'Segure o campinho até a TV chegar', falas: [['nair', 'Daqui não saio! Traz mais uma cadeira, Tuca!'], ['kiko', 'Um minuto e entramos AO VIVO! Aguentem!']] },
      { t: 'chute', a: 'campinho', n: 3, erros: 4, vel: 1.1, txt: 'Ao vivo: chute as bolas para a torcida (E)', falas: [['kiko', 'Estamos no ar! {nome}, faz alguma coisa bonita!']], fim: [['tranca', 'Hoje tem câmera. Amanhã câmera quebra.']] }
    ], manchete: 'Ao vivo: comunidade abraça o campinho e para as máquinas' },
  { id: 'c17', cap: 4, nome: 'O quadro do poodle', quem: 'biel', onde: 'gabinete', k: .009,
    tel: [['biel', 'Primo, bolei um plano perfeito para abrir o cofre do vereador.'], ['eu', 'Qual é o plano?'], ['biel', 'Você abre. Eu fico no carro e torço.']],
    ets: [
      { t: 'chute', a: 'gabinete', n: 4, erros: 3, vel: 1.25, nome: 'a senha do cofre', txt: 'Abra o cofre: acerte os 4 números (E)', falas: [['biel', 'Tenta o aniversário do poodle! Dizem que teve até bufê.']], fim: [['eu', 'Abriu. Escritura falsa, dinheiro e... um troféu de "melhor dono de poodle".']] },
      { t: 'veiculo', qualquer: 1, tipo: 'moto', cor: '#f2c230', txt: 'Entre num veículo (F)' },
      { t: 'fugir', n: 3, tipo: 'viatura', cor: '#f4f6f8', estrelas: 2, txt: 'O alarme tocou: fuja!', falas: [['biel', 'Eu não falei que tinha alarme? Eu ia falar.']] },
      { t: 'ir', a: 'ferro', txt: 'Esconda os papéis no ferro-velho', fim: [['ferrugem', 'Aqui ninguém acha nada. Nem eu.']] }
    ] },
  { id: 'c18', cap: 4, nome: 'Escolha de capitão', quem: 'valquiria', onde: 'escritorio', k: .004,
    tel: [['valquiria', 'Você tem a escritura, o recibo e o abacaxi. Sabe o que isso significa?'], ['eu', 'Que eu preciso de uma gaveta maior?'], ['valquiria', 'Que você manda no jogo. Venha decidir como ele termina.']],
    ets: [
      { t: 'falar', a: 'escritorio', quem: 'valquiria', txt: 'Fale com a Valquíria', dito: [['valquiria', 'Entregue à delegada e o vereador cai. Limpo, demorado e sem um centavo.'], ['valquiria', 'Ou mostre a pasta ao vereador e ele paga. Rápido, sujo e muito bem pago.']] },
      { t: 'escolha', id: 'prova', txt: 'O que fazer com as provas?', ops: [
        { v: 'entregar', ico: '⚖️', txt: 'Entregar tudo à Delegada Jussara', moral: 18, falas: [['eu', 'Capitão que se vende perde a faixa.'], ['valquiria', 'Uma decisão péssima para os negócios. Estou quase emocionada.']] },
        { v: 'vender', ico: '💰', txt: 'Vender o silêncio ao vereador', moral: -22, k: .012, falas: [['plinio', 'Meu jovem! Quanto custa a amizade de um craque?'], ['eu', 'Mais do que o senhor gastou com o poodle.'], ['plinio', 'Nossa. Isso é MUITO.']] }] },
      { t: 'ir', a: 'delegacia', se: { prova: 'entregar' }, txt: 'Leve as provas à delegacia', fim: [['jussara', 'Com isto eu peço a prisão do Tranca. Com isto e com um café bem forte.']] },
      { t: 'ir', a: 'gabinete', se: { prova: 'vender' }, txt: 'Leve a pasta ao gabinete', fim: [['plinio', 'Um prazer fazer política com você.'], ['kiko', 'Eu vi você entrar aí, {nome}. Eu vi. E não vou nem publicar. Estou triste demais.']] }
    ] },
  { id: 'c19b', cap: 4, se: { prova: 'entregar' }, nome: 'Operação Apito Final', quem: 'jussara', onde: 'delegacia', k: .01, moral: 6, fama: .3,
    tel: [['jussara', 'Saiu o mandado. Hoje a gente fecha o depósito do Tranca.'], ['eu', 'E eu?'], ['jussara', 'Você conhece o lugar. E o pessoal corre mais quando você está olhando.']],
    ets: [
      { t: 'veiculo', tipo: 'viatura', cor: '#f4f6f8', em: 'delegacia', txt: 'Entre na viatura (F)' },
      { t: 'derrotar', a: 'deposito', n: 5, tipo: 'zelador', vida: 60, txt: 'Tome o depósito dos Zeladores', falas: [['jussara', 'Polícia! Todo mundo com a mão na cabeça! Na própria cabeça, Osvaldo!']] },
      { t: 'pegar', a: 'deposito', n: 4, raio: 16, ico: '📦', nome: 'as caixas de provas', txt: 'Recolha as caixas de provas' },
      { t: 'apagar', a: 'deposito', n: 3, txt: 'Tentaram queimar tudo: apague o fogo (segure E)', falas: [['jussara', 'Estão queimando os papéis! Usa o extintor da viatura!']], fim: [['jussara', 'Salvamos quase tudo. O Tranca escapou pelos fundos, mas agora é procurado.']] }
    ], manchete: 'Operação Apito Final fecha depósito dos Zeladores' },
  { id: 'c19m', cap: 4, se: { prova: 'vender' }, nome: 'Queima de arquivo', quem: 'plinio', onde: 'gabinete', k: .013, moral: -8,
    tel: [['plinio', 'Meu craque! A delegada guardou cópias. Cópias! Que falta de confiança.'], ['plinio', 'São três caixas. Você busca, eu esqueço, o poodle agradece.']],
    ets: [
      { t: 'pegar', a: 'delegacia', n: 3, raio: 18, ico: '📦', nome: 'as caixas da delegacia', txt: 'Pegue as três caixas perto da delegacia' },
      { t: 'veiculo', qualquer: 1, tipo: 'sedan', cor: '#1b1b1f', txt: 'Entre num veículo (F)' },
      { t: 'fugir', n: 3, tipo: 'viatura', cor: '#f4f6f8', estrelas: 3, txt: 'Fuja da polícia com as caixas', falas: [['jussara', 'Eu esperava isso de muita gente, {nome}. De você, não.']] },
      { t: 'entregar', a: 'cais', txt: 'Leve as caixas para longe da cidade', fim: [['biel', 'Primo, eu sou enrolado. Mas isso aqui não é rolo. Isso aqui é feio.'], ['eu', '...Eu sei, Biel.']] }
    ], manchete: 'Somem caixas de provas; delegada fala em "decepção"' },
  { id: 'c20', cap: 4, nome: 'A última trena', quem: 'ferrugem', onde: 'oficina', k: .009, rep: 2,
    tel: [['ferrugem', 'O Tranca mandou uma escavadeira para o campinho, na calada da noite.'], ['eu', 'Dá para parar uma escavadeira?'], ['ferrugem', 'Com o meu guincho e a sua teimosia, dá.']],
    ets: [
      { t: 'veiculo', tipo: 'guincho', cor: '#f2b21b', em: 'oficina', txt: 'Pegue o guincho (F)' },
      { t: 'engatar', em: 'q:5,10', tipo: 'caminhao', cor: '#e0a020', folga: 2.1, txt: 'Alcance a escavadeira e engate (E)' },
      { t: 'fugir', n: 2, tipo: 'suv', cor: '#3a4048', txt: 'Fuja rebocando a escavadeira', falas: [['ferrugem', 'Estão vindo buscar! Não solta que esse gancho é de família!']] },
      { t: 'entregar', a: 'ferro', txt: 'Leve a escavadeira ao ferro-velho', fim: [['ferrugem', 'Vou desmontar e vender de volta para eles. Peça por peça. Com nota.']] }
    ] },
  // ===== capítulo 5 =====
  { id: 'c21', cap: 5, nome: 'Tranca na rua', quem: 'jussara', onde: 'q:6,5', k: .012, fama: .3,
    tel: [['jussara', 'O Tranca está fugindo da cidade com a escritura original.'], ['eu', 'Achei que você não falava mais comigo.'], ['jussara', 'Hoje eu falo com quem dirige rápido. Vá!']],
    ets: [
      { t: 'veiculo', qualquer: 1, tipo: 'superbike', cor: '#d8231e', txt: 'Entre num veículo rápido (F)' },
      { t: 'perseguir', de: 'q:4,5', tipo: 'suv', cor: '#14161a', vel: 19, forca: 1.4, txt: 'Alcance o carro do Major Tranca', falas: [['tranca', 'Larga do meu para-choque, moleque!'], ['eu', 'Devolve o campinho que eu largo!']] },
      { t: 'derrotar', a: 'aqui', n: 2, tipo: 'zelador', vida: 60, chefe: 'tranca', txt: 'Vença o Major Tranca e os últimos Zeladores', falas: [['tranca', 'Eu cuidava deste bairro antes de você aprender a dar chapéu!']] },
      { t: 'pegar', a: 'aqui', n: 1, raio: 6, ico: '📜', nome: 'a escritura', txt: 'Pegue a escritura do campinho', fim: [['tranca', 'Está bem... está bem. Mas o bom dia ainda é cinco reais.']] }
    ], manchete: 'Major Tranca é preso depois de perseguição pelo centro' },
  { id: 'c22', cap: 5, nome: 'De quem é o campinho?', quem: 'nair', onde: 'campinho', k: .01, fama: .5,
    tel: [['nair', 'Meu filho, está todo mundo no campinho. Vem com esse papel na mão.'], ['nair', 'E vem com a consciência também, que papel sozinho não vale nada.']],
    ets: [
      { t: 'falar', a: 'campinho', quem: 'nair', txt: 'Leve a escritura ao campinho', dito: [['nair', 'É a escritura. Quem assina embaixo é o dono. Pode ser o povo. Pode ser você.'], ['tuca', 'Você vai assinar o quê?']] },
      { t: 'escolha', id: 'final', txt: 'Quem assina a escritura do campinho?', ops: [
        { v: 'povo', ico: '💛', txt: 'O povo: passar o campinho para a comunidade, para sempre', moral: 25, falas: [['eu', 'Assina a Dona Nair. Assina a Tuca. Assina todo mundo.'], ['nair', 'Vou precisar de um papel maior.']] },
        { v: 'eu', ico: '🗝️', txt: 'Eu: fazer o estacionamento e ficar com o lucro', moral: -30, k: .03, falas: [['eu', 'É só um terreno, Dona Nair.'], ['nair', 'Foi num "só um terreno" que você aprendeu a jogar, meu filho.']] }] },
      { t: 'chute', a: 'campinho', se: { final: 'povo' }, n: 5, erros: 4, vel: 1.2, txt: 'Inaugure o campinho novo: acerte 5 chutes (E)', falas: [['tuca', 'Vale tudo! Até cavadinha!']], fim: [['tuca', 'Foi gol. Foi gol e foi feio, mas foi gol.'], ['biel', 'Primo, estou chorando. É a fumaça do churrasco. É.']] },
      { t: 'ir', a: 'casa', se: { final: 'eu' }, txt: 'Volte para casa', falas: [['tuca', 'Tchau, {nome}.'], ['eu', 'Ela não pediu nem autógrafo.']], fim: [['biel', 'O estacionamento abriu, primo. Dez vagas. Nove vazias.'], ['biel', 'Se quiser conversar, eu ainda atendo. A cobrar.']] }
    ] },
  { id: 'c23b', cap: 5, se: { final: 'povo' }, nome: 'Churrasco na laje', quem: 'biel', onde: 'comunidade', k: .015, rep: 10, moral: 5, fama: .6, ultima: 1,
    tel: [['biel', 'Primo! Churrasco na laje da Dona Nair. Eu levo a carne!'], ['eu', 'Você pagou a carne?'], ['biel', 'Você passa na praça e pega. Já está paga. Por você.']],
    ets: [
      { t: 'pegar', a: 'praca', n: 3, raio: 18, ico: '🥩', nome: 'a carne do churrasco', txt: 'Pegue a carne na praça' },
      { t: 'ir', a: 'comunidade', folga: 2.6, txt: 'Leve a carne antes que o carvão apague' },
      { t: 'falar', a: 'comunidade', quem: 'nair', txt: 'Sente para comer com a Dona Nair', dito: [['nair', 'Batizamos o campinho com o seu nome.'], ['eu', 'Não precisava, Dona Nair.'], ['nair', 'Eu sei. Por isso mesmo.'], ['ferrugem', 'Fiz as traves novas. Com ferro de escavadeira.'], ['jussara', 'Eu não ouvi isso. Passa a farofa.']] }
    ], manchete: 'Campinho ganha nome de {nome}: "Aqui ninguém vende sombra"' },
  { id: 'c23m', cap: 5, se: { final: 'eu' }, nome: 'O segundo tempo', quem: 'tuca', onde: 'q:5,10', k: .008, rep: 6, moral: 30, fama: .2, ultima: 1,
    tel: [['tuca', 'Oi. É a Tuca. A gente está jogando na rua agora.'], ['tuca', 'A bola foi parar embaixo de um caminhão ontem. Só estou avisando.'], ['eu', '...Tuca, me espera aí.']],
    ets: [
      { t: 'falar', a: 'q:5,10', quem: 'tuca', txt: 'Encontre a Tuca', dito: [['tuca', 'O estacionamento está vazio. Ninguém quer parar lá.'], ['eu', 'Eu errei, Tuca. Errei feio. Errei de canela.'], ['tuca', 'Dá para virar. Ainda tem segundo tempo.']] },
      { t: 'derrotar', a: 'campinho', n: 4, tipo: 'zelador', vida: 60, txt: 'Mande embora os últimos cobradores do estacionamento', falas: [['eu', 'Acabou, pessoal. O estacionamento fechou.']] },
      { t: 'pegar', a: 'campinho', n: 5, raio: 20, ico: '🚧', nome: 'os cones do estacionamento', txt: 'Tire os cones do campinho' },
      { t: 'chute', a: 'campinho', n: 3, erros: 4, txt: 'O primeiro chute do campinho de volta: acerte 3 (E)', fim: [['nair', 'Demorou, meu filho. Mas chegou.'], ['tuca', 'Eu disse que dava para virar.'], ['biel', 'Virada histórica! Quem paga o açaí?']] }
    ], manchete: '{nome} devolve o campinho: "Precisei perder para aprender"' }
];
const FINAIS = {
  povo: { ico: '🏆', nome: 'Campeão do povo', txt: 'O campinho é da comunidade, para sempre. E tem o seu nome no portão.' },
  virada: { ico: '🔁', nome: 'Virada no segundo tempo', txt: 'Você perdeu o rumo, voltou atrás e devolveu o campinho. O bairro perdoou. A Tuca, quase.' }
};

// ---------- bicos sem fim ----------
const BICOS = {
  app: { ico: '📲', nome: 'Motorista de aplicativo', txt: 'Passageiros com histórias, paradas no caminho e nota no final', onde: 'q:5,7', k: .0009, ets: [[
      { t: 'veiculo', qualquer: 1, tipo: 'popular', cor: '#e8e8e8', txt: 'Entre num carro (F)' }, { t: 'ir', a: 's:70-190', para: 1, folga: 2.2, txt: 'Busque {pas}', pessoa: 1 }, { t: 'entregar', a: 's:220-520', folga: 1.45, cuid: 1, txt: 'Leve {pas} ao destino', papo: 1 }], [
      { t: 'veiculo', qualquer: 1, tipo: 'popular', cor: '#e8e8e8', txt: 'Entre num carro (F)' }, { t: 'ir', a: 's:70-190', para: 1, folga: 2.2, txt: 'Busque {pas}', pessoa: 1 }, { t: 'entregar', a: 's:120-260', folga: 1.6, txt: 'Parada rápida: {pas} esqueceu uma coisa', papo: 1 }, { t: 'esperar', seg: 5, txt: 'Espere um instante' }, { t: 'entregar', a: 's:160-380', folga: 1.4, cuid: 1, txt: 'Agora sim: leve {pas} ao destino' }]] },
  moto: { ico: '🛵', nome: 'Entregador de moto', txt: 'Três entregas na mesma viagem, antes que a pizza esfrie', onde: 'q:3,8', k: .0011, ets: [[
      { t: 'veiculo', tipo: 'scooter', cor: '#ff7a1a', em: 'q:3,8', txt: 'Suba na moto da pizzaria (F)' }, { t: 'entregar', a: 's:90-220', folga: 1.5, txt: 'Primeira entrega' }, { t: 'entregar', a: 's:110-260', folga: 1.4, txt: 'Segunda entrega' }, { t: 'entregar', a: 's:130-300', folga: 1.35, txt: 'Última entrega: a pizza está esfriando!' }]] },
  ambulancia: { ico: '🚑', nome: 'Ambulância', txt: 'Busque o paciente e chegue ao hospital com cuidado e depressa', onde: 'hospital', k: .0014, moral: 1, ets: [[
      { t: 'veiculo', tipo: 'ambulancia', cor: '#f4f6f8', em: 'hospital', txt: 'Entre na ambulância (F)' }, { t: 'ir', a: 's:160-360', para: 1, folga: 1.4, txt: 'Chegue ao paciente', pessoa: 1 }, { t: 'entregar', a: 'hospital', cuid: 1, folga: 1.35, txt: 'Leve o paciente ao hospital sem bater' }]] },
  bombeiro: { ico: '🚒', nome: 'Bombeiro', txt: 'Chegue rápido e apague o fogo antes que se espalhe', onde: 'q:5,3', k: .0016, moral: 1, ets: [[
      { t: 'veiculo', tipo: 'bombeiro', cor: '#d3222a', em: 'q:5,3', txt: 'Entre no caminhão dos bombeiros (F)' }, { t: 'ir', a: 's:180-400', para: 1, folga: 1.4, txt: 'Corra até o incêndio' }, { t: 'apagar', a: 'aqui', n: 4, tempo: 75, txt: 'Desça e apague os focos (segure E)' }]] },
  vigilante: { ico: '🚔', nome: 'Vigilante', txt: 'Pegue a viatura e pare os carros suspeitos', onde: 'delegacia', k: .0018, moral: 1, ets: [[
      { t: 'veiculo', tipo: 'viatura', cor: '#f4f6f8', em: 'delegacia', txt: 'Entre na viatura (F)' }, { t: 'perseguir', de: 's:120-240', tipo: 'sedan', cor: '#6b1f2a', txt: 'Alcance e pare o carro suspeito' }, { t: 'derrotar', a: 'aqui', n: 1, tipo: 'ladrao', vida: 50, txt: 'Renda o suspeito' }]] },
  caminhao: { ico: '🚛', nome: 'Caminhoneiro', txt: 'Carga pesada pela estrada, até outra cidade quando houver', onde: 'q:0,6', k: .0022, ets: [[
      { t: 'veiculo', tipo: 'caminhao', cor: '#1f6fc4', em: 'q:0,6', txt: 'Entre no caminhão (F)' }, { t: 'entregar', a: 'via:0.06', cuid: 1, folga: 2, txt: 'Leve a carga até a entrada da estrada' }, { t: 'entregar', a: 'via:0.5', cuid: 1, folga: 1.8, txt: 'Siga pela via expressa' }, { t: 'entregar', a: 'aeroporto', cuid: 1, folga: 1.9, txt: 'Entregue a carga no aeroporto' }]],
    chegada: [{ t: 'veiculo', tipo: 'caminhao', cor: '#1f6fc4', txt: 'Volte para o caminhão (F)' }, { t: 'entregar', a: 's:220-480', cuid: 1, folga: 1.9, txt: 'Entregue a carga na cidade nova' }] },
  guincho: { ico: '🪝', nome: 'Guincho', txt: 'Reboque carros quebrados até a oficina do Seu Ferrugem', onde: 'oficina', k: .0014, ets: [[
      { t: 'veiculo', tipo: 'guincho', cor: '#f2b21b', em: 'oficina', txt: 'Entre no guincho (F)' }, { t: 'engatar', em: 's:140-340', tipo: 'popular', cor: '#8c3b1e', txt: 'Encoste no carro quebrado e engate (E)' }, { t: 'entregar', a: 'oficina', cuid: 1, folga: 1.9, txt: 'Reboque até a oficina sem bater' }]] },
  boate: { ico: '🕴️', nome: 'Segurança de boate', txt: 'Decida quem entra e segure a confusão na porta', onde: 'balada:2', k: .0013, ets: [[
      { t: 'ir', a: 'balada:2', txt: 'Assuma a porta da boate' }, { t: 'portaria', a: 'balada:2', txt: 'Cuide da fila' }, { t: 'derrotar', a: 'balada:2', n: 2, tipo: 'briguento', vida: 45, txt: 'Dois barrados voltaram bravos: resolva' }]] }
};
const PASSAGEIROS = [
  ['Dona Zuleica', 'Meu filho, vai devagar que eu tenho um bolo de três andares no colo.', 'O bolo chegou com dois andares, mas o senhor é simpático.'],
  ['o Nivaldo', 'Pode falar a verdade: técnico escuta a gente gritando lá da arquibancada?', 'Vou contar para todo mundo que andei com você. Ninguém vai acreditar.'],
  ['a Pérola', 'Estou indo terminar um namoro. Se eu chorar na volta, não repara.', 'Desisti de terminar. Ele fez pão de queijo.'],
  ['o Professor Hélio', 'Corrigi quarenta provas hoje. Trinta e nove disseram que a capital do país é o futebol.', 'Nota dez pela direção. A letra ainda não vi.'],
  ['a Marlene do 501', 'Você por acaso não tem um carregador, uma água, um travesseiro e silêncio?', 'Cinco estrelas. O travesseiro fica para a próxima.'],
  ['o Juninho Cavaco', 'Cuidado com o cavaquinho aí atrás. Ele é mais sensível que eu.', 'Vou fazer um samba com o seu nome. Rima com quê?'],
  ['a Doutora Íris', 'Plantão de 24 horas. Se eu dormir, me acorda só se for gol.', 'Dormi três semáforos. Melhor sono do mês.'],
  ['o Seu Clóvis', 'No meu tempo jogador vinha de ônibus. Agora o ônibus é que vem de jogador.', 'Bom motorista. Podia marcar mais, mas bom motorista.'],
  ['a Kátia Karaokê', 'Posso cantar? Já estou cantando.', 'Você é o primeiro que não pediu para eu descer no meio.'],
  ['o Wesley do Drone', 'Meu drone caiu num telhado. Depois em outro. Hoje é o terceiro telhado.', 'Achei! Está numa piscina.'],
  ['a Vovó Ruth', 'Meu neto disse que você é famoso. Você é o do tempo ou o da novela?', 'Vou rezar pelo seu joelho, meu bem.'],
  ['o Anselmo', 'Eu era goleiro. Tomei um gol seu em 2019 e nunca superei.', 'Ainda acho que foi impedimento. Mas obrigado pela carona.']
];
// a fila da boate: a regra da noite e quem aparece (ok = pode entrar)
const REGRAS_PORTA = [
  { id: 'chinelo', txt: 'Hoje não entra ninguém de chinelo.' }, { id: 'lista', txt: 'Hoje só entra quem está na lista.' }, { id: 'camisa', txt: 'Hoje não entra camisa de time.' }, { id: 'bicho', txt: 'Hoje não entra bicho de estimação.' }
];
const FILA = [
  ['Um rapaz de terno e sapato novo. "Meu nome está na lista!" E está mesmo.', ''], ['Uma moça de vestido verde, com o nome na lista e muita pressa.', ''], ['Um senhor de smoking, nome na lista, cheirando a naftalina.', ''], ['Um casal elegante, na lista, brigando baixinho sobre onde estacionou.', ''], ['Uma turma de aniversário com chapéu de papel. Todos na lista.', ''],
  ['Um homem de paletó, gravata e... chinelo. Ele torce para você não olhar para baixo.', 'chinelo'], ['Uma moça de salto na mão e chinelo no pé: "O salto está aqui, ó!"', 'chinelo'], ['Um surfista de chinelo que jura estar na lista. Está. De chinelo.', 'chinelo'],
  ['Um rapaz que diz ser "primo do DJ". O DJ não tem primo.', 'lista'], ['Uma senhora procurando a missa. Não está na lista. Nem na rua certa.', 'lista'], ['Dois amigos que dizem se chamar "Lista". "Lista da Silva, ao seu dispor."', 'lista'],
  ['Um torcedor com a camisa do time por baixo do blazer. Dá para ver o escudo.', 'camisa'], ['Um grupo inteiro de camisa de time, cantando o hino errado.', 'camisa'], ['Um senhor com a camisa retrô mais bonita que você já viu. Mas é de time.', 'camisa'],
  ['Uma mulher com um papagaio no ombro. O papagaio está na lista.', 'bicho'], ['Um rapaz com um poodle de óculos escuros: "Ele é o meu segurança."', 'bicho'], ['Um homem com um volume se mexendo no casaco. O volume miou.', 'bicho']
];

// ---------- eventos de rua ----------
const EVENTOS = [
  { id: 'acidente', ico: '💥', nome: 'Batida na esquina', onde: 'rua', cena: 2, chama: 'Alguém ajuda aqui, por favor!', txt: 'Dois carros se bateram. Um motorista está sentado na calçada, tonto. O outro procura o retrovisor.',
    ops: [{ txt: '🚑 Levar o motorista ao hospital', ets: [{ t: 'veiculo', qualquer: 1, tipo: 'popular', cor: '#c9c9c9', txt: 'Entre num veículo (F)' }, { t: 'entregar', a: 'hospital', folga: 1.6, cuid: 1, txt: 'Leve o motorista ao hospital' }], k: .0012, moral: 5, rep: 1, fama: .1, noticia: '{nome} para o carro e leva ferido ao hospital' }, { txt: '📞 Só chamar o socorro', moral: 1, dito: 'O socorro está a caminho. O motorista agradeceu com o polegar.' }, { txt: '🚶 Não é comigo', moral: -3, noticia: 'Vídeo mostra {nome} passando direto por acidente' }] },
  { id: 'gato', ico: '🐱', nome: 'Gato na árvore', onde: 'calcada', chama: 'O Bigode subiu e não quer descer!', txt: 'Um gato gordo olha para todo mundo lá de cima da árvore. A dona segura uma lata de sardinha.',
    ops: [{ txt: '🐾 Subir e buscar o gato', ets: [{ t: 'chute', a: 'aqui', n: 3, erros: 3, nome: 'o equilíbrio', txt: 'Suba com cuidado: acerte 3 vezes (E)' }], k: .0004, moral: 3, rep: 1, noticia: '{nome} resgata gato e leva arranhão no autógrafo' }, { txt: '😼 Deixar o gato em paz', moral: -1, dito: 'O gato desceu sozinho assim que você virou as costas. Eles fazem isso.' }] },
  { id: 'quebrado', ico: '🔧', nome: 'Carro quebrado', onde: 'rua', cena: 1, chama: 'Morreu de novo! Tem um cabo aí?', txt: 'Um carro parado, capô aberto e uma família inteira dando palpite.',
    ops: [{ txt: '🔋 Ajudar a dar a partida', ets: [{ t: 'chute', a: 'aqui', n: 3, erros: 4, nome: 'a partida do motor', txt: 'Gire a chave na hora certa: 3 vezes (E)' }], k: .0005, moral: 3, rep: 1 }, { txt: '🛞 Buscar uma peça no ferro-velho', ets: [{ t: 'ir', a: 'ferro', folga: 2.4, txt: 'Busque a peça com o Seu Ferrugem' }, { t: 'ir', a: 'aqui', folga: 2.4, txt: 'Volte com a peça' }], k: .0014, moral: 4, rep: 1 }, { txt: '🙉 Fingir que está no telefone', moral: -2 }] },
  { id: 'racha', ico: '🏁', nome: 'Corrida clandestina', onde: 'rua', cena: 2, chama: 'E aí, boleiro! Encara ou tem medo?', txt: 'Dois carros roncando no sinal. O motorista do carro amarelo aponta para você.',
    ops: [{ txt: '🏎️ Encarar a corrida', ets: [{ t: 'veiculo', qualquer: 1, tipo: 'esportivo', cor: '#e8202a', txt: 'Entre num veículo (F)' }, { t: 'corrida', por: ['aqui', 's:180-260', 's:180-300'], n: 1, tipo: 'esportivo', cor: '#f2c230', txt: 'Chegue antes dele' }], k: .002, moral: -2, fama: .2, noticia: 'Racha no centro: testemunhas juram que era {nome}' }, { txt: '📵 Denunciar o racha', moral: 3, dito: 'Os dois saíram de fininho quando ouviram a sirene.' }, { txt: '🙅 Hoje não', dito: 'Ele fez "có-có-có" e foi embora.' }] },
  { id: 'assaltante', ico: '🏃', nome: 'Pega ladrão!', onde: 'calcada', chama: 'Minha bolsa! Ele levou a minha bolsa!', txt: 'Um homem correu com a bolsa de uma senhora. Ele ainda está à vista.',
    ops: [{ txt: '💨 Correr atrás dele', ets: [{ t: 'derrotar', a: 's:30-60', n: 1, tipo: 'ladrao', vida: 40, txt: 'Alcance e derrube o ladrão' }, { t: 'pegar', a: 'aqui', n: 1, raio: 5, ico: '👜', nome: 'a bolsa', txt: 'Pegue a bolsa' }], k: .001, moral: 5, rep: 2, fama: .2, noticia: 'Craque de defesa: {nome} derruba ladrão e devolve bolsa' }, { txt: '📞 Chamar a polícia', moral: 1, dito: 'Anotaram a ocorrência. A senhora anotou o seu nome.' }, { txt: '🤷 Seguir andando', moral: -4 }] },
  { id: 'show', ico: '🎸', nome: 'Show surpresa', onde: 'calcada', cena: 4, chama: 'Sobe aqui! Falta um para a banda!', txt: 'Uma banda de rua reconheceu você. O pandeiro está livre e o público já está filmando.',
    ops: [{ txt: '🥁 Tocar pandeiro com a banda', ets: [{ t: 'chute', a: 'aqui', n: 5, erros: 4, vel: 1.2, nome: 'o ritmo', txt: 'Bata no ritmo: acerte 5 (E)' }], k: .0008, moral: 1, fama: .4, noticia: '{nome} ataca de pandeiro e a rua vira festa' }, { txt: '💵 Deixar uma ajuda no chapéu', custo: .0004, moral: 2, rep: 1, dito: 'A banda fez um refrão com o seu nome. Grudou na cabeça.' }, { txt: '🎧 Colocar o fone', moral: -1 }] },
  { id: 'banco', ico: '🏦', nome: 'Assalto ao banco', onde: 'calcada', chama: 'Tem gente de máscara lá dentro!', txt: 'Três mascarados saíram do banco com sacolas. Um deles está com a máscara ao contrário.',
    ops: [{ txt: '🛡️ Impedir a fuga', ets: [{ t: 'derrotar', a: 'aqui', n: 3, tipo: 'ladrao', vida: 50, txt: 'Pare os assaltantes' }, { t: 'pegar', a: 'aqui', n: 3, raio: 12, ico: '💰', nome: 'as sacolas do banco', txt: 'Junte as sacolas para devolver' }], k: .0025, moral: 7, rep: 2, fama: .5, noticia: '{nome} impede assalto e devolve cada centavo' }, { txt: '💰 Pegar uma sacola que caiu', moral: -9, k: .002, estrelas: 1, dito: 'Ninguém viu. Quer dizer, a câmera viu.', noticia: 'Sumiu uma sacola: câmera mostra alguém de chuteira' }, { txt: '🫣 Se esconder atrás do carro', moral: -1 }] },
  { id: 'fa', ico: '🧒', nome: 'Fã perdido', onde: 'calcada', chama: 'Moço, você viu o meu avô?', txt: 'Um menino com a sua camisa se perdeu do avô. Ele não está com medo: está encantado.',
    ops: [{ txt: '🤝 Procurar o avô com ele', ets: [{ t: 'falar', a: 's:60-160', velho: 1, txt: 'Leve o menino até o avô', dito: [['eu', 'O senhor é o avô do Caio?'], ['velho', 'Sou! Ele te achou ou você achou ele?']] }], k: .0004, moral: 5, rep: 2, fama: .1, noticia: 'Menino perdido acha o ídolo antes de achar o avô' }, { txt: '✍️ Dar autógrafo e chamar o guarda', moral: 1, dito: 'O guarda também pediu autógrafo.' }, { txt: '⌚ Dizer que está atrasado', moral: -5, noticia: 'Avô desabafa: "Ele nem parou"' }] },
  { id: 'embaixada', ico: '⚽', nome: 'Desafio de embaixadinha', onde: 'calcada', cena: 3, chama: 'Duvido fazer mais que eu!', txt: 'Uma roda na calçada e um garoto fazendo embaixadinha com uma laranja. Ele já está em duzentas.',
    ops: [{ txt: '🍊 Aceitar o desafio', ets: [{ t: 'chute', a: 'aqui', n: 6, erros: 3, vel: 1.3, nome: 'a embaixadinha', txt: 'Não deixe cair: acerte 6 (E)' }], k: .0008, fama: .3, rep: 1, noticia: '{nome} vence duelo de embaixadinha com laranja' }, { txt: '👏 Só aplaudir', moral: 1, dito: 'O garoto guardou a laranja como troféu.' }] },
  { id: 'gps', ico: '🧭', nome: 'GPS maluco', onde: 'calcada', chama: 'O aplicativo mandou eu entrar no mar!', txt: 'Um turista gira o celular em todas as direções. Ele queria ir ao aeroporto e já deu quatro voltas.',
    ops: [{ txt: '🚗 Dar uma carona', ets: [{ t: 'veiculo', qualquer: 1, tipo: 'popular', cor: '#c9c9c9', txt: 'Entre num veículo (F)' }, { t: 'entregar', a: 'aeroporto', folga: 1.6, txt: 'Leve o turista ao aeroporto' }], k: .0018, moral: 3, rep: 1 }, { txt: '👉 Explicar o caminho certo', moral: 2, dito: 'Ele entendeu tudo e foi para o lado errado. Com muita confiança.' }, { txt: '😈 Explicar o caminho errado', moral: -4, dito: 'Ele acabou num ensaio de escola de samba. Está lá até hoje, feliz.' }] },
  { id: 'fuga', ico: '🚨', nome: 'Perseguição', onde: 'rua', chama: 'Parem aquele carro!', txt: 'Uma viatura furou o pneu. O policial aponta para um carro vermelho sumindo na avenida.',
    ops: [{ txt: '🚔 Perseguir o carro', ets: [{ t: 'veiculo', qualquer: 1, tipo: 'viatura', cor: '#f4f6f8', txt: 'Entre num veículo (F)' }, { t: 'perseguir', de: 's:60-140', tipo: 'sedan', cor: '#c8102e', txt: 'Alcance e pare o carro vermelho' }], k: .0022, moral: 5, rep: 1, fama: .2, noticia: '{nome} faz marcação individual e para carro em fuga' }, { txt: '🔧 Ajudar a trocar o pneu', ets: [{ t: 'chute', a: 'aqui', n: 4, erros: 4, nome: 'os parafusos', txt: 'Aperte os parafusos: acerte 4 (E)' }], k: .0004, moral: 3 }, { txt: '🍿 Só assistir', dito: 'O carro vermelho parou na padaria. Era só fome.' }] },
  { id: 'mudanca', ico: '🛋️', nome: 'Mudança desastrada', onde: 'calcada', chama: 'O sofá não passa! E a caixa abriu!', txt: 'Uma mudança virou bagunça e as coisas rolaram pela rua.',
    ops: [{ txt: '📦 Ajudar a juntar tudo', ets: [{ t: 'pegar', a: 'aqui', n: 5, raio: 22, ico: '📦', nome: 'as caixas da mudança', txt: 'Junte as caixas espalhadas', tempo: 80 }], k: .0007, moral: 3, rep: 1 }, { txt: '📐 Dar palpite sobre o sofá', dito: '"Vira de lado." Eles viraram de lado. Agora não sai mais.' }] },
  { id: 'fogo', ico: '🔥', nome: 'Fogo na lixeira', onde: 'calcada', chama: 'Fogo! Cadê o balde?', txt: 'Um churrasco de calçada saiu do controle. A lixeira pegou fogo e o dono abana com o avental.',
    ops: [{ txt: '🧯 Apagar o fogo', ets: [{ t: 'apagar', a: 'aqui', n: 3, tempo: 60, txt: 'Apague os focos (segure E)' }], k: .001, moral: 4, rep: 1, noticia: '{nome} salva o churrasco e a rua inteira' }, { txt: '🌭 Perguntar se a linguiça está pronta', moral: -1, dito: 'Estava. Bem passada.' }] }
];

// ---------- negócios (k = preço em relação à base; renda = parte do preço por dia) ----------
const NEGOCIOS = [
  { id: 'truck', ico: '🌮', nome: 'Food truck Fome de Gol', onde: 'q:6,8', k: .1, renda: .013, txt: 'Lanche na porta dos jogos', prob: ['O fogão pifou bem na hora do almoço.', 'Roubaram o letreiro. Só sobrou "FOME".'] },
  { id: 'quiosque', ico: '🥥', nome: 'Quiosque do Craque', onde: 'cais', k: .2, renda: .012, txt: 'Água de coco e pagode', prob: ['O carregamento de coco caiu na rua.', 'O pagode ao lado está mais alto que o seu.'] },
  { id: 'lava', ico: '🧽', nome: 'Lava-rápido Banho de Bola', onde: 'q:2,6', k: .3, renda: .012, txt: 'O carro sai brilhando, o dono também', prob: ['Faltou água na rua inteira.', 'Um cliente jura que o carro era vermelho.'] },
  { id: 'taxi', ico: '🚕', nome: 'Frota Pé na Tábua', onde: 'q:7,7', k: .5, renda: .011, txt: 'Cinco táxis e nenhum mapa', prob: ['Dois motoristas brigaram pela mesma vaga.', 'Um táxi foi parar em outra cidade. Com o taxímetro ligado.'] },
  { id: 'oficina', ico: '🔧', nome: 'Oficina Ferrugem & Cia', onde: 'oficina', k: .6, renda: .011, txt: 'Sociedade com o Seu Ferrugem', prob: ['Sobrou uma peça. Ninguém sabe de qual carro.', 'O elevador subiu com o cliente dentro.'] },
  { id: 'society', ico: '⚽', nome: 'Society Chuta que é Teu', onde: 'amigos', k: .9, renda: .01, txt: 'Quadra cheia toda noite', prob: ['Os refletores queimaram no meio da final dos casados.', 'A rede rasgou de tanto gol. Um problema bom, mas um problema.'] },
  { id: 'boate', ico: '🪩', nome: 'Boate Meia-Lua', onde: 'balada:1', k: 2, renda: .009, txt: 'A sua casa noturna', prob: ['O DJ só trouxe música de ninar.', 'A máquina de fumaça não desliga desde ontem.'] }
];

// ---------- notícias da cidade ----------
const NOTICIAS = {
  roubo_veiculo: ['Dono procura carro: "Tinha até o meu guarda-chuva dentro"', 'Mais um carro some na {cidade}; suspeito "dirige com o pé bom"'], roubo_loja: ['Loja é assaltada e gerente pede: "Devolvam pelo menos o manequim"'], atropelou: ['Pedestres pedem faixa mais larga e motoristas mais calmos'], agressao: ['Confusão na calçada termina com um chinelo perdido'], nocaute: ['Briga de rua assusta vizinhos; "voou até pastel", diz testemunha'], explosao: ['Explosão sacode a {cidade}; janelas pedem socorro'], tiro: ['Barulho estranho assusta moradores. "Achei que era gol"'],
  procurado: ['Polícia monta cerco; helicóptero atrapalha a novela', 'Perseguição corta a {cidade} e termina em mistério'], hospital: ['{nome} passa pelo hospital e tranquiliza: "Foi só o susto"'],
  comuns: ['Prefeitura inaugura placa que avisa onde ficará a próxima placa', 'Padaria lança pão em forma de chuteira; fila dobra a esquina', 'Pombo invade transmissão ao vivo e dá nota sete para o repórter', 'Semáforo da avenida ganha apelido: "o Eterno"', 'Campeonato de dominó da praça tem recurso, súmula e choro', 'Cachorro torcedor late só quando o time ataca', 'Moradores criam abaixo-assinado contra o abaixo-assinado do vizinho', 'Previsão do tempo: sol com chance de você esquecer o guarda-chuva']
};
const PASSOS = [
  ['📞', 'Sua história', 'O celular toca e alguém precisa de você. Atenda com T (ou toque no aviso) e vá até o rosto marcado no radar.'],
  ['🎯', 'Objetivo sempre à vista', 'O que fazer aparece no alto da tela, com seta e caminho no radar. Se falhar, você recomeça da última etapa.'],
  ['⚖️', 'Suas escolhas contam', 'Algumas decisões mudam as missões, o final e o que falam de você na rua e no jornal.'],
  ['💼', 'Bicos e negócios', 'Táxi, moto, ambulância, bombeiro, guincho... Trabalhe quando quiser e compre negócios que rendem todo dia.'],
  ['🃏', 'Segredos da cidade', 'São 50 figurinhas douradas, 8 saltos e 10 fotos em cada cidade. Complete 100% e ganhe um prêmio.'],
  ['💬', 'A cidade conversa', 'Aperte E perto de qualquer pessoa. E fique de olho: de vez em quando alguém na rua vai pedir ajuda.']
];

// ---------- conversas de calçada: [condição, falas]. Condição: palavras separadas por espaço, todas precisam valer ----------
const FALAS = [
  ['manha', ['Bom dia! Já tomou café? Eu já tomei três.', 'Acordei cedo para correr. Corri até a padaria.', 'De manhã até o trânsito é mais educado. Um pouco.', 'Meu despertador tocou e eu toquei a vida.', 'O pão das sete é outro pão, viu?', 'Bom dia só depois das dez.', 'Vou caminhar meia hora. Meia hora contando a parada no pastel.', 'Hoje eu começo a dieta. Hoje à noite.', 'O sol nem bem nasceu e o vizinho já está furando a parede.', 'Se eu perder esse ônibus, eu perco a paciência também.']],
  ['tarde', ['Esse sol da tarde devia pagar aluguel.', 'Depois do almoço, só uma rede resolve.', 'Boa tarde! Está indo ou está voltando?', 'Tô no intervalo. O intervalo já dura uma hora.', 'Comi feijoada e tenho reunião. Reza por mim.', 'Às quatro da tarde todo mundo olha o relógio ao mesmo tempo.', 'Tem um picolé ali que é a melhor coisa da {cidade}.', 'Preciso buscar as crianças. Quantas eram mesmo?']],
  ['noite', ['Boa noite! A cidade fica bonita acesa, né?', 'Hoje tem janta na casa da sogra. Ande devagar comigo.', 'De noite todo gato é pardo e todo táxi é caro.', 'Vou ali ver a lua e já volto.', 'Saí para comprar leite faz duas horas. Encontrei um pagode.', 'O melhor cachorro-quente só abre agora.', 'Fechei o caixa e abri o sorriso.', 'Hoje eu só quero sofá, pipoca e ninguém me ligando.']],
  ['madrugada', ['Você também não consegue dormir?', 'A essa hora só tem padeiro, plantonista e gente que perdeu a chave.', 'Eu sou a pessoa que perdeu a chave.', 'O silêncio da madrugada tem barulho de geladeira.', 'Cuidado aí, hein. A rua fica esquisita a essa hora.', 'Jogador na rua às três da manhã? Eu não vi nada.', 'Acabei o plantão. Se eu piscar, eu durmo.', 'O primeiro pão sai às quatro. Eu estou na fila.']],
  ['popular', ['Aqui todo mundo se conhece. Até demais.', 'Bem-vindo ao bairro! Entra que tem café.', 'Minha laje tem a melhor vista e a pior escada.', 'O campinho formou mais gente que muita escola.', 'O seu Zé da borracharia conserta até coração.', 'Aqui a gente empresta açúcar e devolve com bolo.', 'Quando falta luz, o povo desce e vira festa.', 'Minha rua não tem asfalto novo, mas tem história velha.', 'Se ouvir gritaria, é bingo.', 'Meu filho joga ali na quadrinha. Ele diz que é você.']],
  ['centro', ['No centro ninguém anda, todo mundo corre.', 'Já viu o preço do almoço por quilo? Meu prato pesa mais que eu.', 'Estou procurando uma vaga desde terça.', 'Trabalho no nono andar. O elevador, não.', 'Se eu ganhasse por reunião, eu comprava o prédio.', 'Aqui tem três farmácias por esquina. Ninguém está bem.', 'Cuidado com o pombo. Aquele ali é encrenqueiro.', 'O café daqui custa caro, mas a tomada é grátis.']],
  ['rico', ['Você mora por aqui? Nunca te vi no elevador.', 'Meu cachorro tem personal trainer. Eu tenho o cachorro.', 'O condomínio cobra taxa até para olhar a piscina.', 'Que carro discreto. Só vi daqui do terraço.', 'Meu porteiro sabe mais da minha vida que eu.', 'Fiz ioga, pilates e um empréstimo.', 'O bistrô novo serve uma ervilha. Uma. Deliciosa.', 'Estou esperando o meu motorista. Ele está esperando o dele.']],
  ['praia', ['Passa protetor, rapaz! Até em gol a gente se queima.', 'O mar hoje está um tapete. Um tapete molhado.', 'Perdi um chinelo. Se vir um chinelo solitário, é meu.', 'Areia no pé, sal no cabelo, zero e-mail lidos.', 'Tem altinha ali. Eles precisam de alguém que saiba.', 'Vim só molhar o pé. Molhei o celular.']],
  ['chuva', ['Eu sabia que ia chover: lavei o carro ontem.', 'Meu guarda-chuva virou uma antena.', 'Corre que o ponto de ônibus só cobre três!', 'Chuva assim só com bolinho de chuva.', 'Já é a segunda meia que eu perco hoje.', 'Diz que é passageira. Igual a mim, que perdi o ônibus.', 'Com esse campo molhado, você chuta rasteiro, né?', 'Olha a poça! ...Tarde demais.']],
  ['sol', ['Que dia lindo para ficar parado na sombra.', 'Está quente ou sou eu que corri?', 'Um dia desses e eu trabalhando. Quer dizer, vindo trabalhar.', 'Céu assim merece uma pelada.']],
  ['fama0', ['Você tem cara de quem joga bola.', 'Te conheço? Você não é o moço da internet, da instalação?', 'Joga futebol, é? Meu primo também. Ele é eletricista.', 'Um dia você aparece na TV. Eu apareci uma vez, atrás do repórter.', 'Boa sorte aí na carreira. Todo craque já foi desconhecido.', 'Você parece aquele jogador... aquele... esquece.', 'Se ficar famoso, lembra que eu te dei bom dia primeiro.']],
  ['fama1', ['Ei, eu te vi jogando no fim de semana!', 'Você é o {nome}, né? Meu irmão te escalou no jogo dele.', 'Tira uma foto comigo? Saiu tremida. Mais uma?', 'Está jogando bem. Podia soltar a bola mais rápido, mas está bem.', 'Meu filho imita a sua comemoração. Quebrou um vaso.', 'Autografa aqui? É conta de luz, é o que eu tenho.', 'Domingo eu vou ao estádio. Se fizer gol, aponta para mim.', 'Comprei a sua figurinha. Troquei por duas, mas comprei de novo.']],
  ['fama2', ['NÃO ACREDITO! É O {nome}! ALGUÉM ME BELISCA!', 'Meu cachorro tem o seu nome. Ele também não marca.', 'Eu tremi. Olha a minha mão. Eu tremi.', 'Minha avó tem um pôster seu na sala, do lado do santo.', 'Você anda na rua assim, normal? Igual gente?', 'Posso só ficar um minuto em silêncio do seu lado?', 'Batizei a pizzaria com o seu gol. Pizza Gaveta. Vende muito.', 'Fiz uma tatuagem sua. Ficou parecida com o meu tio.', 'Um dia eu conto para os meus netos. Vou contar hoje mesmo, na verdade.', 'Se você piscar para a câmera, eu ganho uma aposta.']],
  ['procurado', ['Eu não vi nada, não ouvi nada e nem estou aqui.', 'Moço, tem uma viatura procurando alguém igualzinho a você.', 'Vai por ali, que por aqui está cheio de sirene.', 'Leva a carteira, mas deixa a foto da minha gata!', 'Olha, eu te admiro muito. De longe. Bem de longe.', 'Se te perguntarem, a gente nunca se viu. Quem é você? Perfeito.', 'Meu Deus, é ele. Finge normalidade. Boa tarde, senhor!', 'Coloca um boné, um bigode, alguma coisa!']],
  ['bem', ['O que você está fazendo pelo campinho é bonito demais.', 'Minha mãe mandou te dar um abraço. Eu dou o recado: abraço!', 'Aqui no bairro você não paga cafezinho nunca mais.', 'Famoso que ajuda os outros. Devia passar na televisão.', 'Vi você ajudar aquela senhora. Ganhou um torcedor.', 'Dona Nair fala de você como se fosse neto dela.']],
  ['mal', ['Dizem que você anda com o pessoal do colete cinza...', 'Meu tio pagou a "taxa da vitrine". Ele tinha a sua camisa.', 'Antes eu pedia autógrafo. Agora eu atravesso a rua.', 'Você mudou, hein. Não foi só o corte de cabelo.', 'Dinheiro compra chuteira. O resto, não.', 'O campinho perguntou por você.']],
  ['dono', ['Comi no seu negócio ontem! Voltei hoje para reclamar e repetir.', 'Dizem que você agora é empresário. E o ataque, quem faz?', 'Tem desconto para quem te deu bom dia?', 'Meu cunhado quer trabalhar com você. Não contrate o meu cunhado.']],
  ['carreira', ['O {clube} vai longe este ano, eu sinto no joelho.', 'Torço para o {clube} desde antes de nascer.', 'O técnico do {clube} está te usando direito? Me conta. Eu não conto para ninguém.', 'Se o {clube} perder domingo, eu nem saio na segunda.', 'Meu casamento é misto: eu sou {clube}, ela é o contrário.', 'Vi o treino do {clube} pelo muro. Caí do muro.']],
  ['praia noite', ['O mar de noite fala baixo. Escuta só.', 'Tem luau hoje? Trouxe o violão e nenhuma vergonha.']],
  ['popular noite', ['As luzes do morro parecem um presépio, né?', 'Hoje tem som na laje. O vizinho reclama, mas dança.', 'A pelada das dez vai até meia-noite. Ou até furarem a bola.']],
  ['centro manha', ['O primeiro café do centro é por conta do cansaço.', 'Cheguei cedo para pegar lugar. Todo mundo teve a mesma ideia.']],
  ['centro noite', ['O centro vazio parece cenário de novela.', 'Saí do trabalho agora. Diz para a minha cama que eu estou indo.']],
  ['rico noite', ['A festa do 18º andar está tão boa que ouvi daqui a inveja.', 'Perdi o controle do portão. O portão não perdeu o controle de mim.']],
  ['fama2 noite', ['Craque também janta fora? Achei que vocês comiam só macarrão.', 'Se eu contar que te vi hoje à noite, vão dizer que sonhei.']],
  ['fama2 popular', ['O bairro para quando você passa. Até o ônibus parou. Quebrou, mas parou.', 'Você saiu daqui e voltou. Isso vale mais que taça.']],
  ['chuva noite', ['Noite de chuva é noite de sopa. Tem sopa aí?', 'Já fechei a janela três vezes e continua molhando. Acho que é o teto.']],
  ['procurado noite', ['Esse helicóptero é para você? Que chique. Que horror.', 'Apaga a luz! Finge que é um poste!']],
  ['mal popular', ['Aqui o povo lembra, viu. De tudo.', 'A Dona Nair guardou o seu pôster. Na gaveta de baixo.']],
  ['bem popular', ['Olha quem vem aí! Põe mais água no feijão!', 'As crianças pintaram o seu rosto no muro. Ficou com três olhos, mas ficou lindo.']],
  ['', ['Você viu um guarda-chuva amarelo por aí? É de estimação.', 'Se o mundo é uma bola, por que eu vivo quicando?', 'Meu cunhado abriu uma empresa de consertar empresas.', 'Eu ia dizer uma coisa importante e esqueci. Volta depois.', 'Troquei de operadora. Agora não funciona em outro lugar.', 'A vida é igual a pênalti: todo mundo sabe bater na casa dos outros.', 'Estou andando para esfriar a cabeça. Já andei onze quarteirões.', 'O segredo do bolo é a manteiga. O segredo da manteiga eu não conto.', 'Já fui três vezes ao cartório hoje. Faltou a cópia da cópia.', 'Você acredita que o meu vizinho toca tuba?', 'Meu horóscopo disse para evitar gente com pressa. Boa sorte aí.', 'Se achar uma chave de fenda, é minha. Se achar um dente, também.', 'Eu falo sozinho porque preciso de opinião especializada.', 'Meu médico mandou caminhar. Ele não disse até onde.', 'Tenho três empregos e nenhum almoço.', 'Fui eleito o síndico. Eu nem moro no prédio.', 'Aprendi a tocar violão. Agora ninguém me visita.', 'Esse aplicativo diz que eu dei só doze passos. Mentiroso.', 'Hoje eu acordei com o pé direito. O esquerdo está dormindo ainda.', 'Meu papagaio aprendeu a fazer o barulho do micro-ondas.', 'Perdi a hora, o ônibus e um botão. Achei uma moeda. Empatou.', 'Ganhei na rifa um peru. Vivo. Ele mora comigo agora.', 'O homem do tempo falou que ia fazer tempo.', 'Eu tenho uma teoria sobre os pombos. Você tem vinte minutos?', 'Se me virem por aqui, eu estou na academia.', 'Meu celular tem mais bateria que eu.', 'Vou ao dentista. Vou devagar. Bem devagar.', 'A fila andou! Era só isso, eu precisava contar para alguém.', 'Casei com a minha vizinha para economizar no portão.', 'Estou treinando para a maratona. A de séries.']]
];
// fofocas montadas em três partes: quem + o que fez + detalhe (dão mais de mil combinações)
const FOFOCA = {
  abre: ['Sabia que', 'Não conta para ninguém, mas', 'Me disseram que', 'Você não ouviu de mim, mas', 'Está todo mundo falando que', 'Juro que é verdade:', 'O barbeiro me contou que'],
  quem: ['o padeiro', 'a síndica do 12', 'o carteiro', 'o dentista da esquina', 'a dona da farmácia', 'o porteiro da noite', 'a professora de zumba', 'o moço do gás', 'o juiz de várzea', 'a vizinha do violino', 'o dono do bazar', 'a cartomante'],
  fez: ['ganhou na rifa', 'pintou a casa de roxo', 'adotou um ganso', 'escreveu um livro de receitas', 'brigou com o GPS', 'fechou a rua para dançar', 'comprou um barco sem saber nadar', 'perdeu a aposta e raspou o bigode', 'abriu uma escola de assobio', 'decorou todos os seus gols', 'está treinando para goleiro', 'trocou o carro por uma sanfona'],
  fim: ['', ' e não quer que ninguém saiba', ' bem no dia do casamento', ' por causa de um pastel', ' e agora virou assunto na feira', ' e o cachorro não aprovou', ' de novo', ' e culpou o vento']
};
const RESPOSTAS = ['Valeu, tamo junto!', 'Boa!', 'Pode deixar.', 'Um abraço para a família!', 'Essa foi boa.', 'Eu também, acredita?', 'Força aí!', 'Obrigado, de coração.', 'Vou lembrar disso.', 'Domingo tem jogo, hein?'];
const APELIDOS = { fem: ['Moça da bolsa', 'Dona de casa', 'Estudante', 'Enfermeira de folga', 'Professora', 'Corretora', 'Vizinha', 'Ciclista', 'Cantora de chuveiro', 'Advogada com pressa'], masc: ['Rapaz do ponto', 'Seu vizinho', 'Vendedor', 'Estudante', 'Entregador de folga', 'Aposentado', 'Torcedor', 'Pedreiro', 'Músico', 'Cobrador'], idoso: ['Senhor da praça', 'Vovô do dominó', 'Aposentado', 'Mestre da bocha'], idosa: ['Vovó do crochê', 'Senhora da feira', 'Dona Lurdes'], crianca: ['Menino da bola', 'Garotada da rua', 'Futuro craque'] };
const LIGA = { // o que cada contato diz quando você liga sem ter missão
  biel: ['Primo! Não posso falar, estou enrolado. Literalmente: caí na rede do campinho.', 'Me empresta vinte? Dez? Um abraço?', 'Descobri um negócio sem risco nenhum. Por isso estou com medo.', 'Meu carro pegou! Pegou chuva, mas pegou.'],
  valquiria: ['Você tem quarenta segundos. Trinta e nove.', 'Eu não durmo. Eu renovo.', 'Sorria nas fotos e leia as letras miúdas. Nessa ordem.'],
  ferrugem: ['Se quebrou, eu conserto. Se não quebrou, traz que eu quebro.', 'Achei uma bicicleta dentro de um piano. Longa história.', 'O segredo do motor é escutar. O segredo do freio é não precisar escutar.'],
  jussara: ['Está ligando para confessar ou para dar bom dia?', 'Estou de olho em você. No bom sentido. Por enquanto.', 'Café aqui eu pago o meu. Sempre.'],
  nair: ['Já almoçou, meu filho? Mentira. Vem almoçar.', 'As crianças perguntaram de você. Eu disse que você vem. Então venha.', 'Rezei pelo seu joelho hoje. Pelos dois.'],
  tranca: ['Este telefone não existe. Esta ligação também não.', 'Bom dia. São cinco reais.'],
  kiko: ['Me diz uma coisa que ninguém sabe. Só para mim e meus três milhões de seguidores.', 'Estou atrás de você. No sentido jornalístico. Olha para trás. Brincadeira.'],
  plinio: ['Prometo que retorno a sua ligação. Prometo mesmo. É o que eu mais faço.'],
  tuca: ['Você treinou a perna esquerda hoje? Eu sabia.', 'Fiz sete gols no recreio. Sete.'],
  pipoca: ['Revanche? Hoje não posso. Minha mãe pegou a chave.']
};
WF.MissoesTextos = { GENTE, CAPITULOS, HISTORIA, FINAIS, BICOS, PASSAGEIROS, REGRAS_PORTA, FILA, EVENTOS, NEGOCIOS, NOTICIAS, PASSOS, FALAS, FOFOCA, RESPOSTAS, APELIDOS, LIGA };
})(typeof window !== 'undefined' ? window : globalThis);
