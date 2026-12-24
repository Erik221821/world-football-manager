/* CIDADES E OBRAS: em que cidade cada clube joga (nome e paisagem) e a fila de inaugurações dos departamentos.
   Só regras: o desenho em 3D fica em cidade3d.js. Clube que não está na lista ganha uma paisagem sorteada pelo país, sempre a mesma. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM;
/* paisagens: rio (praia com morros), praia, porto (cais e guindastes), metropole, historica (torres e telhados), serra, campo, neve, deserto */
const LISTA = `Rio de Janeiro|rio|Flamengo,Fluminense,Vasco da Gama,Botafogo
Volta Redonda|serra|Volta Redonda
São Paulo|metropole|São Paulo,Palmeiras,Corinthians,Portuguesa
Santos|praia|Santos
Santo André|metropole|Santo André
São Bernardo do Campo|metropole|São Bernardo
Campinas|metropole|Ponte Preta,Guarani
Ribeirão Preto|campo|Botafogo-SP
Bragança Paulista|serra|Red Bull Bragantino
Mirassol|campo|Mirassol
Novo Horizonte|campo|Novorizontino
Araraquara|campo|Ferroviária
Itu|campo|Ituano
Limeira|campo|Inter de Limeira
Belo Horizonte|serra|Cruzeiro,Atlético Mineiro,América Mineiro
São João del-Rei|serra|Athletic Club
Tombos|serra|Tombense
Porto Alegre|porto|Grêmio,Internacional,São José-RS
Caxias do Sul|serra|Juventude,Caxias
Pelotas|campo|Brasil de Pelotas
Erechim|campo|Ypiranga
Curitiba|metropole|Athletico Paranaense,Coritiba
Londrina|campo|Londrina
Maringá|campo|Maringá
Ponta Grossa|campo|Operário Ferroviário
Florianópolis|praia|Avaí,Figueirense
Chapecó|serra|Chapecoense
Criciúma|serra|Criciúma
Brusque|serra|Brusque
Joinville|porto|Joinville
Itajaí|porto|Marcílio Dias
Balneário Camboriú|praia|Barra
Salvador|praia|Bahia,Vitória
Recife|praia|Sport,Náutico,Santa Cruz,Retrô
Caruaru|campo|Central
Fortaleza|praia|Fortaleza,Ceará,Ferroviário,Floresta
Natal|praia|ABC,América de Natal
Maceió|praia|CRB,CSA
Arapiraca|campo|ASA
Aracaju|praia|Confiança
Itabaiana|campo|Itabaiana
João Pessoa|praia|Botafogo-PB
Campina Grande|serra|Treze,Campinense
São Luís|praia|Sampaio Corrêa,Maranhão
Belém|porto|Remo,Paysandu
Manaus|porto|Amazonas,Manaus
Goiânia|metropole|Goiás,Atlético Goianiense,Vila Nova
Anápolis|campo|Anápolis
Cuiabá|campo|Cuiabá
Brasília|metropole|Gama,Brasiliense
Manchester|historica|Manchester City,Manchester United
Londres|metropole|Arsenal,Chelsea,Tottenham,Crystal Palace,Fulham,Brentford,West Ham,Millwall,Queens Park Rangers
Liverpool|porto|Liverpool,Everton
Newcastle|porto|Newcastle
Birmingham|metropole|Aston Villa,Birmingham City
Brighton|praia|Brighton
Bournemouth|praia|Bournemouth
Nottingham|historica|Nottingham Forest
Madri|metropole|Real Madrid,Atlético de Madrid,Rayo Vallecano,Getafe,Leganés
Barcelona|praia|Barcelona,Espanyol
Bilbao|porto|Athletic Bilbao
Sevilha|historica|Sevilla,Real Betis
Valência|praia|Valencia,Levante
San Sebastián|praia|Real Sociedad
Vigo|porto|Celta de Vigo
Palma de Maiorca|praia|Mallorca
Milão|metropole|Inter de Milão,Milan
Nápoles|rio|Napoli
Turim|serra|Juventus,Torino
Roma|historica|Roma,Lazio
Florença|historica|Fiorentina
Bolonha|historica|Bologna
Gênova|porto|Genoa,Sampdoria
Veneza|porto|Venezia
Munique|serra|Bayern de Munique
Dortmund|metropole|Borussia Dortmund
Frankfurt|metropole|Eintracht Frankfurt
Berlim|metropole|Union Berlin,Hertha BSC
Hamburgo|porto|Hamburgo,St. Pauli
Colônia|historica|Colônia
Paris|historica|Paris Saint-Germain,Paris FC,Red Star
Marselha|praia|Olympique de Marseille
Mônaco|rio|Monaco
Nice|praia|Nice
Lyon|historica|Lyon
Lisboa|historica|Sporting,Benfica,Casa Pia,Sporting B,Benfica B
Porto|porto|Porto,Porto B
Braga|historica|Braga
Guimarães|historica|Vitória de Guimarães
Funchal|rio|Marítimo
Buenos Aires|metropole|River Plate,Boca Juniors,Racing,Independiente,San Lorenzo,Vélez Sarsfield,Huracán,Argentinos Juniors,Lanús,Banfield,Platense
Córdoba|historica|Talleres,Belgrano
Rosário|porto|Rosario Central,Newell's Old Boys
La Plata|historica|Estudiantes,Gimnasia
Riad|deserto|Al-Hilal,Al-Nassr,Al-Shabab,Al-Riyadh
Jidá|deserto|Al-Ittihad,Al-Ahli
Miami|praia|Inter Miami
Los Angeles|praia|Los Angeles FC,LA Galaxy
Nova York|metropole|New York City,New York Red Bulls
Toronto|neve|Toronto FC
Montreal|neve|CF Montréal
Vancouver|serra|Vancouver Whitecaps
Seattle|porto|Seattle Sounders
Chicago|metropole|Chicago Fire
Amsterdã|historica|Ajax,Jong Ajax
Roterdã|porto|Feyenoord,Sparta Rotterdam,Excelsior
Eindhoven|metropole|PSV Eindhoven,Jong PSV,FC Eindhoven
Istambul|historica|Galatasaray,Fenerbahçe,Beşiktaş,Başakşehir,Kasımpaşa
Cidade do México|metropole|Club América,Cruz Azul,Pumas UNAM
Monterrey|serra|Monterrey,Tigres UANL
Guadalajara|historica|Guadalajara,Atlas
Montevidéu|praia|Peñarol,Defensor Sporting
Assunção|campo|Olimpia,Cerro Porteño,Libertad
Santiago|serra|Colo-Colo,Universidad de Chile,Universidad Católica do Chile,Palestino
Medellín|serra|Atlético Nacional
Bogotá|serra|Millonarios,Independiente Santa Fe
Quito|serra|LDU Quito,Independiente del Valle
Lima|praia|Alianza Lima,Universitario,Sporting Cristal
La Paz|serra|Bolívar,The Strongest,Always Ready
Bodø|neve|Bodø/Glimt
Copenhague|porto|Copenhagen
Malmö|neve|Malmö
Glasgow|historica|Celtic,Rangers
Atenas|historica|AEK Atenas,Panathinaikos
Praga|historica|Slavia Praga,Sparta Praga
Porto Azul|porto|Porto Azul FC
Aurora do Norte|praia|Estrela do Norte
Serra Verdejante|serra|Serra Verdejante
Vale Dourado|campo|Vale Dourado
Planície|campo|Trovão da Planície
Forja|metropole|Ferro e Brasa
Maresia|praia|Maresia Clube
Colina Alta|serra|Leões da Colina Alta`;
const DE = {}; LISTA.split('\n').forEach(l => { const [nome, tema, v] = l.split('|'); v.split(',').forEach(c => { DE[c] = [nome, tema]; }); });
const POR_PAIS = [[/arábia|saud|catar|emirad|egito|marroc|argél|tun[ií]s/i, ['deserto', 'deserto', 'metropole']], [/norueg|suéc|finl|island|rússi|canad/i, ['neve', 'neve', 'historica']], [/brasil|colôm|equad|venez|peru|méx/i, ['praia', 'serra', 'campo', 'metropole']], [/itál|espanh|portug|gréc|turq|croác|franç/i, ['historica', 'praia', 'historica', 'serra']], [/inglat|alemanh|holand|bélg|escóc|áustr|suíç|dinam|polôn|tchec|ucrân/i, ['historica', 'metropole', 'campo', 'porto']]];
const TEMAS = ['rio', 'praia', 'porto', 'metropole', 'historica', 'serra', 'campo', 'neve', 'deserto'];
K.TEMAS_CIDADE = TEMAS;
K.cidadeDe = t => { const x = DE[t.nome]; if (x) return { nome: x[0], tema: x[1] }; const pais = String(t.pais || (D.LIGAS[t.div] || {}).pais || 'Brasil'), v = (POR_PAIS.find(p => p[0].test(pais)) || [0, ['praia', 'serra', 'metropole', 'campo']])[1]; return { nome: '', tema: v[M.hash(t.id, 'cidade') % v.length] }; };

// ---------- inaugurações: a obra que terminou entra na fila e aparece no painel de quem comanda o clube ----------
const fin0 = K.financas; K.financas = function (C) {
  const antes = (C.humanos || []).filter(h => h.clube).map(h => this.time(C, h.clube)).filter(t => t && t.obras && t.obras.length).map(t => [t, t.obras.map(o => ({ ...o }))]), r = fin0.call(this, C);
  for (const [t, v] of antes) for (const o of v) if (!t.obras.some(x => x.tipo === o.tipo)) (C.inaugurar = C.inaugurar || []).push({ t: t.id, tipo: o.tipo, nivel: o.tipo === 'lugares' ? 0 : t.infra[o.tipo] || 1, qtd: o.qtd || 0 });
  if (C.inaugurar && C.inaugurar.length > 8) C.inaugurar = C.inaugurar.slice(-8); return r;
};
K.proximaInauguracao = (C, clube) => { const i = (C.inaugurar || []).findIndex(x => x.t === clube); return i < 0 ? null : C.inaugurar.splice(i, 1)[0]; };
})(typeof window !== 'undefined' ? window : globalThis);
