/* Times e jogadores fictícios (seção 8). Todos os nomes são inventados. */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor;

const PERSONALIDADES = ['Líder', 'Frio', 'Nervoso', 'Decisivo', 'Briguento', 'Equilibrado', 'Equilibrado', 'Equilibrado'];
const NOMES = ['Adriano','Alan','Breno','Bernardo','Cauã','César','Danilo','Diego','Edson','Elias','Enzo','Fábio','Felipe','Gabriel','Gilson','Heitor','Henrique','Igor','Ivan','Jonas','Juliano','Kauê','Léo','Lucas','Luan','Marcelo','Matheus','Natan','Nilton','Otávio','Paulo','Pedro','Renan','Ruan','Samuel','Sérgio','Thales','Ulisses','Vinícius','Vítor','Wallace','Wesley','Yuri','Zeca'];
const SOBRENOMES = ['Alencar','Amaral','Assis','Azevedo','Barreto','Bastos','Batista','Bezerra','Borges','Camargo','Campos','Castilho','Cordeiro','Couto','Dantas','Duarte','Esteves','Falcão','Farias','Figueira','Fontes','Freitas','Galvão','Gouveia','Guedes','Leal','Macedo','Maia','Matos','Medeiros','Menezes','Moraes','Moura','Neves','Nogueira','Paiva','Peixoto','Prado','Queiroz','Rangel','Rezende','Rocha','Sampaio','Siqueira','Tavares','Toledo','Valente','Vasques','Viana','Xavier'];

// força: [ataque, meio, defesa, goleiro]
const TIMES = [
  { id: 'porto', nome: 'Porto Azul FC', sigla: 'PAZ', forca: [78, 74, 72, 75], formacao: '4-3-3', cor: '#1f6feb', cor2: '#ffffff', estadio: 'Arena do Cais', capacidade: 42000, rival: 'estrela',
    destaques: [
      { nome: 'Rafael Mendes', pos: 'ATA', num: 9, pers: 'Decisivo', attr: { fin: 85, vel: 82, fri: 80 } },
      { nome: 'Caio Brandão', pos: 'MEI', num: 10, pers: 'Líder', attr: { pas: 84, vis: 86, dri: 78 } },
      { nome: 'Tiago Lemos', pos: 'ZAG', num: 3, pers: 'Briguento', attr: { des: 80, cab: 82, for: 83 } },
      { nome: 'Murilo Santana', pos: 'GOL', num: 1, pers: 'Frio', attr: { ref: 76, pen: 70 } }] },
  { id: 'estrela', nome: 'Estrela do Norte', sigla: 'EST', forca: [72, 76, 77, 80], formacao: '4-4-2', cor: '#d62839', cor2: '#ffd166', estadio: 'Estádio Aurora', capacidade: 38000, rival: 'porto',
    destaques: [
      { nome: 'Anderson Pires', pos: 'ATA', num: 9, pers: 'Nervoso', attr: { fin: 80, cab: 84, for: 80 } },
      { nome: 'Joaquim Reis', pos: 'MEI', num: 8, pers: 'Líder', attr: { pas: 82, res: 85, vis: 79 } },
      { nome: 'Davi Cardoso', pos: 'ZAG', num: 4, pers: 'Frio', attr: { des: 84, pos: 83 } },
      { nome: 'Bruno Teixeira', pos: 'GOL', num: 1, pers: 'Decisivo', attr: { ref: 82, pen: 84, aer: 78 } }] },
  { id: 'serra', nome: 'Serra Verdejante', sigla: 'SVE', forca: [74, 73, 74, 74], formacao: '4-2-3-1', cor: '#1b9e4b', cor2: '#f4f4f4', estadio: 'Recanto da Serra', capacidade: 27000, rival: 'vale', destaques: [] },
  { id: 'vale', nome: 'Vale Dourado', sigla: 'VDO', forca: [71, 72, 70, 73], formacao: '4-4-2', cor: '#f2b705', cor2: '#1c1c1c', estadio: 'Campo das Minas', capacidade: 24000, rival: 'serra', destaques: [] },
  { id: 'trovao', nome: 'Trovão da Planície', sigla: 'TRO', forca: [76, 70, 69, 71], formacao: '3-5-2', cor: '#6f3fc4', cor2: '#ffffff', estadio: 'Ninho do Trovão', capacidade: 31000, rival: 'ferro', destaques: [] },
  { id: 'ferro', nome: 'Ferro e Brasa', sigla: 'FEB', forca: [68, 71, 76, 75], formacao: '5-3-2', cor: '#2b2b33', cor2: '#ff6b35', estadio: 'Forja Municipal', capacidade: 22000, rival: 'trovao', destaques: [] },
  { id: 'maresia', nome: 'Maresia Clube', sigla: 'MAR', forca: [70, 74, 69, 70], formacao: '4-3-3', cor: '#17b1a4', cor2: '#08313a', estadio: 'Estádio das Dunas', capacidade: 19000, rival: 'colina', destaques: [] },
  { id: 'colina', nome: 'Leões da Colina Alta', sigla: 'LCA', forca: [67, 68, 70, 69], formacao: '4-4-2', cor: '#f5f5f5', cor2: '#9b1c31', estadio: 'Toca da Colina', capacidade: 16000, rival: 'maresia', destaques: [] }
];

// ---------- demais clubes: nome|sigla|cor|cor secundária|estádio ----------
const DIVISOES = ['A', 'B', 'C', 'D'], NIVEL_DIV = [75, 68, 62, 56], CAP_DIV = [34000, 16000, 8000, 4000];
TIMES.forEach((t, i) => t.div = i < 6 ? 0 : 1);
(`A
Guardiões do Planalto|GUP|#c9a227|#1b2a4a|Esplanada do Planalto
Tubarões da Enseada|TUB|#0b4f8a|#e8eef2|Arena Enseada
Imperial da Serra|IMS|#7a1f3d|#f0d9a0|Palácio da Serra
Real Jacarandá|RJA|#5b2a86|#f4e9ff|Jardim do Jacarandá
Onça Pintada FC|ONP|#e08a00|#17130a|Toca da Onça Brava
Costa Dourada EC|CDO|#ffcf33|#0a3d62|Estádio do Farol
União Ipezeiro|UIP|#d4a900|#1e6b3a|Campo dos Ipês
Vitória-Régia FC|VRG|#0f8a5f|#ff9ecb|Arena das Águas
Pampa Forte|PAF|#8c1c13|#e7e0c9|Estádio do Minuano
Gavião do Cerrado|GAC|#b5541c|#ffffff|Ninho do Cerrado
Litoral Unido|LIU|#19a3b8|#ffffff|Beira-Mar Arena
Capital Nova|CAN|#222f5b|#f2f2f2|Arena Capital
Porto dos Navegantes|PNA|#123a5a|#f25f4c|Cais dos Navegantes
Estação Ferroviária Azul|EFA|#2f5fb3|#c7d0da|Pátio dos Trilhos
B
Araucária do Sul|ARS|#1f5132|#c9e265|Pinheiral
Cachoeira Branca|CBR|#e9f2f7|#1277a8|Estádio da Queda
Boiadeiros do Oeste|BOE|#6b3e1d|#f2d7a6|Arena do Laço
Jangadeiros FC|JAN|#f4efe1|#c9302c|Estádio das Velas
Sabiá Laranjeira|SAB|#d9622b|#4b2a14|Pomar Municipal
Mandacaru EC|MND|#3c8d40|#e33b2e|Estádio do Sertão
Barranco Vermelho|BAV|#a32020|#111111|Barranco Arena
Lagoa Serena|LAS|#4b9cd3|#0f2b46|Margem da Lagoa
Minério Forte|MIF|#4a4e57|#e2a03f|Estádio da Mina
Ribeirão das Pedras|RIP|#5e7f8a|#f0f0f0|Campo das Pedras
Canavial FC|CNV|#87a922|#3b2f14|Usina Velha
Dragões da Ilha|DRI|#c1121f|#1fa35c|Caverna da Ilha
Alvorada Paulina|ALP|#f08a4b|#23395b|Estádio Alvorada
Coqueiral AC|COQ|#0d7d4d|#fff4cf|Coqueiral Park
Cometa do Interior|CMI|#141b41|#f5c518|Observatório
Tropeiros da Mata|TRM|#54432b|#b8d8a0|Pouso dos Tropeiros
Baluarte Baiacu|BAB|#e3b505|#1d4e89|Forte do Mar
Rio Manso EC|RIM|#2a6f97|#d6ecf5|Estádio da Ponte
C
Pedra Azulada|PED|#3a6ea5|#e6e6e6|Estádio do Mirante
Seringueiros FC|SER|#14532d|#f5f5dc|Campo do Seringal
Vaqueiros da Caatinga|VAQ|#b08d57|#3d1f0d|Arena do Gibão
Operários da Olaria|OPO|#b5462f|#f3e2cf|Forno Municipal
Maré Cheia|MCH|#0077a3|#ffd08a|Estádio da Maré
Tamanduá FC|TMD|#3f3f46|#e5c07b|Formigueiro
Pioneiros da Chapada|PIC|#8a3324|#e9c46a|Alto da Chapada
Garça Branca|GAR|#f7f7f7|#2d936c|Estádio do Brejo
Cruzeta do Norte|CRN|#26547c|#ef476f|Campo da Cruzeta
Bananal EC|BAN|#f6d743|#2a9d4a|Estádio do Cacho
Sentinela FC|SEN|#1d2d44|#b0c4b1|Torre de Vigia
Catavento AC|CTV|#e76f51|#264653|Morro dos Ventos
Cafezal Esporte|CFZ|#4e2a1e|#d9c2a3|Terreiro Grande
Água Funda|AGF|#0a4c6a|#8ee3ef|Poço Fundo
Lobos da Campina|LOC|#6c757d|#111827|Alcateia
Salineiros|SAL|#eef1f4|#d1495b|Estádio das Salinas
Vila Aurora|VIA|#ef8354|#4f5d75|Vila Aurora
Juazeiro Verde|JZV|#2b9348|#eeef20|Sombra do Juazeiro
Carcará FC|CRC|#7f1d1d|#fafaf9|Serra do Carcará
Mangue Alto|MAL|#31572c|#d4a373|Estádio do Caranguejo
D
Poeira Vermelha|POV|#b23a48|#fcd5ce|Terrão
Quatro Colinas|QCO|#577590|#f9c74f|Campo da Colina
Sapucaia EC|SAP|#7b2cbf|#e0aaff|Estádio Sapucaia
Pescadores da Barra|PBR|#005f73|#e9d8a6|Campo da Barra
Esperança da Várzea|ESV|#38b000|#ffffff|Campo da Várzea
Moinho Velho|MOV|#a98467|#432818|Estádio do Moinho
Taquaral FC|TAQ|#588157|#dad7cd|Taquaral
Faísca Esporte|FAI|#ff5400|#1a1a1a|Campo da Faísca
Beija-Flor da Mata|BFM|#06a77d|#d5c67a|Jardim Municipal
Ventania AC|VEN|#8ecae6|#023047|Campo do Vento
Barro Preto|BPR|#2b2118|#e0c097|Barro Preto
Umbuzeiro|UMB|#9a8c98|#22223b|Estádio do Umbu
Ponte de Pedra|PPE|#6b705c|#ffe8d6|Campo da Ponte
Curió FC|CUR|#9d0208|#ffba08|Gaiola Aberta
Lampião do Agreste|LAG|#bc6c25|#fefae0|Estádio do Agreste
Nascente EC|NAS|#48cae4|#03045e|Olho d'Água
Trigal do Sul|TRS|#e9c46a|#6a4c1c|Campo do Trigal
Caiçara Unidos|CAU|#f4a261|#1d3557|Praia Grande Velha
Jatobá FC|JAT|#5f0f40|#fb8b24|Estádio Jatobá
Rosa dos Ventos|RDV|#d81159|#ffffff|Campo do Norte`).split('\n').reduce((d, l) => {
  if (l.length === 1) return DIVISOES.indexOf(l);
  const [nome, sigla, cor, cor2, estadio] = l.split('|'), id = nome.normalize('NFD').toLowerCase().replace(/[^a-z]/g, ''), r = M.criarRng(M.hash('clube', id)), n = TIMES.filter(t => t.div === d).length;
  const base = NIVEL_DIV[d] + 3 - Math.round(n * .3), f = () => base + r.int(5) - 2;
  TIMES.push({ id, nome, sigla, forca: [f(), f(), f(), f()], formacao: r.item(['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2']), cor, cor2, estadio, capacidade: Math.round(CAP_DIV[d] * r.entre(.7, 1.4) / 500) * 500, rival: null, destaques: [], div: d });
  return d;
}, 0);
DIVISOES.forEach((_, d) => { const v = TIMES.filter(t => t.div === d && !t.rival && t.id !== 'colina' && t.id !== 'maresia'); for (let i = 0; i + 1 < v.length; i += 2) { v[i].rival = v[i + 1].id; v[i + 1].rival = v[i].id; } });

const BASE8 = JSON.parse(JSON.stringify(TIMES.slice(0, 8))); // times de referência da calibragem: não mudam com o pacote de nomes
// ---------- árbitros fictícios ----------
const ARBITROS = [
  ['Aristides Pontes', .9, .55, 'Linha-dura: cartão na primeira falta'], ['Belmiro Saldanha', .15, .4, 'Deixa o jogo correr'], ['Clarice Monteverde', .55, .5, 'Equilibrada e firme'],
  ['Dorival Quintela', .75, .9, 'Rigoroso, marca muito pênalti'], ['Eunice Barcelar', .35, .25, 'Conversa antes de punir'], ['Firmino Abranches', .5, .75, 'Atento a tudo dentro da área'],
  ['Geni Lustosa', .8, .3, 'Muitos cartões, poucos pênaltis'], ['Horácio Vilarim', .45, .5, 'Regular do começo ao fim'], ['Iracema Goulart', .6, .65, 'Não aceita reclamação'],
  ['Jurandir Meireles', .25, .7, 'Tolerante no meio, rígido na área'], ['Leocádio Brum', .95, .8, 'O mais temido do país'], ['Marlene Seixas', .4, .4, 'Discreta, quase não aparece'],
  ['Nestor Cavalheiro', .65, .45, 'Segue a regra ao pé da letra'], ['Odete Trancoso', .3, .55, 'Dá vantagem sempre que pode']
].map(([nome, rigor, pen, estilo]) => ({ nome, rigor, pen, estilo }));

// média e variação de cada atributo em relação ao nível do setor
const PERFIL = {
  GOL: { vel: -24, res: -14, for: -2, pas: -16, dri: -34, fin: -50, cru: -44, des: -44, cab: -40, vis: -16, pos: 0, fri: -2, agr: -24, ref: 1, aer: 0, pen: -2 },
  ZAG: { vel: -5, res: 0, for: 4, pas: -8, dri: -18, fin: -30, cru: -24, des: 2, cab: 3, vis: -12, pos: 1, fri: -4, agr: 0, ref: -50, aer: -50, pen: -50 },
  LAT: { vel: 5, res: 5, for: -3, pas: -2, dri: -3, fin: -22, cru: 2, des: 0, cab: -12, vis: -6, pos: -1, fri: -6, agr: -6, ref: -50, aer: -50, pen: -50 },
  MEI: { vel: -2, res: 2, for: -6, pas: 2, dri: 1, fin: -8, cru: -2, des: -5, cab: -14, vis: 1, pos: -2, fri: -1, agr: -8, ref: -50, aer: -50, pen: -50 },
  ATA: { vel: 2, res: -3, for: 0, pas: -8, dri: 0, fin: 1, cru: -8, des: -34, cab: -1, vis: -8, pos: 0, fri: 0, agr: -8, ref: -50, aer: -50, pen: -50 }
};
const ELENCO = ['GOL','ZAG','ZAG','LAT','LAT','MEI','MEI','MEI','MEI','ATA','ATA','ATA','ZAG','MEI','GOL','ZAG','LAT','LAT','MEI','ATA','MEI','ZAG'];
const NUMEROS = [1, 3, 4, 2, 6, 5, 8, 10, 7, 9, 11, 17, 13, 18, 12, 14, 16, 22, 20, 19, 15, 23];

const PRINCIPAIS = { GOL: ['ref', 'pos', 'aer', 'pen'], ZAG: ['des', 'pos', 'for', 'vel', 'cab'], LAT: ['des', 'pos', 'for', 'vel', 'cru', 'res'], MEI: ['pas', 'vis', 'res', 'des', 'dri', 'cru'], ATA: ['fin', 'dri', 'vel', 'pos', 'cab'] };
const nomeNovo = (rng, pais) => { const p = api.POOLS[pais]; return rng.item(p ? p[0] : NOMES) + ' ' + rng.item(p ? p[1] : SOBRENOMES); };
function criarJogador(id, pos, nivel, idade, rng, pais) { // base, reposições e jogadores livres
  const attr = {}; for (const a in PERFIL[pos]) attr[a] = Math.round(M.clamp(nivel + PERFIL[pos][a] + rng.entre(-5, 5), 12, 92));
  const esq = 20 + rng.int(45), centro = 5 + rng.int(18);
  const j = { id, num: 0, nome: nomeNovo(rng, pais), pos, pers: rng.item(PERSONALIDADES), idade, attr, tend: [esq, centro, 100 - esq - centro], moral: 70, cond: 100, forma: 50, pele: rng.int(5), cabelo: rng.int(4), suspenso: 0, lesao: 0, amarelos: 0, notas: [], jogos: 0 };
  j.pot = Math.min(92, M.geral(j) + (idade < 24 ? rng.int(26 - idade) : 0)); return j;
}
function criarTime(def, seed) {
  const rng = M.criarRng(M.hash(seed, def.id)), usados = {};
  const nivel = { ATA: def.forca[0], MEI: def.forca[1], ZAG: def.forca[2], LAT: def.forca[2], GOL: def.forca[3] };
  const t = { id: def.id, nome: def.nome, sigla: def.sigla, formacao: def.formacao, cor: def.cor, cor2: def.cor2, estadio: def.estadio, capacidade: def.capacidade, rival: def.rival, jogadores: [] };
  const faltam = def.destaques.slice(), fixos = {};
  const nums = NUMEROS.slice(); // números dos destaques têm prioridade
  ELENCO.forEach((pos, i) => {
    const k = faltam.findIndex(d => d.pos === pos), d = k >= 0 ? faltam.splice(k, 1)[0] : null;
    if (d && nums[i] !== d.num) { const o = nums.indexOf(d.num); if (o >= 0) nums[o] = nums[i]; nums[i] = d.num; }
    let nome; do nome = rng.item(NOMES) + ' ' + rng.item(SOBRENOMES); while (usados[nome]); usados[nome] = 1;
    const reserva = i >= 11 ? -5 : 0, attr = {};
    for (const a in PERFIL[pos]) attr[a] = Math.round(M.clamp(nivel[pos] + PERFIL[pos][a] + reserva + rng.entre(-6, 6), 12, 92));
    const esq = 20 + rng.int(45), centro = 5 + rng.int(18);
    const j = { id: def.id + '_' + String(i + 1).padStart(2, '0'), num: 0, nome: d ? d.nome : nome, pos, pers: d ? d.pers : rng.item(PERSONALIDADES), idade: 18 + rng.int(17),
      attr: Object.assign(attr, d && d.attr), tend: [esq, centro, 100 - esq - centro], moral: 70, cond: 100, forma: 50, pele: rng.int(5), cabelo: rng.int(4) };
    fixos[j.id] = d ? d.attr : {};
    t.jogadores.push(j);
  });
  t.jogadores.forEach((j, i) => j.num = nums[i]);
  // ajusta o elenco para que a força calculada bata com a força da tabela
  const alvo = { ataque: def.forca[0], meio: def.forca[1], defesa: def.forca[2], goleiro: def.forca[3] };
  const grupos = { ataque: [['ATA'], ['fin', 'dri', 'vel', 'pos']], meio: [['MEI'], ['pas', 'vis', 'res', 'des']], defesa: [['ZAG', 'LAT'], ['des', 'pos', 'for', 'vel']], goleiro: [['GOL'], ['ref', 'pos', 'aer']] };
  for (let n = 0; n < 40; n++) {
    const f = M.forcaTime(t, def.formacao); let ok = true;
    for (const k in grupos) {
      const dif = alvo[k] - f[k]; if (!dif) continue; ok = false;
      for (const j of t.jogadores) if (grupos[k][0].includes(j.pos)) for (const a of grupos[k][1]) if (!(a in fixos[j.id])) j.attr[a] = M.clamp(j.attr[a] + Math.sign(dif), 12, 95);
    }
    if (ok) break;
  }
  const r2 = M.criarRng(M.hash(seed, def.id, 'potencial')); t.div = def.div;
  t.jogadores.forEach(j => j.pot = Math.min(93, M.geral(j) + (j.idade < 24 ? 1 + r2.int(27 - j.idade) : 0)));
  if (def.pais) t.pais = def.pais; if (def.elenco) conhecidos(t, def, r2);
  return t;
}
function conhecidos(t, def, rng) { // põe os nomes conhecidos no elenco e ajusta a força de quem tem nota definida
  if (api.POOLS[def.pais]) t.jogadores.forEach(j => j.nome = nomeNovo(rng, def.pais)); let n = 22;
  for (const pos in def.elenco) {
    const lista = def.elenco[pos], v = t.jogadores.filter(j => j.pos === pos).sort((a, b) => M.geral(b) - M.geral(a));
    while (v.length < lista.length && n < 27) { const j = criarJogador(t.id + '_' + ++n, pos, def.forca[3] - 4, 20 + rng.int(9), rng, def.pais); j.num = n + 3; t.jogadores.push(j); v.push(j); }
    const notas = lista.map(x => x.g).filter(Boolean), teto = notas.length ? Math.min(...notas) - 1 : 99; // quem não tem nota fica abaixo de quem tem
    v.forEach((j, i) => { if (!lista[i] || !lista[i].g) for (let k = 0; M.geral(j) > teto - (i >= lista.length ? 1 : 0) && k < 60; k++) for (const a of PRINCIPAIS[pos]) j.attr[a] = M.clamp(j.attr[a] - 1, 12, 97); });
    lista.slice(0, v.length).forEach((x, i) => {
      const j = v[i]; j.nome = x.nome; j.idade = x.idade || (x.g ? M.clamp(j.idade, 23, 30) : M.clamp(j.idade, 20, 31));
      for (let k = 0; x.g && M.geral(j) !== x.g && k < 60; k++) { const d = Math.sign(x.g - M.geral(j)); for (const a of PRINCIPAIS[pos]) j.attr[a] = M.clamp(j.attr[a] + d, 12, 97); }
      const g = M.geral(j); j.pot = j.idade <= 20 ? Math.min(95, g + 6 + rng.int(5)) : j.idade <= 23 ? Math.min(94, g + 2 + rng.int(4)) : g; if (x.g >= 86 && j.pers === 'Nervoso') j.pers = 'Decisivo';
    });
  }
}
function criarTimes(seed, n) { return (n ? BASE8 : TIMES).slice(0, n).map(t => criarTime(t, seed === undefined ? 2026 : seed)); }

const CLIMAS = { sol: '☀️ Sol', nublado: '☁️ Nublado', chuva: '🌧️ Chuva', calor: '🥵 Calor forte', noite: '🌙 Noite' };
function sortearClima(rng) { return rng.peso(['sol', 'nublado', 'chuva', 'calor', 'noite'], c => ({ sol: 3, nublado: 2.5, chuva: 1.6, calor: 1, noite: 3 }[c])); }

const POS_NOME = { GOL: 'Goleiro', ZAG: 'Zagueiro', LAT: 'Lateral', MEI: 'Meia', ATA: 'Atacante' };
const ATTR_NOME = { vel: 'Velocidade', res: 'Resistência', for: 'Força', pas: 'Passe', dri: 'Drible', fin: 'Finalização', cru: 'Cruzamento', des: 'Desarme', cab: 'Cabeceio', vis: 'Visão de jogo', pos: 'Posicionamento', fri: 'Frieza', agr: 'Agressividade', ref: 'Reflexo', aer: 'Jogo aéreo', pen: 'Pênaltis' };

const api = { LIGAS: DIVISOES.map((d, i) => ({ id: d, nome: 'Série ' + d, pais: 'Brasil', ...(i ? { sobe: i - 1, sobem: 4 } : {}), ...(i < 3 ? { desce: i + 1, caem: 4 } : {}) })), POOLS: {}, VAGAS_MUNDIAL: null, DIVISOES, NIVEL_DIV, ARBITROS, PRINCIPAIS, criarJogador, criarTime, TIMES, criarTimes, CLIMAS, sortearClima, POS_NOME, ATTR_NOME, PERSONALIDADES };
raiz.WFM.Dados = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
