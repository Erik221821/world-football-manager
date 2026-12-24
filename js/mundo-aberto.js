/* MUNDO ABERTO: dados e geração da cidade de cada país. Sem tela (a parte 3D fica em mundo-aberto-tela.js).
   A cidade é uma grade de quarteirões com ruas, prédios no estilo do país, praças, um marco da cidade e os lugares do jogador:
   casa, academia, campo de várzea, society dos amigos, CT do clube, concessionária, aeroporto, dez lojas (grife, joalheria,
   esportes, eletrônicos, relojoaria, imobiliária, motos), a comunidade no morro com campinho e as barracas de lanche. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, M = WF.Motor;
const N0 = 13, CELL = 72, RUA = 16, BLK = CELL - RUA; let N, INI, FIM; // a cidade principal tem 13 x 13 quarteirões (de -476 a 476 m), com a via expressa em volta; as outras têm o seu tamanho (mundo-cidades.js)
function medir(n) { N = n; INI = -(N * CELL + RUA) / 2; FIM = -INI; if (WF.MundoAberto && WF.MundoAberto.gerar) Object.assign(WF.MundoAberto, { N, INI, FIM }); } medir(N0);
const usar = C => medir(C ? C.N : N0); // a cidade que está na tela (null = volta para a principal): N, INI, FIM, rc e bc passam a ser os dela
const PAISES = {
  br: { nome: 'Brasil', cidade: 'Rio de Janeiro', flag: '🇧🇷', ceu: ['#3f8fe0', '#bfe3ff'], por: ['#ff8a3d', '#ffd29a'], grama: '#5c9e45', areia: '#ecd9a3', mar: '#178fb4', predio: ['#f1ebdd', '#f6c27b', '#8fc5d8', '#f7f7f2', '#eaa6a0', '#a7d7a0', '#fbe18f'], alt: [8, 46], telha: .15, arvore: 'palmeira', marco: 'cristo', praia: 1, morro: 1, carros: ['#e23a2a', '#f2f2f2', '#2a2a2a', '#1f5fbf', '#f2c230', '#9a9a9a'], calcada: 'ondas', montanha: '#3f7a45' },
  ar: { nome: 'Argentina', cidade: 'Buenos Aires', flag: '🇦🇷', ceu: ['#5a9be0', '#d6ecff'], por: ['#ff9d5c', '#ffe0b0'], grama: '#6a9e4c', areia: '#d8c9a0', mar: '#6b8f9e', predio: ['#e8e0d0', '#d9c7a8', '#c7b299', '#f0ece4', '#b8c4cc'], alt: [10, 40], telha: .1, arvore: 'copa', marco: 'obelisco', praia: 0, morro: 0, carros: ['#f2f2f2', '#2a2a2a', '#c7c7c7', '#3a6fb0', '#f2c230'], montanha: '#7d8f6a' },
  en: { nome: 'Inglaterra', cidade: 'Londres', flag: '🏴', ceu: ['#7f9db8', '#d8e1e8'], por: ['#c98a6a', '#e8cfbf'], grama: '#4f8a3e', areia: '#cfc4a8', mar: '#4d6b78', predio: ['#a2533d', '#8c4632', '#d8cbb3', '#b5643f', '#e9e4d8', '#6d6d6d'], alt: [9, 34], telha: .35, arvore: 'copa', marco: 'relogio', praia: 0, morro: 0, carros: ['#c8102e', '#1d2b4f', '#f2f2f2', '#2a2a2a', '#3a6b3a'], montanha: '#5d7d52', nevoa: 1 },
  es: { nome: 'Espanha', cidade: 'Barcelona', flag: '🇪🇸', ceu: ['#3d8de6', '#cfe8ff'], por: ['#ff8f4a', '#ffd8a3'], grama: '#7a9a4a', areia: '#ead7a5', mar: '#1b7fbf', predio: ['#f0d9b5', '#e8c39a', '#f6efe2', '#d9a77a', '#c98f64'], alt: [10, 32], telha: .3, arvore: 'palmeira', marco: 'catedral', praia: 1, morro: 0, carros: ['#f2f2f2', '#c8102e', '#2a2a2a', '#f2c230', '#5a5a5a'], montanha: '#8a8a5a' },
  it: { nome: 'Itália', cidade: 'Roma', flag: '🇮🇹', ceu: ['#4a91de', '#d9ecff'], por: ['#ff8c42', '#ffd9a1'], grama: '#6f9a48', areia: '#e3d1a1', mar: '#2a7fb0', predio: ['#e9b77d', '#d98f5c', '#f1d8a8', '#c9774e', '#f4e7cf', '#b8603d'], alt: [8, 24], telha: .7, arvore: 'pinheiro', marco: 'coliseu', praia: 0, morro: 0, carros: ['#c8102e', '#f2f2f2', '#2a2a2a', '#1f7a3a', '#f2c230'], montanha: '#6f7f4f' },
  de: { nome: 'Alemanha', cidade: 'Berlim', flag: '🇩🇪', ceu: ['#6d9cc9', '#dde9f2'], por: ['#d9885a', '#f0d2b8'], grama: '#4f8a3a', areia: '#d4c6a0', mar: '#4b6e82', predio: ['#e9e4da', '#c9c2b4', '#a7a29a', '#d9cfb8', '#8a8e93'], alt: [12, 38], telha: .45, arvore: 'pinheiro', marco: 'portao', praia: 0, morro: 0, carros: ['#2a2a2a', '#f2f2f2', '#9a9a9a', '#1d3f78', '#c8102e'], montanha: '#4f6f45' },
  fr: { nome: 'França', cidade: 'Paris', flag: '🇫🇷', ceu: ['#5b97d6', '#dbe9f7'], por: ['#ff9a6a', '#ffdcc0'], grama: '#5e9145', areia: '#dccca2', mar: '#3b6f95', predio: ['#ede3cf', '#e3d6bb', '#f3ecdf', '#d8c9a9'], alt: [14, 26], telha: .05, arvore: 'copa', marco: 'torre', praia: 0, morro: 0, carros: ['#f2f2f2', '#1d3f78', '#c8102e', '#2a2a2a', '#9a9a9a'], montanha: '#5f7a55', mansarda: 1 },
  pt: { nome: 'Portugal', cidade: 'Lisboa', flag: '🇵🇹', ceu: ['#3a8ce0', '#d3eaff'], por: ['#ff9248', '#ffd9a6'], grama: '#6c9a46', areia: '#ecdaa8', mar: '#1a86b8', predio: ['#f4efe3', '#f2d27a', '#e8a07a', '#9fc4e0', '#f0b9a6', '#c9e0c0'], alt: [8, 22], telha: .75, arvore: 'palmeira', marco: 'belem', praia: 1, morro: 1, carros: ['#f2f2f2', '#c8102e', '#2a2a2a', '#1f7a3a', '#f2c230'], montanha: '#6a8a50' },
  jp: { nome: 'Japão', cidade: 'Tóquio', flag: '🇯🇵', ceu: ['#5c9fe0', '#e4f1ff'], por: ['#ff8fa0', '#ffd9de'], grama: '#5e9a4a', areia: '#e0d2ae', mar: '#2c7bb0', predio: ['#e9eef2', '#c9d3db', '#f4f4f4', '#a9b6c2', '#ffd1dc'], alt: [12, 70], telha: .1, arvore: 'cerejeira', marco: 'pagode', praia: 1, morro: 0, carros: ['#f2f2f2', '#2a2a2a', '#c8102e', '#9a9a9a', '#f2c230'], montanha: '#5a7a6a', fuji: 1 },
  us: { nome: 'Estados Unidos', cidade: 'Nova York', flag: '🇺🇸', ceu: ['#4a8fe0', '#d9ecff'], por: ['#ff8a50', '#ffd7b0'], grama: '#5a9445', areia: '#e3d3a5', mar: '#2f6f9a', predio: ['#c9b49a', '#9fa9b3', '#7d8a96', '#e0d6c4', '#5f6b78', '#b8c7d4'], alt: [18, 110], telha: 0, arvore: 'copa', marco: 'estatua', praia: 1, morro: 0, carros: ['#f2c230', '#2a2a2a', '#f2f2f2', '#c8102e', '#1d3f78'], montanha: '#5f7f55' },
  mx: { nome: 'México', cidade: 'Cidade do México', flag: '🇲🇽', ceu: ['#3f95e8', '#d9f0ff'], por: ['#ff8340', '#ffd38f'], grama: '#7a9a45', areia: '#e8d29a', mar: '#2a8fb0', predio: ['#f2c94c', '#e46b5c', '#5cb3e4', '#f2f2f2', '#8fd18f', '#e48fd1'], alt: [6, 30], telha: .1, arvore: 'palmeira', marco: 'piramide', praia: 0, morro: 1, carros: ['#f2f2f2', '#2a8f4a', '#c8102e', '#2a2a2a', '#f2c230'], montanha: '#8a7a50' },
  nl: { nome: 'Holanda', cidade: 'Amsterdã', flag: '🇳🇱', ceu: ['#6c9fd0', '#e0ecf6'], por: ['#ff9a5e', '#ffdcc0'], grama: '#4f9a3e', areia: '#d8cba4', mar: '#3c6f8f', predio: ['#7a3b2e', '#a0522d', '#5a3a2a', '#e9e2d4', '#3d4a5a'], alt: [10, 20], telha: .6, arvore: 'copa', marco: 'moinho', praia: 0, morro: 0, carros: ['#f2f2f2', '#ff7f00', '#2a2a2a', '#1d3f78', '#9a9a9a'], montanha: '#4f9a3e', plano: 1, canais: 1 }
};
const DE_PAIS = { Brasil: 'br', Argentina: 'ar', Inglaterra: 'en', Espanha: 'es', Itália: 'it', Alemanha: 'de', França: 'fr', Portugal: 'pt', Japão: 'jp', EUA: 'us', 'Estados Unidos': 'us', México: 'mx', Holanda: 'nl', 'Países Baixos': 'nl' };
const LUGARES = {
  casa: { ico: '🏠', nome: 'Sua casa', txt: 'Dormir, salvar, garagem e armário' },
  academia: { ico: '🏋️', nome: 'Academia', txt: 'Treino de força e fôlego' },
  varzea: { ico: '⚽', nome: 'Campo de várzea', txt: 'Pelada e campeonato do bairro' },
  amigos: { ico: '👥', nome: 'Society dos amigos', txt: 'Racha com os amigos' },
  ginasio: { ico: '🥅', nome: 'Ginásio de futsal', txt: 'Jogos e campeonatos de futsal' },
  ct: { ico: '🏟️', nome: 'CT e estádio', txt: 'Volta para o clube' },
  loja: { ico: '🚗', nome: 'Concessionária', txt: 'Carros e motos' },
  aeroporto: { ico: '✈️', nome: 'Aeroporto', txt: 'Viajar para outro país' },
  praca: { ico: '⛲', nome: 'Praça', txt: 'O marco da cidade' },
  comunidade: { ico: '🏘️', nome: 'Comunidade', txt: 'Visitar, ajudar e ganhar o carinho do povo' },
  campinho: { ico: '🥅', nome: 'Campinho da comunidade', txt: 'Jogar ou assistir a pelada' },
  barraca: { ico: '🥟', nome: 'Barraca', txt: 'Lanche rápido que devolve a energia' }
};
// carros e motos: k = preço em relação à base da loja; os quatro primeiros também existem na loja da carreira (ga_*)
const VEICULOS = {
  moto: { nome: 'Moto 300', ico: '🏍️', vmax: 34, acc: 13, giro: 2.3, loja: 'ga_moto', moto: 1, k: .07, cor: '#f2c230', shop: 'motos' },
  popular: { nome: 'Carro popular', ico: '🚙', vmax: 27, acc: 8.5, giro: 1.6, loja: 'ga_popular', k: .12, cor: '#1f5fb0', shop: 'loja' },
  suv: { nome: 'SUV', ico: '🚘', vmax: 30, acc: 8, giro: 1.35, loja: 'ga_suv', k: .9, cor: '#2a2f38', shop: 'loja' },
  esportivo: { nome: 'Esportivo italiano', ico: '🏎️', vmax: 50, acc: 17, giro: 2, loja: 'ga_esportivo', k: 3, cor: '#e8202a', shop: 'loja' },
  scooter: { nome: 'Scooter 125', ico: '🛵', vmax: 24, acc: 11, giro: 2.6, moto: 1, forma: 'scooter', k: .03, cor: '#5fc7c0', shop: 'motos' },
  trilha: { nome: 'Moto de trilha', ico: '🏍️', vmax: 33, acc: 14, giro: 2.5, moto: 1, forma: 'trilha', k: .1, cor: '#ff7a1a', shop: 'motos' },
  superbike: { nome: 'Moto esportiva 1000', ico: '🏍️', vmax: 58, acc: 21, giro: 2.1, moto: 1, forma: 'superbike', k: .4, cor: '#d8231e', shop: 'motos' },
  chopper: { nome: 'Custom estradeira', ico: '🏍️', vmax: 40, acc: 12, giro: 1.9, moto: 1, forma: 'chopper', k: .55, cor: '#1b1b1b', shop: 'motos' },
  sedan: { nome: 'Sedã executivo', ico: '🚗', vmax: 36, acc: 10, giro: 1.5, forma: 'sedan', k: .45, cor: '#9aa0a8', shop: 'loja' },
  picape: { nome: 'Picape 4x4', ico: '🛻', vmax: 31, acc: 9, giro: 1.3, forma: 'picape', k: .6, cor: '#6b1f2a', shop: 'loja' },
  eletrico: { nome: 'Elétrico silencioso', ico: '🔋', vmax: 44, acc: 16, giro: 1.7, forma: 'sedan', k: 1.1, cor: '#f4f4f4', shop: 'loja' },
  classico: { nome: 'Clássico anos 60', ico: '🚘', vmax: 30, acc: 7, giro: 1.4, forma: 'classico', k: 1.3, cor: '#3fa3a0', shop: 'loja' },
  conversivel: { nome: 'Conversível', ico: '🏎️', vmax: 46, acc: 15, giro: 1.9, forma: 'conversivel', loja: 'ga_conversivel', k: 1.8, cor: '#f2c230', shop: 'loja' },
  hiper: { nome: 'Supercarro', ico: '🏎️', vmax: 66, acc: 24, giro: 2.1, forma: 'hiper', loja: 'ga_hiper', k: 7, cor: '#ff6a00', shop: 'loja' }
};
// tipos de loja da cidade: fachada, placa, vitrine e o que vende (k = preço em relação à base; roupa aparece no boneco; joia brilha no pescoço)
const LOJAS = {
  grife: { ico: '👜', nome: 'Loja de grife', txt: 'Roupas de luxo', cor: '#1b1b20', cor2: '#0d0d10', letra: '#e8c66a', toldo: '#111114', vit: ['👜', '🧥', '👠', '🕶️'], marcas: ['MAISON ROSSI', 'LUXOR', 'VERSANO', 'ÉLITE PARIS', 'BELLAGIO'],
    itens: [['g_camisa', '👔', 'Camisa de seda', .01, 'Leve e elegante.', { roupa: ['#f4f1ea', '#1b1b1b'], fama: .3 }], ['g_jaqueta', '🧥', 'Jaqueta de couro', .03, 'Estilo de astro do rock.', { roupa: ['#3a2a20', '#1b1b1b'], fama: .6 }], ['g_terno', '🤵', 'Terno italiano', .06, 'Para a festa do prêmio.', { roupa: ['#1d2433', '#1d2433'], fama: 1 }], ['g_rosa', '👕', 'Camisa estampada de grife', .02, 'Todo mundo pergunta onde comprou.', { roupa: ['#e86fa8', '#f4f1ea'], fama: .5 }], ['g_oculos', '🕶️', 'Óculos escuros', .008, 'Para fugir dos fotógrafos.', { fama: .2 }], ['g_bolsa', '👜', 'Bolsa de marca (presente para a mãe)', .04, 'A família vai amar.', { fama: .4, rep: 1 }]] },
  joias: { ico: '💍', nome: 'Joalheria', txt: 'Ouro, prata e diamantes', cor: '#f4efe6', cor2: '#6e5218', letra: '#fff3c4', toldo: '#6e5218', vit: ['💍', '💎', '📿', '👑'], marcas: ['DIAMANTE REAL', 'OURO FINO', 'BRILHANTE', 'CASA DAS JOIAS'],
    itens: [['j_prata', '⛓️', 'Corrente de prata', .015, 'Discreta, mas brilha.', { joia: '#d9dde2', fama: .3 }], ['j_ouro', '📿', 'Corrente de ouro', .08, 'Brilha nas fotos.', { joia: '#e8b923', fama: 1 }], ['j_anel', '💍', 'Anel de campeão', .05, 'Para lembrar dos títulos.', { fama: .6 }], ['j_brinco', '💎', 'Brinco de diamante', .12, 'Pequeno e caríssimo.', { fama: 1.2 }], ['j_colar', '💎', 'Colar de diamantes (presente)', .3, 'Um presente para quem sempre acreditou em você.', { fama: 1.5, rep: 2 }]] },
  esporte: { ico: '👟', nome: 'Loja de esportes', txt: 'Roupas e material esportivo', cor: '#1f7a3a', cor2: '#ff7a1a', letra: '#ffffff', toldo: '#ff7a1a', vit: ['👟', '⚽', '👕', '🧤'], marcas: ['ARENA SPORTS', 'CRAQUE STORE', 'GOL SHOP', 'PLANETA BOLA'],
    itens: [['e_treino', '🏃', 'Conjunto de treino', .004, 'Confortável para correr na rua.', { roupa: ['#1f7a3a', '#111111'] }], ['e_agasalho', '🧥', 'Agasalho amarelo e azul', .006, 'Cores de seleção.', { roupa: ['#f2c230', '#1f5fb0'] }], ['e_regata', '🎽', 'Regata de corrida laranja', .003, 'Aparece de longe.', { roupa: ['#ff7a1a', '#20242c'] }], ['e_chuteira', '👟', 'Chuteira profissional', .01, 'Mais firmeza no terrão.', { energia: 5 }], ['e_bola', '⚽', 'Bola oficial', .002, 'Para a pelada da rua.', {}], ['e_luvas', '🧤', 'Luvas de goleiro', .003, 'Para quando faltar goleiro.', {}], ['e_bike', '🚲', 'Bicicleta de treino', .02, 'Fôlego de sobra.', { energia: 8 }]] },
  eletro: { ico: '📱', nome: 'Eletrônicos', txt: 'Celular, games e tecnologia', cor: '#e9eef5', cor2: '#1f5fd1', letra: '#ffffff', toldo: '#1f5fd1', vit: ['📱', '💻', '🎧', '🎮'], marcas: ['TECH CENTER', 'MEGA ELETRO', 'PIXEL'],
    itens: [['el_cel', '📱', 'Celular top de linha', .006, 'Fotos lindas para as redes.', { fama: .3 }], ['el_fone', '🎧', 'Fone sem fio', .002, 'Concentração antes do jogo.', {}], ['el_game', '🎮', 'Videogame e TV gigante', .02, 'Diversão em casa.', {}], ['el_note', '💻', 'Notebook gamer', .01, 'Para ver os vídeos dos rivais.', {}], ['el_drone', '🚁', 'Drone com câmera', .008, 'Vídeos da cidade lá de cima.', { fama: .2 }]] },
  relogio: { ico: '⌚', nome: 'Relojoaria', txt: 'Relógios de todos os preços', cor: '#1d2433', cor2: '#0f1520', letra: '#d9b45a', toldo: '#0f1520', vit: ['⌚', '⏱️', '🕰️', '⌚'], marcas: ['TEMPO SUÍÇO', 'CRONOS', 'HORA CERTA'],
    itens: [['r_esporte', '⌚', 'Relógio esportivo', .004, 'Mede os passos e o coração.', {}], ['r_classico', '⌚', 'Relógio clássico suíço', .08, 'Elegância que não sai de moda.', { fama: 1 }], ['r_ouro', '⌚', 'Relógio de ouro', .25, 'Todo mundo repara.', { fama: 2 }], ['r_diamante', '💎', 'Relógio cravejado de diamantes', .6, 'Para quem chegou lá.', { fama: 3 }]] },
  imovel: { ico: '🏡', nome: 'Imobiliária', txt: 'Casas e apartamentos', cor: '#efe6d2', cor2: '#2a8c5a', letra: '#ffffff', toldo: '#2a8c5a', vit: ['🏡', '🏢', '🏝️', '🔑'], marcas: ['LAR DOCE LAR', 'IMÓVEIS PRIME', 'CHAVE DE OURO'],
    itens: [['i_apto', '🏢', 'Apartamento no centro', .8, 'Perto de tudo.', { fama: .5 }], ['i_praia', '🏖️', 'Casa na praia', 2, 'Férias com a família.', { fama: 1 }], ['i_cobertura', '🌆', 'Cobertura duplex', 3, 'A cidade aos seus pés.', { fama: 2 }], ['i_fazenda', '🐄', 'Fazenda no interior', 4, 'Paz e cavalos.', { fama: 1 }], ['i_mansao', '🏰', 'Mansão com campo de futebol', 8, 'O sonho de menino.', { fama: 3 }]] },
  motos: { ico: '🏍️', nome: 'Loja de motos', txt: 'Motos novas, de scooter a esportiva', cor: '#2a2a2e', cor2: '#d8231e', letra: '#ffffff', toldo: '#d8231e', vit: ['🏍️', '🛵', '🪖', '🏍️'], marcas: ['MOTO RACING', 'DUAS RODAS', 'MOTO POINT'] }
};
// impulsos (impulsos.js: compra quantas vezes quiser, ajudam na partida) e acessórios do jogador (acessorios.js) também à venda na cidade
if (raiz.Impulsos) raiz.Impulsos.catalogo.forEach(x => LOJAS.esporte.itens.push(['imp_' + x.id, x.icone, x.nome, raiz.Impulsos.preco(x.id, 1000) / 1000, x.desc, { imp: x.id }]));
if (raiz.Acessorios) raiz.Acessorios.catalogo.forEach(x => { const L = LOJAS[x.loja]; if (L && L.itens) L.itens.push([x.id, x.ico, x.nome, x.k, `${x.txt} (${raiz.Acessorios.bonusTxt(x)})`, { acess: x.id }]); });
const ORDEM_LOJAS = ['grife', 'joias', 'esporte', 'eletro', 'motos', 'relogio', 'grife', 'imovel', 'esporte', 'joias']; // duas lojas por quarteirão, em cinco quarteirões
const BARRACAS = {
  pastel: { ico: '🥟', nome: 'Barraca de pastel', cor: '#f2c230', itens: [['Pastel de carne e caldo de cana', .02, 25], ['Pastel de queijo', .012, 15]] },
  acai: { ico: '🍧', nome: 'Açaí da comunidade', cor: '#7a3fb5', itens: [['Açaí com banana e granola', .018, 30], ['Suco de laranja', .008, 12]] },
  lanche: { ico: '🌭', nome: 'Cachorro-quente do campinho', cor: '#e0301e', itens: [['Cachorro-quente completo', .015, 22], ['Água de coco', .006, 14]] }
};
// segurança do CT: chance de roubo por dia em cada nível
const SEGURANCA = [{ nome: 'Sem segurança', ico: '🚪', ch: .1 }, { nome: 'Vigia noturno', ico: '🔦', k: .01, ch: .05 }, { nome: 'Câmeras e alarme', ico: '📹', k: .03, ch: .025 }, { nome: 'Segurança 24 horas', ico: '🛡️', k: .08, ch: .008 }];
const ROUBADOS = ['as bolas e as redes', 'as chuteiras do vestiário', 'os computadores da análise', 'a TV do refeitório', 'os aparelhos da academia', 'os uniformes novos', 'o cofre da secretaria', 'os cones e coletes', 'os aparelhos da fisioterapia', 'os fios de cobre da iluminação'];
function rouboCT(r, nivel) { // sorteio de um dia: null ou o que levaram (frac = tamanho do prejuízo)
  const s = SEGURANCA[Math.max(0, Math.min(SEGURANCA.length - 1, nivel | 0))]; if (!r.chance(s.ch)) return null;
  const a = r.int(ROUBADOS.length); let b = r.int(ROUBADOS.length); if (b === a) b = (a + 1) % ROUBADOS.length; return { itens: [ROUBADOS[a], ROUBADOS[b]], frac: r.entre(.6, 1.4) };
}
function itensLoja(tipo) { // a lista de uma loja: [{id, ico, nome, k, txt, ...efeito}] ou os veículos da concessionária e da loja de motos
  if (tipo === 'loja' || tipo === 'motos') return Object.entries(VEICULOS).filter(([, v]) => v.shop === tipo).map(([id, v]) => ({ id, ico: v.ico, nome: v.nome, k: v.k, txt: `até ${Math.round(v.vmax * 3.6 / 1.34)} km/h`, veic: id }));
  const L = LOJAS[tipo]; return L && L.itens ? L.itens.map(([id, ico, nome, k, txt, ef]) => ({ id, ico, nome, k, txt, ...ef })) : [];
}
const ITEM = id => { for (const t in LOJAS) { const x = itensLoja(t).find(i => i.id === id); if (x) return x; } return null; };
function promo(seed, idLoja, dia, n) { return n ? M.hash(seed || 7, idLoja, dia) % n : -1; } // a oferta do dia de cada loja (30% mais barato)
function preco(base, it, oferta) { return Math.max(.001, Math.round(it.k * base * (oferta ? .7 : 1) * 1000) / 1000); }
const rc = i => INI + i * CELL + RUA / 2, bc = j => INI + j * CELL + RUA + BLK / 2; // centro da rua i e do quarteirão j

// via expressa: sai da ponta nordeste da cidade, contorna o aeroporto e a comunidade e volta pela ponta sudeste. pts = [x, z, direção] a cada 6 m
const RODO = {};
function rodovia(sul) {
  const chave = N + ':' + sul; if (RODO[chave]) return RODO[chave]; const X0 = rc(N), X1 = INI - 185, Z0 = INI - 58, Z1 = FIM + sul, R = 42, pts = [], cantos = [[X0, INI + 4], [X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1], [X0, FIM - 4]], v = []; let len = 0;
  for (let i = 0; i < cantos.length; i++) { const p = cantos[i]; if (!i || i === cantos.length - 1) { v.push(p); continue; } const a = cantos[i - 1], b = cantos[i + 1], da = [Math.sign(a[0] - p[0]), Math.sign(a[1] - p[1])], db = [Math.sign(b[0] - p[0]), Math.sign(b[1] - p[1])], c = [p[0] + (da[0] + db[0]) * R, p[1] + (da[1] + db[1]) * R]; // canto arredondado
    for (let k = 0; k <= 14; k++) { const q = k / 14 * Math.PI / 2; v.push([c[0] - db[0] * R * Math.cos(q) - da[0] * R * Math.sin(q), c[1] - db[1] * R * Math.cos(q) - da[1] * R * Math.sin(q)]); } }
  let resto = 0; for (let i = 1; i < v.length; i++) { const [ax, az] = v[i - 1], [bx, bz] = v[i], d = Math.hypot(bx - ax, bz - az), h = Math.atan2(bz - az, bx - ax); let q = resto; for (; q < d; q += 6) pts.push([ax + (bx - ax) * q / d, az + (bz - az) * q / d, h]); resto = q - d; len += d; }
  return RODO[chave] = { pts, len: (pts.length - 1) * 6, larg: 15, passo: 6 };
}
function noRodo(R, s) { const q = Math.max(0, Math.min(R.pts.length - 1.001, s / R.passo)), i = Math.floor(q), k = q - i, a = R.pts[i], b = R.pts[i + 1]; let dh = b[2] - a[2]; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + dh * k]; } // ponto da via a s metros do começo
function noAsfalto(C, x, z, folga) { if (Math.abs(x) < C.FIM && Math.abs(z) < C.FIM) return false; const L = C.rodovia.larg / 2 + folga, toca = R => R.pts.some(p => Math.abs(p[0] - x) < L + 3 && Math.abs(p[1] - z) < L + 3 && Math.hypot(p[0] - x, p[1] - z) < L + 1); return toca(C.rodovia) || (C.estradas || []).some(toca) || (C.acessos || []).some(toca); }

// as comunidades em volta da cidade (a primeira fica no morro ao sul). lado = para onde fica o largo da festa; de e rua = os trechos de terra que ligam à cidade;
// tudo é contado a partir da ponta da cidade (I = INI, F = FIM), para servir em cidades de qualquer tamanho
const CORES_COM = [['#5cb3e4', '#7fd1c7', '#f4efe3', '#9fc4e0', '#2f9fb5', '#f2d27a', '#c7e6ef'], ['#ff9ab0', '#e8b0d8', '#c9a0e0', '#fbe18f', '#f4efe3', '#f07f8f', '#ffc9a0'], ['#8fd18f', '#f2c94c', '#ff9a5e', '#f4efe3', '#b0d8a0', '#e46b5c', '#ffe08a'], ['#ffcf5c', '#ff9a5e', '#f4efe3', '#e46b5c', '#9fd0b0', '#f7b2a0'], ['#7fd1c7', '#f2d27a', '#ff9ab0', '#f4efe3', '#8fc5e8', '#b0d8a0', '#e9a07a'], ['#c9a0e0', '#fbe18f', '#7fb8e0', '#f4efe3', '#ff9a8a', '#a7d7a0']];
function outras(cid, qtd, r) {
  const I = INI, F = FIM, oeste = (o, dx) => ({ ...o, rua: [[I, o.z, o.x + o.r + 3, o.z], [I, o.z + o.lado * (o.r + 12), o.x + 19, o.z + o.lado * (o.r + 12)]] }), base = [
    oeste({ x: I - 96, z: I + 134, r: 60, h: 26, lado: 1, nome: 'Vila Aurora' }),
    { x: I + 114, z: F + 178, r: 52, h: 20, lado: -1, nome: 'Alto da Serra', rua: [[I + 114, F, I + 114, F + 112]] },
    { x: Math.min(330, F - 146), z: F + 188, r: 48, h: 16, lado: -1, nome: 'Jardim das Flores', rua: [[Math.min(330, F - 146), F, Math.min(330, F - 146), F + 126]] },
    oeste({ x: I - 93, z: I + 4, r: 42, h: 17, lado: 1, nome: 'Morro do Sol' }),
    { x: I - 108, z: 180, r: 52, h: 23, lado: 1, nome: 'Vila das Palmeiras', rua: [[I, 180, I - 53, 180], [I, 244, I - 88, 244]] },
    { x: I - 93, z: F + 144, r: 44, h: 18, lado: -1, nome: 'Boa Vista', rua: [[I + 6, F, I + 6, F + 144], [I + 6, F + 144, I - 46, F + 144], [I + 6, F + 88, I - 73, F + 88]] }];
  if (cid) { const n = WF.MundoCidades.NOMES_COM.slice(), ordem = [0, 2, 1, 4, 3, 5]; return ordem.slice(0, qtd - 1).map(k => ({ ...base[k], nome: n.splice(r.int(n.length), 1)[0] })); }
  return base.concat([ // o complexo ao sul: cinco comunidades encostadas no Morro da Alegria, com a estrada de terra em volta; e uma ao pé do morro do norte
    { x: -138, z: F + 215, r: 72, h: 32, largo: [-230, F + 215], lado: 1, nome: 'Morro da União', rua: [[-262, F, -262, F + 215], [-262, F + 215, -262, F + 362], [-262, F + 362, -262, F + 452], [-262, F + 215, -240, F + 215]] },
    { x: 8, z: F + 258, r: 80, h: 42, largo: [150, F + 320], lado: 1, nome: 'Morro do Mirante', rua: [[246, F + 320, 170, F + 320]] },
    { x: 122, z: F + 228, r: 62, h: 27, largo: [206, F + 235], lado: 1, nome: 'Beco das Pipas', rua: [[246, F, 246, F + 235], [246, F + 235, 246, F + 320], [246, F + 320, 246, F + 392], [246, F + 392, 246, F + 452], [246, F + 235, 226, F + 235]] },
    { x: -52, z: F + 352, r: 60, h: 25, largo: [-134, F + 362], lado: 1, nome: 'Alto do Samba', rua: [[-262, F + 362, -140, F + 362], [-262, F + 452, -70, F + 452]] },
    { x: 62, z: F + 354, r: 58, h: 24, largo: [150, F + 392], lado: 1, nome: 'Vila do Drible', rua: [[246, F + 392, 170, F + 392], [-70, F + 452, 246, F + 452]] },
    oeste({ x: I - 100, z: F - 110, r: 50, h: 21, lado: 1, nome: 'Vila Nova Esperança' }),
    { x: -62, z: I - 150, r: 58, h: 26, largo: [-62, I - 222], lado: -1, nome: 'Pé do Morro', rua: [[-162, I - 150, -120, I - 150], [-120, I - 150, -120, I - 222], [-120, I - 222, -62, I - 222]] }]);
}
// comércio de cada lado da cidade (nomes inventados); obj = o que fica na calçada
const COMERCIO = {
  popular: [['PADARIA PÃO QUENTE', '#b5523b'], ['MERCADINHO DA ESQUINA', '#2a8c3c', 'caixa'], ['BORRACHARIA RODA BOA', '#23262c', 'cone'], ['BARBEARIA NAVALHA', '#1f5fb0'], ['LANCHES DO ZECA', '#e0301e', 'mesa'], ['SALÃO BELEZA PURA', '#c23f8a'], ['BAZAR TEM DE TUDO', '#f2a21b', 'caixa'], ['OFICINA DO BETO', '#3a4a5a', 'cone'], ['SORVETERIA GELINHO', '#2aa5b5', 'mesa'], ['AÇOUGUE BOM CORTE', '#a81f2a']],
  centro: [['LIVRARIA PÁGINA UM', '#6b3f2a', 'placa'], ['ÓTICA BOA VISÃO', '#1f7a8c'], ['CAFETERIA GRÃO FINO', '#4a2f20', 'mesa'], ['CALÇADOS PASSO CERTO', '#c8102e'], ['FARMÁCIA SAÚDE JÁ', '#1f8a4c'], ['HOTEL CENTRAL', '#22335c'], ['RESTAURANTE SABOR', '#a8432a', 'mesa'], ['MODA & CIA', '#2b2b33', 'placa']],
  rico: [['ATELIÊ LUNARA', '#1b1b20'], ['GALERIA AURUM', '#6e5218'], ['CAFÉ SEREIA', '#24483f', 'mesa'], ['SPA ORQUÍDEA', '#5c3a5e'], ['CHOCOLATERIA IMPÉRIO', '#3a2018', 'mesa'], ['FLORES DE JASMIM', '#2f5a3a', 'placa']]
};
const RUAS_V = ['Rua das Mangueiras', 'Rua do Campinho', 'Rua da Alegria', 'Rua Sete Estrelas', 'Rua do Mercado', 'Avenida Central', 'Rua dos Artistas', 'Rua da Harmonia', 'Rua das Acácias', 'Alameda dos Ipês', 'Alameda das Orquídeas', 'Alameda dos Jacarandás', 'Rua do Mirante', 'Avenida Beira-Mar'], RUAS_H = ['Rua do Farol', 'Rua do Drible', 'Rua Primavera', 'Rua dos Pescadores', 'Rua do Gol', 'Avenida das Nações', 'Rua do Sol', 'Rua da Lua', 'Rua do Comércio', 'Rua da Torcida', 'Rua das Pedras', 'Rua do Horizonte', 'Rua do Apito', 'Rua da Pipa'];
const CORES_POP = ['#e9a07a', '#f2d27a', '#9fc4e0', '#f4efe3', '#e8b0b0', '#b0d8a0', '#d9c0a0', '#7fc4b8', '#f0b060', '#cfd8dc', '#e58a7a'];
const naCalcada = (C, tipo, x, z, a) => C.objetos.push({ tipo, x, z, a: a || 0 }); // pequenos objetos da rua: quem desenha (e deixa derrubar) é a física
function lojinha(C, rZ, zona, b) { const c = rZ.item((C.comercio && C.comercio[zona]) || COMERCIO[zona]); b.nome = c[0]; b.corLoja = c[1]; b.terreo = 'loja'; if (!c[2]) return b; const s = b.frente === 0 ? 1 : -1; if (b.frente > 1) return b; const z = b.z + s * (b.d / 2 + .75); if (c[2] === 'mesa') for (const k of [-1, 1]) naCalcada(C, 'mesa', b.x + k * b.w * .3, z); else naCalcada(C, c[2], b.x + b.w * .36, z, rZ.entre(-.4, .4)); return b; }
/* lado popular: casinhas coladas viradas para a rua, comércio de bairro, um beco no meio e, atrás das casas, a quadrinha ou o quintal.
   frente: 0 = para +z, 1 = para -z, 2 = para +x, 3 = para -x */
function quarteiraoPopular(C, rZ, rect, x0, z0, q) {
  const cx = x0 + BLK / 2, cz = z0 + BLK / 2, casa = (x, z, w, d, frente, esq) => { const and = 1 + (rZ.chance(.62) ? 1 : 0) + (rZ.chance(.16 + q * .7) ? 1 : 0), est = rZ.chance(.24) ? 'tijolo' : 'reboco', telha = and < 3 && rZ.chance(.34);
    const b = rect(x, z, w, d, and * 3.05 + .25, est === 'tijolo' ? '#ffffff' : rZ.item(CORES_POP), { est, and, frente, terreo: 'casa', semente: rZ.int(1e6), telhado: telha ? '#b5523b' : null, laje: telha ? 0 : 1 }); if (rZ.chance(esq ? .55 : .2)) lojinha(C, rZ, 'popular', b); return b; };
  for (const lado of [1, -1]) for (const [a, b] of [[x0 + 3, cx - 2.3], [cx + 2.3, x0 + BLK - 3]]) { const n = 3, ws = [rZ.entre(.85, 1.2), rZ.entre(.85, 1.2), rZ.entre(.85, 1.2)], t = (b - a) / (ws[0] + ws[1] + ws[2]); let x = a; for (let k = 0; k < n; k++) { const w = ws[k] * t, d = 12.5 - rZ.entre(0, 1.1), borda = cz + lado * (BLK / 2 - 3); casa(x + w / 2, borda - lado * d / 2, w, d, lado > 0 ? 0 : 1, a < cx ? k === 0 : k === n - 1); x += w; } }
  const meio = rZ.int(3); for (const lado of [1, -1]) { let z = cz - 11.6; for (let k = 0; k < 3; k++) { const w = 7.7; casa(cx + lado * (BLK / 2 - 3 - 5.2), z + w / 2, 10.4, w, lado > 0 ? 2 : 3, 0); z += w; } }
  if (meio < 2) { C.quadrinhas.push({ x: cx, z: cz, w: 21, d: 13, cor: rZ.item(['#2f7f5a', '#2f6fa8', '#b5563f', '#5a6a8a']), semente: rZ.int(1e6) }); for (const s of [-1, 1]) naCalcada(C, 'banco', cx + s * 7, cz + 9.2, Math.PI); } else { for (let k = 0; k < 4; k++) C.arvores.push([cx + (k % 2 ? 1 : -1) * rZ.entre(6, 10), cz + (k > 1 ? 1 : -1) * rZ.entre(3, 8), rZ.entre(.6, .85), 'copa']); naCalcada(C, 'mesa', cx + 3, cz); }
  naCalcada(C, 'lixeira', x0 + BLK - 1.6, z0 + 9);
}
/* lado rico: torres de vidro ou com varanda no meio de jardins, portaria, piscina do condomínio e lojas de luxo */
function quarteiraoRico(C, rZ, rect, x0, z0, n) {
  const cx = x0 + BLK / 2, cz = z0 + BLK / 2, P = C.P, alt = () => Math.min(64, Math.max(15, P.alt[1] * rZ.entre(.7, 1.3))), cor = () => rZ.item(['#f7f5ef', '#eef1f4', '#efe6d6', '#e3e8ec', '#f3e9dd']), torre = (x, z, w, d, frente, h) => rect(x, z, w, d, h || alt(), cor(), { est: rZ.chance(.5) ? 'vidro' : 'varanda', frente, terreo: 'portaria', cobertura: 1, semente: rZ.int(1e6), cor2: rZ.item(['#c98a5a', '#3f6f8f', '#7d8a72', '#5a5f6a']) });
  const arv = P.arvore === 'palmeira' ? 'palmeira' : undefined, piscina = (x, z, w, d) => { C.piscinas.push({ x, z, w, d, y: .34 }); }; if (n % 3 === 0) { torre(cx - 13.5, cz - 3, 19, 32, 0); torre(cx + 13.5, cz - 3, 19, 32, 0); piscina(cx - 13, cz + 19, 11, 5.4); }
  else if (n % 3 === 1) { torre(cx, cz - 12, 40, 18, 0); piscina(cx - 12, cz + 9, 16, 7); rect(cx + 14, cz + 10, 11, 9, 4.2, '#f4f1ea', { est: 'vidro', frente: 0, terreo: 'portaria', semente: 5 }); }
  else { torre(cx - 9, cz - 11, 30, 20, 0); for (const k of [-1, 1]) lojinha(C, rZ, 'rico', rect(cx + k * 12.5, cz + 17, 22, 13, 8.6, cor(), { est: 'boutique', frente: 0, semente: rZ.int(1e6), cor2: '#c9a24a' })); }
  if (n % 3 < 2) { rect(cx + (n % 3 ? 0 : 0), cz + 22.5, 4, 3.4, 3.2, '#f4f1ea', { est: 'guarita', frente: 0, semente: 1 }); C.jardins.push({ x: cx, z: cz, n: n % 3 }); for (const k of [-1, 1]) { C.arvores.push([cx + k * 24, cz + 12, .8, arv], [cx + k * 24, cz - 22, .75]); naCalcada(C, 'banco', cx + k * 6, cz + 24.4, 0); } }
  else { C.jardins.push({ x: cx, z: cz, n: 2 }); C.arvores.push([cx + 14, cz - 12, 1], [cx + 20, cz - 4, .8], [cx + 20, cz - 20, .8]); } naCalcada(C, 'lixeira', x0 + BLK - 1.6, z0 + 9);
}
/* zona industrial: dois galpões de telha metálica, pátio com contêineres, tanques e a chaminé */
const CORES_GALPAO = ['#8fa3ad', '#b3b9b4', '#a65a42', '#6f8a96', '#c2a878', '#7d8f7a'], CORES_CONT = ['#c8402e', '#2a6fa8', '#e0a01e', '#3a8a5a', '#8a5a3a', '#d8d8d2'];
function quarteiraoIndustrial(C, rI, rect, x0, z0) {
  const cx = x0 + BLK / 2, cz = z0 + BLK / 2, galpao = (x, z, w, d, frente) => rect(x, z, w, d, rI.entre(8.5, 11.5), rI.item(CORES_GALPAO), { est: 'galpao', frente, terreo: 'galpao', semente: rI.int(1e6) });
  galpao(cx - 12, cz + 11, 27, 27, 0); if (rI.chance(.6)) galpao(cx + 15, cz + 13, 20, 23, 0); else for (let k = 0; k < 3; k++) { const x = cx + 8 + k * 6.6, z = cz + 14; C.industria.push({ t: 'tanque', x, z, r: 2.7, h: rI.entre(6, 9) }); C.muros.push([x - 2.5, x + 2.5, z - 2.5, z + 2.5]); }
  for (let k = 0; k < 6; k++) { const x = x0 + 9 + (k % 3) * 9, z = z0 + 6 + (k > 2 ? 6 : 0), n = 1 + rI.int(3); if (rI.chance(.2)) continue; C.industria.push({ t: 'cont', x, z, n, cores: [rI.item(CORES_CONT), rI.item(CORES_CONT), rI.item(CORES_CONT)] }); C.muros.push([x - 3.2, x + 3.2, z - 1.4, z + 1.4]); }
  if (rI.chance(.75)) { const x = cx + 18, z = cz - 14; C.industria.push({ t: 'chamine', x, z, h: rI.entre(24, 36) }); C.muros.push([x - 1.9, x + 1.9, z - 1.9, z + 1.9]); } naCalcada(C, 'cone', x0 + 6, z0 + BLK - 1.4); naCalcada(C, 'lixeira', x0 + BLK - 1.6, z0 + 9);
}
/* beira da cidade do interior: a horta com cerca e a casa do sítio */
function quarteiraoSitio(C, rI, rect, x0, z0) {
  const cx = x0 + BLK / 2, cz = z0 + BLK / 2; rect(cx - 15, cz + 15, 15, 12, 6.4, '#f4e8d0', { est: 'reboco', and: 2, frente: 0, terreo: 'casa', semente: rI.int(1e6), telhado: '#b5523b', laje: 0 }); rect(cx + 14, cz + 13, 17, 14, 8, '#a8402e', { est: 'galpao', frente: 0, terreo: 'galpao', semente: rI.int(1e6) });
  C.lavouras.push({ x: cx, z: cz - 12, w: BLK - 10, d: 25, tipo: rI.int(4) }); for (let k = 0; k < 3; k++) C.animais.push({ t: rI.item(['vaca', 'cavalo', 'galinha', 'ovelha']), x: cx - 4 + rI.entre(-2, 8), z: cz + rI.entre(5, 22), a: rI.entre(0, 6.2) }); C.arvores.push([x0 + 5, z0 + BLK - 5, .9], [x0 + BLK - 5, z0 + BLK - 6, 1]);
}
const NOMES_BALADA = ['Clube Meia-Noite', 'Neon 10', 'Pista Lunar'];
function vielasDe(cm) { let fila = 0; for (let zz = cm.z - cm.r * .84; zz < cm.z + cm.r * .84; zz += 6.6, fila++) if (fila % 4 === 2) cm.vielas.push(zz); }
const alturaDe = (m, x, z) => { const d = Math.hypot(x - m.x, z - m.z) / m.r; return d < 1 ? m.h * Math.pow(Math.cos(d * Math.PI / 2), 1.6) : 0; };
function povoar(C, cm, rc2, cores, larg) { // casas coloridas em fileiras no morro, com vielas de lado a lado e a escadaria no meio
  const viz = C.comunidades.filter(o => o !== cm && Math.hypot(o.x - cm.x, o.z - cm.z) < o.r + cm.r), alheia = (x, z) => { const y = alturaDe(cm, x, z); return viz.some(o => { const dx = Math.abs(x - o.x), dz = Math.abs(z - o.z); return alturaDe(o, x, z) > y || dx < 5.6 && dz < o.r + 3 || dx < o.r * .7 + 4 && o.vielas.some(v => Math.abs(z - v) < 5.6); }); }; // morros encostados: cada pedaço é do morro mais alto ali, e ninguém fecha a viela do vizinho
  let fila = 0; for (let zz = cm.z - cm.r * .84; zz < cm.z + cm.r * .84; zz += 6.6, fila++) { if (fila % 4 === 2) continue; // viela de lado a lado
    for (let xx = cm.x - cm.r; xx < cm.x + cm.r; xx += 6.3) { const x = xx + rc2.entre(-.5, .5), z = zz + rc2.entre(-.4, .4), d = Math.hypot(x - cm.x, z - cm.z) / cm.r; if (d > .86 || d < larg || Math.abs(x - cm.x) < 4.9) continue;
      if (viz.length && alheia(x, z)) continue; const w = rc2.entre(4.2, 5.4), p = rc2.entre(4, 5), h = rc2.entre(2.8, 3.4), and = 1 + (rc2.chance(.5) ? 1 : 0) + (d < .5 && rc2.chance(.3) ? 1 : 0), y = alturaMorro(C, x, z);
      C.barracos.push({ x, z, y, w, d: p, h, and, com: cm.k, cores: [rc2.item(cores), rc2.item(cores), rc2.item(cores)], caixa: rc2.chance(.35) }); C.muros.push([x - w / 2, x + w / 2, z - p / 2, z + p / 2]); } }
}
function festa(C, o) { // um lugar de festa ao ar livre: palco com o paredão de som, barraca de comida e o ponto para entrar na dança
  const f = { ...o, bx: o.x, bz: o.z + o.lado * 9 }, pz = o.z - o.lado * 8; C.festas.push(f); f.palco = pz; f.bar = [o.x + 14.5, o.z - o.lado * 1]; C.muros.push([o.x - 9.6, o.x + 9.6, pz - 1.7, pz + 1.7], [f.bar[0] - 1.1, f.bar[0] + 1.1, f.bar[1] - 2, f.bar[1] + 2]);
  if (o.fogo) { f.fogo = [o.x - 13, o.z + o.lado * 5]; C.muros.push([f.fogo[0] - 1, f.fogo[0] + 1, f.fogo[1] - 1, f.fogo[1] + 1]); } return f;
}
function quarteiraoOrla(C, rO, rect, cx, cz, i, n) { // frente para o leste (o mar): dois prédios altos com varanda ou duas mansões com jardim, piscina e garagem
  const mansoes = n % 3 === 1, pal = C.P.praia ? 'palmeira' : undefined;
  for (const sd of [-1, 1]) { const z = cz + sd * 14;
    if (mansoes) { const esp = rO.chance(.5) ? 1 : -1, m = { t: 'mansao', x: cx, z, esp, estilo: rO.int(3), semente: rO.int(1e6) }; C.orla.push(m);
      rect(cx - 9, z - esp * 3, 24, 15, 7.6, '#f4f1ea', { proprio: 1 }); rect(cx - 7, z + esp * 7.6, 14, 6, 3.6, '#d9d2c4', { proprio: 1 });
      C.muros.push([cx - 27, cx + 26, z - 13.4, z - 13], [cx - 27, cx + 26, z + 13, z + 13.4], [cx + 25.4, cx + 25.8, Math.min(z + esp * 4, z - esp * 13), Math.max(z + esp * 4, z - esp * 13)]); C.piscinas.push({ x: cx + 13.5, z: z - esp * 5, w: 10.4, d: 5, y: .36 }); // muro baixo; entra-se a pé pela garagem, e a piscina fica livre para o mergulho
      C.arvores.push([cx + 22.5, z - esp * 11, .62, pal], [cx + 5, z - esp * 11.4, .55, pal]); }
    else { const and = 11 + rO.int(8), t = { t: 'torre', x: cx + 7, z, w: 21, d: 20, and, h: 5 + and * 3.3, forma: (n + (sd > 0 ? 1 : 0)) % 3, cor: rO.item(['#f7f5ef', '#efe6d6', '#e4e8ec', '#f3e3d3']), cor2: rO.item(['#c98a5a', '#3f6f8f', '#8a9a7a', '#b5563f', '#5a5f6a']), semente: rO.int(1e6) }; C.orla.push(t);
      rect(t.x, t.z, t.w, t.d, t.h, t.cor, { proprio: 1 }); C.piscinas.push({ x: t.x - 24, z, w: 9.6, d: 5.6, y: .34 }); C.arvores.push([cx + 24, z - 9, .8, pal], [cx + 24, z + 9, .8, pal], [cx - 24, z, .8, pal]); } }
}

function gerar(pid, seed, cid) { // cidade cid do país pid (0 ou nada = a principal): lista de prédios, árvores, lugares e caminhos; mesma semente, mesma cidade
  const K = WF.MundoCidades ? WF.MundoCidades.info(pid, cid) : { cid: 0, tipo: 'principal', n: N0, coms: 13, P: PAISES[pid] || PAISES.br }, antes = N; medir(K.n); try { return montar(pid, K.cid ? M.hash(seed || 7, 'cidade', K.cid) : seed, K); } finally { medir(antes); }
}
function montar(pid, seed, K) {
  const P = K.P, cid = K.cid, r = M.criarRng(M.hash(seed || 7, pid)), C = { pid, cid, tipo: K.tipo, nome: P.cidade, comercio: K.comercio, industria: [], lavouras: [], animais: [], bairros: [], P, N, CELL, RUA, BLK, INI, FIM, predios: [], arvores: [], lugares: [], postes: [], muros: [], quadras: [], casinhas: [], orla: [], baladas: [], festas: [], comunidades: [], morros: [], zonas: {}, quadrinhas: [], jardins: [], piscinas: [], objetos: [], ruasV: RUAS_V.slice(0, N).concat(P.praia ? 'Avenida Beira-Mar' : 'Avenida dos Jardins'), ruasH: RUAS_H.slice(0, N + 1), rodovia: rodovia(cid ? 246 : 480) };
  const de = (N - 11) / 2, q11 = k => k.split(',').map(v => +v + de).join(','); if (WF.MundoCidades) { C.estradas = WF.MundoCidades.estradas(C); C.acessos = WF.MundoCidades.acessos(C); } else C.estradas = C.acessos = []; // q11: as posições foram pensadas numa cidade de 11 quarteirões; aqui vão para o centro da cidade de agora
  const fixos = {}, ocup = {}; for (const [k, t] of [['2,8', 'casa'], ['5,3', 'academia'], ['8,8', 'varzea'], ['2,1', 'amigos'], ['9,2', 'ct'], ['4,5', 'loja'], ['5,5', 'praca']]) fixos[q11(k)] = t;
  const troca = [['2,1', '3,1'], ['8,8', '8,7']].map(t => t.map(q11)); for (const [a, b] of troca) if (r.chance(.5) && fixos[a]) { fixos[b] = fixos[a]; delete fixos[a]; }
  const rL = M.criarRng(M.hash(seed || 7, pid, 'lojas')), blocosLoja = ['5,6', '6,4', '3,7', '1,4', '8,5', '6,1', '7,9', '1,9'].map(q11).filter(k => !fixos[k]).slice(0, (K.lojas || ORDEM_LOJAS).length / 2), usadas = {}, ordemL = K.lojas || ORDEM_LOJAS;
  blocosLoja.forEach(k => { ocup[k] = 'lojas'; }); const rO = M.criarRng(M.hash(seed || 7, pid, 'orla')); let nOrla = 0, nRico = 0; const rZ = M.criarRng(M.hash(seed || 7, pid, 'zonas'));
  ['6,5', '4,3', '7,7'].map(q11).slice(0, K.tipo === 'interior' ? 1 : 3).forEach(k => { if (!fixos[k] && !ocup[k]) ocup[k] = 'balada'; }); // três casas noturnas
  { const k = ['4,8', '3,8', '5,8'].map(q11).find(k => !fixos[k] && !ocup[k]), [i, j] = k.split(',').map(Number), x = bc(i), z = bc(j); ocup[k] = 'rodoviaria'; C.rodoviaria = { tipo: 'rodoviaria', ico: '🚌', nome: 'Rodoviária', txt: 'Ônibus para as cidades ligadas', x, z, i, j, bx: x, bz: z + BLK / 2 + 3 }; }
  const rI = M.criarRng(M.hash(seed || 7, pid, 'industria')), ehInd = (i, j) => K.tipo === 'principal' ? i > 2 && i < 7 && j < 2 : K.tipo === 'industrial' && j < 4 && i < N - 2, borda = (i, j) => !i || !j || i === N - 1 || j === N - 1, temOrla = K.tipo !== 'interior' && K.tipo !== 'industrial';
  for (const k in fixos) { const [i, j] = k.split(',').map(Number), x = bc(i), z = bc(j), tipo = fixos[k]; ocup[k] = tipo; const frente = { x, z: z + BLK / 2 + 3 }; if (tipo !== 'ct' || !cid) C.lugares.push({ tipo, ...LUGARES[tipo], ...(tipo === 'casa' && cid ? { ico: '🏨', nome: K.hotel, txt: 'Dormir, salvar e pedir o seu carro ao manobrista', hotel: 1 } : {}), x, z, bx: frente.x, bz: frente.z, i, j }); C.quadras.push({ tipo, x, z }); }
  C.lugares.push({ tipo: 'aeroporto', ...LUGARES.aeroporto, x: INI - 60, z: 0, bx: INI - 20, bz: 0 });
  const rect = (x, z, w, d, h, cor, extra) => { const b = { x, z, w, d, h, cor, ...extra }; C.predios.push(b); C.muros.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]); return b; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const k = i + ',' + j, x0 = INI + i * CELL + RUA, z0 = INI + j * CELL + RUA, cx = x0 + BLK / 2, cz = z0 + BLK / 2, tipo = ocup[k];
    for (const [px, pz] of [[x0 + 1, z0 + 1], [x0 + BLK - 1, z0 + 1], [x0 + 1, z0 + BLK - 1], [x0 + BLK - 1, z0 + BLK - 1], [tipo === 'balada' ? cx + 24 : cx + 10, z0 + BLK - 1], [x0 + BLK - 1, cz + 10]]) C.postes.push([px, pz]);
    const zq = C.zonas[k] = Math.max(0, Math.min(1, (K.zona ? K.zona[0] + (K.zona[1] - K.zona[0]) * i / (N - 1) : i / (N - 1)) + rZ.entre(-.11, .11))); // 0 = o lado mais simples (oeste), 1 = o mais rico (leste); muda aos poucos, com mistura no meio
    if (tipo === 'balada') { const n = C.baladas.length, nome = NOMES_BALADA[n]; rect(cx, cz - 5, 42, 28, 11, '#1d1830', { proprio: 1 }); C.baladas.push({ x: cx, z: cz, n, nome }); C.festas.push({ id: 'balada' + n, tipo: 'balada', nome, ico: '🪩', x: cx, z: cz + 17, lado: 1, bx: cx, bz: cz + 14 }); continue; }
    if (temOrla && i === N - 1 && (P.praia || j > 2 && j < N - 2) && !tipo) { C.zonas[k] = 1; quarteiraoOrla(C, rO, rect, cx, cz, i, nOrla++); continue; } // avenida da praia ou, sem praia, o bairro nobre
    if (tipo === 'lojas') { // duas lojas viradas para a rua e um prédio atrás
      const n0 = blocosLoja.indexOf(k) * 2, centro = 1 - Math.hypot(i - (N - 1) / 2, j - (N - 1) / 2) / (N * .62), alto = Math.max(12, P.alt[0] + (P.alt[1] - P.alt[0]) * Math.max(0, centro) * .8);
      rect(cx, cz - 13, BLK - 6, 24, alto, r.item(P.predio), { est: zq > .6 ? 'vidro' : 'comercial', frente: 1, terreo: 'servico', semente: r.int(1e6) });
      [-1, 1].forEach((sd, m) => { const lj = ordemL[n0 + m], L = LOJAS[lj], lista = L.marcas.filter(x => !usadas[x]), marca = lista.length ? rL.item(lista) : rL.item(L.marcas), x = cx + sd * 13, z = cz + 14; usadas[marca] = 1;
        rect(x, z, 24, 20, lj === 'imovel' ? 8 : 9.5, L.cor, { placa: marca, cor2: L.cor2, letra: L.letra, vitrine: L.vit, toldo: L.toldo, tipo: 'shop' });
        const nome = marca.charAt(0) + marca.slice(1).toLowerCase();
        C.lugares.push({ tipo: 'shop', loja: lj, id: 'shop' + (n0 + m), ico: L.ico, nome: `${nome} · ${L.nome}`, txt: L.txt, x, z, bx: x, bz: cz + BLK / 2 + 3, i, j }); });
      continue;
    }
    if (tipo) { // construções especiais
      if (tipo === 'rodoviaria') { rect(cx, cz - 14, 46, 14, 7, '#e8e4da', { proprio: 1 }); for (const k of [-1, 0, 1]) C.muros.push([cx + k * 15 - .5, cx + k * 15 + .5, cz + 1.5, cz + 2.5], [cx + k * 15 - .5, cx + k * 15 + .5, cz + 13.5, cz + 14.5]); for (const k of [-7.5, 7.5]) C.muros.push([cx + k - 1.4, cx + k + 1.4, cz + 2, cz + 13.4]); }
      else if (tipo === 'casa' && cid) { rect(cx - 5, cz - 6, 32, 20, K.tipo === 'interior' ? 9.5 : 18, '#f4efe3', { est: 'varanda', frente: 0, terreo: 'servico', nome: K.hotel.toUpperCase(), corLoja: '#22335c', semente: 7, telhado: P.telha > .6 ? '#b5523b' : null }); rect(cx + 19, cz - 8, 10, 12, 5, '#d9d2c4', { est: 'reboco', and: 1, frente: 0, terreo: 'casa', semente: 3, laje: 1 }); for (let a = 0; a < 6; a++) C.arvores.push([x0 + 4 + a * 9, z0 + BLK - 5, 1]); }
      else if (tipo === 'casa') { rect(cx - 6, cz - 6, 22, 16, 9, '#f4efe3', { telhado: '#b5523b', tipo: 'casa' }); rect(cx + 14, cz - 8, 10, 12, 5, '#d9d2c4', { tipo: 'garagem' }); for (let a = 0; a < 6; a++) C.arvores.push([x0 + 4 + a * 9, z0 + BLK - 5, 1]); }
      else if (tipo === 'academia') rect(cx, cz - 4, 40, 26, 11, '#2d3440', { placa: 'ACADEMIA', cor2: '#f2c230', vidro: 1, tipo });
      else if (tipo === 'ginasio') rect(cx, cz - 3, 46, 34, 14, '#d9dde3', { placa: 'GINÁSIO DE FUTSAL', cor2: '#1f5fb0', arco: 1, tipo });
      else if (tipo === 'loja') rect(cx, cz - 6, 42, 22, 9, '#e9eef2', { placa: 'CONCESSIONÁRIA', cor2: '#c8102e', vidro: 1, tipo });
      else if (tipo === 'ct') C.estadio = { x: cx, z: cz - 2, r: 24 };
      else if (tipo === 'praca') { C.praca = { x: cx, z: cz }; for (let a = 0; a < 10; a++) { const an = a / 10 * Math.PI * 2; C.arvores.push([cx + Math.cos(an) * 20, cz + Math.sin(an) * 20, 1.1]); } }
      else if (tipo === 'varzea') C.campoTerra = { x: cx, z: cz, w: 46, d: 30 };
      else if (tipo === 'amigos') C.society = { x: cx, z: cz, w: 40, d: 26 };
      continue;
    }
    if (ehInd(i, j)) { quarteiraoIndustrial(C, rI, rect, x0, z0); continue; } if (K.tipo === 'interior' && borda(i, j) && rI.chance(.6)) { quarteiraoSitio(C, rI, rect, x0, z0); continue; }
    if (r.chance(.13)) { C.quadras.push({ tipo: 'parque', x: cx, z: cz }); for (let a = 0; a < 14; a++) C.arvores.push([x0 + 4 + r.entre(0, BLK - 8), z0 + 4 + r.entre(0, BLK - 8), r.entre(.8, 1.3)]); continue; }
    if (zq < .37) { quarteiraoPopular(C, rZ, rect, x0, z0, zq); continue; } if (zq > .66) { quarteiraoRico(C, rZ, rect, x0, z0, nRico++); continue; }
    const centro = 1 - Math.hypot(i - (N - 1) / 2, j - (N - 1) / 2) / (N * .62), alto = P.alt[0] + (P.alt[1] - P.alt[0]) * Math.max(0, centro) * r.entre(.55, 1); // os prédios mais altos ficam no centro
    const lotes = r.chance(.5) ? [[0, 0, 1, 1]] : r.chance(.5) ? [[0, 0, .5, 1], [.5, 0, .5, 1]] : [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]];
    for (const [a, b, w, d] of lotes) { const W = BLK * w - 6, D = BLK * d - 6, h = Math.max(6, alto * r.entre(.55, 1.1) * (lotes.length > 2 ? .7 : 1)), casa = h < 14 && r.chance(P.telha * 1.5);
      const b2 = rect(x0 + BLK * a + 3 + W / 2, z0 + BLK * b + 3 + D / 2, W, D, h, r.item(P.predio), { telhado: casa || r.chance(P.telha * .4) ? (pid === 'jp' ? '#3a3f4a' : '#b5523b') : null, mansarda: P.mansarda && h < 30 ? 1 : 0, est: r.chance((zq - .37) * 1.6) ? 'vidro' : r.chance(.3) ? 'varanda' : h < 16 || P.mansarda || r.chance(.4) ? 'classico' : 'comercial', frente: b + d > .99 ? 0 : 1, terreo: 'servico', semente: r.int(1e6) }); if (r.chance(.75)) lojinha(C, rZ, 'centro', b2); }
    if (r.chance(.5)) naCalcada(C, 'hidrante', x0 + 1.4, z0 + 7); naCalcada(C, 'lixeira', x0 + BLK - 1.6, z0 + 9);
    if (r.chance(.5)) C.arvores.push([x0 + 1.5, z0 + BLK / 2, 1]);
  }
  for (let i = 0; i <= N; i++) for (let a = 0; a < 9; a++) C.arvores.push([INI - 40 - r.entre(0, 110), INI + r.entre(0, FIM * 2), r.entre(.9, 1.5)]); // bosque ao lado do aeroporto
  if (!cid) for (let a = 0; a < 90; a++) { const e = a % 2; C.arvores.push([e ? r.entre(268, FIM - 30) : r.entre(INI - 150, -285), FIM + r.entre(e ? 250 : 240, 455), r.entre(.9, 1.6)]); } // mata em volta do complexo do sul
  for (let a = 0; a < C.rodovia.pts.length; a += 5) { const [x, z, h] = C.rodovia.pts[a], sd = a % 10 ? 1 : -1; C.arvores.push([x - Math.sin(h) * sd * r.entre(14, 34), z + Math.cos(h) * sd * r.entre(14, 34), r.entre(.9, 1.5)]); if (a % 10 === 0) C.postes.push([x + Math.sin(h) * 9, z - Math.cos(h) * 9]); } // árvores e postes na beira da via expressa
  C.nobre = temOrla ? { x: bc(N - 1), z: bc((N - 1) / 2 + (P.praia ? 0 : 1)), z0: P.praia ? INI : bc(3) - BLK / 2, z1: P.praia ? FIM : bc(N - 3) + BLK / 2 } : null;
  { const B = (nome, i0, i1, j0, j1) => C.bairros.push({ nome, x0: INI + i0 * CELL, x1: INI + i1 * CELL + RUA, z0: INI + j0 * CELL, z1: INI + j1 * CELL + RUA }), m = Math.round(N * .33), m2 = Math.round(N * .68);
    if (K.tipo === 'principal') { B('Zona Industrial', 3, 7, 0, 2); if (temOrla) B(P.praia ? 'Orla Nobre' : 'Avenida dos Jardins', N - 1, N, P.praia ? 0 : 3, P.praia ? N : N - 2); B('Vila Operária', 0, m, 0, 5); B('Vila Popular', 0, m, 5, N); B('Centro', m, m2, 3, N - 3); B('Bairro das Acácias', m, m2, 0, N); B('Jardim Nobre', m2, N, 0, N); }
    else if (K.tipo === 'litoral') { B('Orla', N - 1, N, 0, N); B('Vila dos Pescadores', 0, m, 0, N); B('Centro', m, N, 0, N); } else if (K.tipo === 'serra') { B('Baixada', 0, m, 0, N); B('Centro Velho', m, m2, 0, N); B('Bairro dos Chalés', m2, N, 0, N); }
    else if (K.tipo === 'interior') { B('Praça da Matriz', 3, N - 3, 3, N - 3); B('Beira da Roça', 0, N, 0, N); } else { B('Distrito dos Galpões', 0, N - 2, 0, 4); B('Vila dos Operários', 0, m + 1, 4, N); B('Centro', m + 1, N, 0, N); } }
  C.porto = K.tipo === 'principal' && P.praia ? { x: FIM + 84, z: INI + 60 } : null; if (C.porto) C.pisos = [{ x0: FIM + 58, x1: FIM + 168, z0: INI + 48, z1: INI + 72, y: 1.1 }]; // cais com o navio
  if (WF.MundoCidades) for (const e of C.estradas) WF.MundoCidades.murosEstrada(C, e);
  { const rE = M.criarRng(M.hash(seed || 7, pid, 'estrada')), MC = WF.MundoCidades, fz = K.tipo === 'interior'; for (const e of C.estradas) { for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { if ((e.id === 'norte' ? -1 : 1) === sd && k === 1) continue; const p = MC.ponto(e, 96 + k * 76, 0), lx = 62 + rE.entre(0, 12), at = [e.x0 + e.dx * (96 + k * 76) - e.dz * sd * lx, e.z0 + e.dz * (96 + k * 76) + e.dx * sd * lx]; if (!cid && e.id === 'norte' && sd > 0) continue;
      const a = { x: at[0], z: at[1], w: e.dx ? 62 : 48, d: e.dx ? 48 : 62, tipo: rE.int(4), pasto: rE.chance(fz ? .4 : .55) ? 1 : 0 }; if (Math.abs(p[0] - a.x) + Math.abs(p[1] - a.z) < 40) continue; C.lavouras.push(a); if (a.pasto) for (let q = 0; q < 5; q++) C.animais.push({ t: rE.item(K.tipo === 'serra' ? ['ovelha', 'ovelha', 'cavalo'] : ['vaca', 'vaca', 'cavalo', 'ovelha']), x: a.x + rE.entre(-.42, .42) * a.w, z: a.z + rE.entre(-.42, .42) * a.d, a: rE.entre(0, 6.2) }); } }
    if (fz) for (let k = 0; k < 9; k++) { const a = { x: FIM + 60 + (k % 3) * 76, z: INI + 60 + Math.floor(k / 3) * 190 + (k % 3) * 20, w: 64, d: 90, tipo: rE.int(4), pasto: k % 4 === 1 ? 1 : 0 }; C.lavouras.push(a); if (a.pasto) for (let q = 0; q < 9; q++) C.animais.push({ t: rE.item(['vaca', 'cavalo', 'ovelha']), x: a.x + rE.entre(-28, 28), z: a.z + rE.entre(-40, 40), a: rE.entre(0, 6.2) }); } }
  if (P.praia) { for (let z = INI + 24; z < FIM; z += 38) C.postes.push([FIM + 8.6, z]); C.praia = { x0: FIM + 6, x1: FIM + 70 }; const np = Math.round(FIM / 10.6); for (let a = 0; a < np; a++) C.arvores.push([FIM + 10 + r.entre(0, 12), INI + a * (FIM * 2 / np) + r.entre(-3, 3), 1.2, 'palmeira']); }
  if (P.morro) { C.morro = { x: 120, z: INI - 190, r: 110, h: 70 }; for (let a = 0; a < 150; a++) { const an = r.entre(0, Math.PI * 2), d = Math.sqrt(r()) * 95, x = C.morro.x + Math.cos(an) * d, z = C.morro.z + Math.sin(an) * d; if (z > INI - 28) continue; C.casinhas.push([x, z, alturaMorro(C, x, z), r.item(['#e9a07a', '#f2d27a', '#9fc4e0', '#f4efe3', '#e8b0b0', '#b0d8a0', '#d9c0a0']), r.entre(3, 6)]); } }
  // comunidade: casas coloridas empilhadas num morro ao sul da cidade, vielas de escada, campinho de terra e barracas
  { const rc2 = M.criarRng(M.hash(seed || 7, pid, 'comunidade')), cm = C.comunidade = { x: -40, z: FIM + 125, r: 95, h: 44, nome: cid ? { litoral: 'Morro do Farol Velho', serra: 'Ladeira da Neblina', interior: 'Vila da Colheita', industrial: 'Morro da Caldeira' }[K.tipo] : pid === 'br' ? 'Morro da Alegria' : pid === 'pt' ? 'Bairro da Esperança' : pid === 'mx' ? 'Colonia Esperanza' : 'Comunidade Esperança' }, cores = ['#e9a07a', '#f2d27a', '#9fc4e0', '#f4efe3', '#e8b0b0', '#b0d8a0', '#d9c0a0', '#e46b5c', '#5cb3e4', '#f2c94c', '#c9a0e0', '#ff9a5e'];
    Object.assign(cm, { lado: -1, vielas: [], cores }); C.comunidades = [cm].concat(outras(cid, K.coms, rc2).map((o, k) => ({ ...o, cores: CORES_COM[k % CORES_COM.length], vielas: [] }))); C.comunidades.forEach((c, k) => { c.k = k; vielasDe(c); }); C.ruasTerra = [].concat(...C.comunidades.map(c => c.rua || [])); C.morros = (C.morro ? [C.morro] : []).concat(C.comunidades);
    C.barracos = []; C.comunidades.forEach((c, k) => { povoar(C, c, k ? M.criarRng(M.hash(seed || 7, pid, 'comunidade', k)) : rc2, c.cores, k ? .12 : .07); const lx = c.largo ? c.largo[0] : k ? c.x : c.x + 36, lz = c.largo ? c.largo[1] : k ? c.z + c.lado * (c.r + 12) : FIM + 19; festa(C, { id: 'comu' + k, tipo: 'comunidade', com: k, nome: 'Festa · ' + c.nome, ico: '🎶', x: lx, z: lz, lado: c.lado }); });
    festa(C, { id: 'praia', tipo: 'praia', nome: P.praia ? 'Luau na praia' : 'Luau no gramado', ico: '🔥', x: FIM + 46, z: 38, lado: 1, fogo: 1 });
    C.campinho = { x: cm.x + 105, z: FIM + 50, w: 34, d: 22 };
    C.lugares.push({ tipo: 'comunidade', ...LUGARES.comunidade, nome: cm.nome, x: cm.x, z: cm.z, bx: cm.x, bz: FIM + 22 });
    C.lugares.push({ tipo: 'campinho', ...LUGARES.campinho, x: C.campinho.x, z: C.campinho.z, bx: C.campinho.x, bz: C.campinho.z - C.campinho.d / 2 - 4 });
    C.barracas = [];
    const barraca = (tipo, x, z, cx, cz) => { const B = BARRACAS[tipo]; C.barracas.push({ tipo, x: cx, z: cz, cor: B.cor }); C.muros.push([cx - 1.3, cx + 1.3, cz - .8, cz + .8]); C.lugares.push({ tipo: 'barraca', barraca: tipo, ico: B.ico, nome: B.nome, txt: LUGARES.barraca.txt, x: cx, z: cz, bx: x, bz: z }); };
    if (C.praca) barraca('pastel', C.praca.x + 16, C.praca.z + BLK / 2 + 3, C.praca.x + 16, C.praca.z + BLK / 2 - 2);
    barraca('acai', cm.x - 18, FIM + 22, cm.x - 18, FIM + 18);
    barraca('lanche', C.campinho.x + 23, C.campinho.z - 8, C.campinho.x + 23, C.campinho.z - 4); }
  C.arvores = C.arvores.filter(a => !(noAsfalto(C, a[0], a[1], 10) || C.campinho && Math.hypot(a[0] - C.campinho.x, a[1] - C.campinho.z) < 26 || C.comunidades.some((c, k) => k && Math.hypot(a[0] - c.x, a[1] - c.z) < c.r + 3) || Math.max(Math.abs(a[0]), Math.abs(a[1])) > FIM - 8 && C.ruasTerra.some(([x0, z0, x1, z1]) => a[0] > Math.min(x0, x1) - 6 && a[0] < Math.max(x0, x1) + 6 && a[1] > Math.min(z0, z1) - 6 && a[1] < Math.max(z0, z1) + 6) || C.lavouras.some(l => Math.abs(a[0] - l.x) < l.w / 2 + 2 && Math.abs(a[1] - l.z) < l.d / 2 + 2 && !(a[0] > INI && a[0] < FIM && a[1] > INI && a[1] < FIM)) || C.estradas.some(e => e.posto && Math.hypot(a[0] - e.posto.x, a[1] - e.posto.z) < 30) || C.porto && Math.abs(a[0] - C.porto.x) < 90 && Math.abs(a[1] - C.porto.z) < 20 || C.festas.some(f => f.tipo !== 'balada' && Math.hypot(a[0] - f.x, a[1] - f.z) < 23)));
  C.postes = C.postes.filter(p => Math.abs(p[0]) < FIM && Math.abs(p[1]) < FIM || !C.estradas.concat(C.acessos).some(e => e.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 9)));
  const [ic, jc] = [2 + de, 8 + de]; C.marco = P.marco; C.spawn = { x: bc(ic), z: bc(jc) + BLK / 2 + 5 };
  const zv = bc(jc) + BLK / 2; C.vagas = [[bc(ic) + 18, zv + 2, 0], [bc(ic) + 26, zv + 2, 0], [bc(ic) + 34, zv + 2, 0], [bc(ic) - 18, zv + 2, 0], [bc(ic) - 26, zv + 2, 0], [bc(ic) + 18, zv + 14, 0], [bc(ic) + 26, zv + 14, 0], [bc(ic) + 34, zv + 14, 0], [bc(ic) - 18, zv + 14, 0], [bc(ic) - 26, zv + 14, 0]];
  return C;
}
function alturaMorro(C, x, z) { let y = 0; for (const m of C.morros) { const d = Math.hypot(x - m.x, z - m.z) / m.r; if (d < 1) y = Math.max(y, m.h * Math.pow(Math.cos(d * Math.PI / 2), 1.6)); } if (C.pisos) for (const p of C.pisos) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) y = Math.max(y, p.y * Math.min(1, (x - p.x0) / 6)); return y; }
function bate(C, x, z, raio) { // devolve o empurrão para fora dos prédios, ou null
  if (Math.abs(x) > C.FIM + 700 || Math.abs(z) > C.FIM + 700) return { x: -Math.sign(x) * 2, z: -Math.sign(z) * 2 }; let out = null;
  if (!C._g || C._n > C.muros.length) { C._g = new Map(); C._n = 0; } for (; C._n < C.muros.length; C._n++) { const w = C.muros[C._n]; for (let a = Math.floor((w[0] - 5) / 32); a <= Math.floor((w[1] + 5) / 32); a++) for (let b = Math.floor((w[2] - 5) / 32); b <= Math.floor((w[3] + 5) / 32); b++) { const k = a * 1000 + b, l = C._g.get(k); if (l) l.push(w); else C._g.set(k, [w]); } } // a cidade é grande: só olha os muros do pedaço onde está
  for (const [x0, x1, z0, z1] of raio > 5 ? C.muros : C._g.get(Math.floor(x / 32) * 1000 + Math.floor(z / 32)) || []) { if (x < x0 - raio || x > x1 + raio || z < z0 - raio || z > z1 + raio) continue; const dx1 = x - (x0 - raio), dx2 = (x1 + raio) - x, dz1 = z - (z0 - raio), dz2 = (z1 + raio) - z, m = Math.min(dx1, dx2, dz1, dz2);
    out = m === dx1 ? { x: -dx1, z: 0 } : m === dx2 ? { x: dx2, z: 0 } : m === dz1 ? { x: 0, z: -dz1 } : { x: 0, z: dz2 }; return out; }
  if (C.estadio && Math.hypot(x - C.estadio.x, z - C.estadio.z) < C.estadio.r + raio) { const a = Math.atan2(z - C.estadio.z, x - C.estadio.x), d = C.estadio.r + raio - Math.hypot(x - C.estadio.x, z - C.estadio.z); return { x: Math.cos(a) * d, z: Math.sin(a) * d }; }
  return null;
}
function perto(C, x, z, d) { let m = null, md = d || 9; for (const l of C.lugares) { const q = Math.hypot(l.bx - x, l.bz - z); if (q < md) { md = q; m = l; } } return m; }
function hora(t) { const h = Math.floor(t) % 24, m = Math.floor((t % 1) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
function luz(t) { const h = t % 24; return h < 5 || h > 20 ? 0 : h < 7 ? (h - 5) / 2 : h > 18 ? (20 - h) / 2 : 1; } // 0 noite, 1 dia
const CONVITES = [
  { tipo: 'varzea', ico: '⚽', txt: t => `O ${t} te chamou para o Campeonato de Várzea do bairro. Tem troféu e churrasco!` },
  { tipo: 'amigos', ico: '👥', txt: () => 'Racha dos amigos no society hoje. Quem perder paga o açaí!' },
  { tipo: 'academia', ico: '🏋️', txt: () => 'Seu personal: "Treino de perna hoje, sem desculpa!"' },
  { tipo: 'varzea', ico: '🏆', txt: t => `Final de várzea: o ${t} quer você no time. Campo lotado!` },
  { tipo: 'campinho', ico: '🥅', txt: () => 'A molecada da comunidade te chamou para a pelada no campinho. Leva a bola!' },
  { tipo: 'comunidade', ico: '🏘️', txt: () => 'A associação de moradores pediu ajuda para a festa das crianças da comunidade.' },
  { tipo: 'varzea', ico: '👀', txt: t => `Clássico do bairro hoje no campo de várzea: ${t} em campo. Vale ir assistir!` },
  { tipo: 'shop', ico: '🔥', txt: () => 'Liquidação na cidade: cada loja tem uma oferta do dia 30% mais barata. Corre!' }
];
function convite(r, vz) { const c = r.item(CONVITES); return { tipo: c.tipo, ico: c.ico, txt: c.txt(r.item(vz)[0]), id: Math.floor(r() * 1e9) }; }
WF.MundoAberto = Object.assign(WF.MundoAberto || {}, { COMERCIO, PAISES, DE_PAIS, LUGARES, VEICULOS, LOJAS, BARRACAS, SEGURANCA, ROUBADOS, rouboCT, itensLoja, ITEM, promo, preco, gerar, bate, noRodo, noAsfalto, perto, hora, luz, alturaMorro, convite, usar, rc, bc, N, CELL, RUA, BLK, INI, FIM });
})(typeof window !== 'undefined' ? window : globalThis);
