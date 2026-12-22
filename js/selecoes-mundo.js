/* SELEÇÕES DO MUNDO: as que não estão na Copa de 2026, a confederação de cada uma e os estádios.
   Nomes usados só para uso pessoal, como em selecoes.js. Onde a lista de jogadores é curta, o jogo completa com nomes inventados do país.
   Para usar só a Copa do Mundo, apague a linha deste arquivo e a de datafifa.js em index.html. */
(function (raiz) {
'use strict';
const D = raiz.WFM.Dados; if (!D.SELECOES) return;
const TXT = `Chile|CHI|#d52b1e|#0039a6|75|G:Brayan Cortés/31+;Z:Guillermo Maripán/32+,Paulo Díaz/31+,Gabriel Suazo/28+,Igor Lichnovsky/32;M:Erick Pulgar/32+,Vicente Pizarro/23,Marcelino Núñez/26+,Rodrigo Echeverría/31,Darío Osorio/22;A:Alexis Sánchez/37+,Ben Brereton Díaz/27+,Lucas Cepeda/23,Víctor Dávila/28
Peru|PER|#ffffff|#d91023|73|G:Pedro Gallese/36+;Z:Luis Advíncula/36+,Miguel Araujo/31,Carlos Zambrano/36+,Marcos López/26+,Oliver Sonne/25,Luis Abram/30;M:Renato Tapia/30+,Sergio Peña/30+,Yoshimar Yotún/36+,Piero Quispe/24,André Carrillo/35+;A:Gianluca Lapadula/36+,Alex Valera/30,Edison Flores/32+,Bryan Reyna/27
Bolívia|BOL|#007a33|#ffd100|70|G:Carlos Lampe/39+,Guillermo Viscarra/33;Z:Luis Haquín/28+,José Sagredo/32+,Diego Medina/24,Roberto Fernández/26;M:Gabriel Villamil/25,Ramiro Vaca/26+,Robson Matheus/23;A:Miguel Terceros/22+,Carmelo Algarañaz/30
Venezuela|VEN|#7b1530|#f4c542|75|G:Rafael Romo/36+;Z:Yordan Osorio/32+,Nahuel Ferraresi/27+,Jon Aramburu/23,Miguel Navarro/27,Wilker Ángel/33;M:Yangel Herrera/28+,José Martínez/31+,Telasco Segovia/23,Cristian Cásseres/26,Jefferson Savarino/29+;A:Salomón Rondón/36+,Yeferson Soteldo/29+,Jhonder Cádiz/30,Kervin Andrade/21
Itália|ITA|#0a4ea2|#ffffff|84|G:Gianluigi Donnarumma/27+,Guglielmo Vicario/29,Alex Meret/29;Z:Alessandro Bastoni/27+,Riccardo Calafiori/24,Giovanni Di Lorenzo/32+,Federico Dimarco/28+,Gianluca Mancini/30,Alessandro Buongiorno/26,Andrea Cambiaso/26,Raoul Bellanova/26;M:Nicolò Barella/29+,Sandro Tonali/26+,Manuel Locatelli/28,Davide Frattesi/26,Bryan Cristante/31,Samuele Ricci/24;A:Moise Kean/26,Mateo Retegui/27,Giacomo Raspadori/26,Matteo Politano/32,Riccardo Orsolini/29,Mattia Zaccagni/30
Dinamarca|DEN|#c8102e|#ffffff|80|G:Kasper Schmeichel/39+,Mads Hermansen/25;Z:Andreas Christensen/30+,Joachim Andersen/30+,Joakim Mæhle/29+,Victor Kristiansen/23,Jannik Vestergaard/33;M:Pierre-Emile Højbjerg/30+,Morten Hjulmand/27,Mikkel Damsgaard/25,Christian Eriksen/34+,Matt O'Riley/25,Christian Nørgaard/32;A:Rasmus Højlund/23+,Gustav Isaksen/25,Jonas Wind/27,Yussuf Poulsen/32+,Andreas Skov Olsen/26
Polônia|POL|#ffffff|#dc143c|78|G:Łukasz Skorupski/35+,Kamil Grabara/27;Z:Jan Bednarek/30+,Jakub Kiwior/26+,Matty Cash/28+,Przemysław Wiśniewski/27;M:Piotr Zieliński/32+,Sebastian Szymański/27+,Jakub Moder/27,Nicola Zalewski/24,Kacper Urbański/21,Jakub Kamiński/24;A:Robert Lewandowski/37+,Karol Świderski/29+,Adam Buksa/29,Krzysztof Piątek/30
Sérvia|SRB|#c6363c|#0c4076|78|G:Đorđe Petrović/26,Predrag Rajković/30+;Z:Nikola Milenković/28+,Strahinja Pavlović/25+,Miloš Veljković/30,Strahinja Eraković/25,Kosta Nedeljković/20;M:Nemanja Gudelj/34+,Saša Lukić/29+,Filip Kostić/33+,Andrija Živković/29,Lazar Samardžić/24;A:Dušan Vlahović/26+,Aleksandar Mitrović/31+,Luka Jović/28
Ucrânia|UKR|#ffd500|#005bbb|79|G:Anatoliy Trubin/24+,Andriy Lunin/27+;Z:Illia Zabarnyi/23+,Vitaliy Mykolenko/27+,Mykola Matviyenko/30+,Yukhym Konoplya/26,Oleksandr Tymchyk/29;M:Oleksandr Zinchenko/29+,Heorhiy Sudakov/23+,Mykola Shaparenko/27+,Ivan Kaliuzhnyi/28,Volodymyr Brazhko/24;A:Viktor Tsyhankov/28+,Artem Dovbyk/29+,Roman Yaremchuk/30+,Vladyslav Vanat/24
Hungria|HUN|#ce2939|#477050|76|G:Dénes Dibusz/35+,Balázs Tóth/28;Z:Willi Orbán/33+,Milos Kerkez/22+,Attila Szalai/28+,Loïc Négo/35+,Botond Balogh/24;M:Dominik Szoboszlai/25+,Roland Sallai/29+,András Schäfer/27+,Callum Styles/26,Ádám Nagy/31+;A:Barnabás Varga/31+,Dániel Gazdag/30+,Kevin Csoboth/26
Grécia|GRE|#0d5eaf|#ffffff|78|G:Odysseas Vlachodimos/32+,Konstantinos Tzolakis/23;Z:Konstantinos Koulierakis/22,Konstantinos Mavropanos/28+,Kostas Tsimikas/30+,Lazaros Rota/28,Panagiotis Retsos/27;M:Anastasios Bakasetas/33+,Christos Mouzakitis/19,Manolis Siopis/32,Konstantinos Karetsas/18,Christos Zafeiris/23;A:Vangelis Pavlidis/27+,Fotis Ioannidis/26,Christos Tzolis/24+,Giorgos Masouras/32+
País de Gales|WAL|#c8102e|#00ab39|75|G:Danny Ward/33+,Karl Darlow/35;Z:Joe Rodon/28+,Ben Davies/33+,Neco Williams/25+,Connor Roberts/30+,Chris Mepham/28;M:Ethan Ampadu/25+,Jordan James/21,Harry Wilson/29+,David Brooks/28;A:Brennan Johnson/25+,Daniel James/28+,Kieffer Moore/33+,Sorba Thomas/27
Nigéria|NGA|#008751|#ffffff|80|G:Stanley Nwabali/29+;Z:Calvin Bassey/26+,William Troost-Ekong/32+,Ola Aina/29+,Semi Ajayi/32,Bright Osayi-Samuel/28;M:Alex Iwobi/30+,Wilfred Ndidi/29+,Raphael Onyedika/25,Frank Onyeka/28;A:Victor Osimhen/27+,Ademola Lookman/28+,Samuel Chukwueze/27+,Moses Simon/30+,Victor Boniface/25,Akor Adams/26
Camarões|CMR|#007a5e|#ce1126|77|G:André Onana/30+;Z:Nouhou Tolo/29+,Christopher Wooh/24,Michael Ngadeu/35+;M:Zambo Anguissa/30+,Carlos Baleba/22+,Olivier Kemen/29;A:Bryan Mbeumo/26+,Vincent Aboubakar/34+,Karl Toko Ekambi/33+,Georges-Kévin Nkoudou/31,Christian Kofane/19
Mali|MLI|#14b53a|#fcd116|76|G:Djigui Diarra/31+;Z:Hamari Traoré/34+,Falaye Sacko/31+,Sikou Niakaté/26,Woyo Coulibaly/27;M:Yves Bissouma/29+,Amadou Haidara/28+,Mohamed Camara/26+,Lassana Coulibaly/30+,Aliou Dieng/28;A:Kamory Doumbia/23,Nene Dorgeles/23,El Bilal Touré/24,Lassine Sinayoko/26
Burkina Faso|BFA|#ef2b2d|#009e49|73|G:Hervé Koffi/29+;Z:Edmond Tapsoba/27+,Issoufou Dayo/34+;M:Blati Touré/31,Gustavo Sangaré/29;A:Bertrand Traoré/30+,Dango Ouattara/24+,Lassina Traoré/25
Angola|ANG|#cc092f|#111111|72|G:;Z:;M:;A:Gelson Dala/29+,M'Bala Nzola/29,Zito Luvumbo/24
Zâmbia|ZAM|#198a00|#ef7d00|71|G:;Z:;M:Kings Kangwa/27;A:Patson Daka/27+,Fashion Sakala/29+
Emirados Árabes|UAE|#ffffff|#00732f|72|G:;Z:;M:;A:
China|CHN|#de2910|#ffde00|68|G:;Z:;M:;A:Wu Lei/34+,Wei Shihao/31
Omã|OMA|#db161b|#ffffff|68|G:;Z:;M:;A:
Bahrein|BHR|#ce1126|#ffffff|67|G:;Z:;M:;A:
Síria|SYR|#007a3d|#ffffff|67|G:;Z:;M:;A:
Kuwait|KUW|#0a5fb4|#ffffff|65|G:;Z:;M:;A:
Líbano|LBN|#ed1c24|#ffffff|65|G:;Z:;M:;A:
Costa Rica|CRC|#ce1126|#002b7f|74|G:Keylor Navas/39+;Z:Francisco Calvo/33+,Juan Pablo Vargas/31;M:Brandon Aguilera/22;A:Manfred Ugalde/24+,Joel Campbell/34+
Jamaica|JAM|#fed100|#009b3a|74|G:Andre Blake/35+;Z:Ethan Pinnock/33,Joel Latibeaudiere/26,Amari'i Bell/32;M:Bobby Decordova-Reid/33+,Kasey Palmer/29;A:Leon Bailey/28+,Demarai Gray/29+,Shamar Nicholson/29+
Honduras|HON|#ffffff|#00bce4|71|G:Edrick Menjívar/33+;Z:Denil Maldonado/28;M:Deybi Flores/30;A:Luis Palma/26+,Anthony Lozano/33+,Romell Quioto/34+
El Salvador|SLV|#0f47af|#ffffff|67|G:;Z:;M:;A:
Guatemala|GUA|#4997d0|#ffffff|68|G:;Z:;M:;A:
Trinidad e Tobago|TRI|#da1a35|#111111|67|G:;Z:;M:;A:
Nova Caledônia|NCL|#b5121b|#0b3fa0|62|G:;Z:;M:;A:
Fiji|FIJ|#ffffff|#62b5e5|61|G:;Z:;M:;A:
Taiti|TAH|#d21034|#ffffff|60|G:;Z:;M:;A:`;
const POS = { G: 'GOL', Z: 'ZAG', M: 'MEI', A: 'ATA' }, MIN = { GOL: 3, ZAG: 8, MEI: 7, ATA: 5 };
D.SELECOES_MAIS = TXT.split('\n').map(l => {
  const [nome, sigla, cor, cor2, forca, e] = l.split('|'), v = e.split(';').flatMap(g => g.slice(2).split(',').filter(Boolean).map(x => { const m = /^(.*?)(?:\/(\d+))?(\+)?$/.exec(x); return { nome: m[1], idade: +m[2] || 26, pos: POS[g[0]], nome40: !!m[3] }; }));
  for (const p in MIN) for (let n = v.filter(x => x.pos === p).length; n < MIN[p]; n++) v.push({ nome: '', idade: 21 + (n * 5 + sigla.charCodeAt(1)) % 12, pos: p, nome40: n % 3 === 0 }); // sem nome: o jogo inventa um do país
  return { id: 'sel_' + sigla.toLowerCase(), nome, sigla, cor, cor2, forca: +forca, convocados: v };
});
const P = D.POOLS, usa = (de, v) => v.split(',').forEach(x => { if (!P[x] && P[de]) P[x] = P[de]; });
usa('Leste', 'Polônia'); usa('Inglaterra', 'País de Gales,Jamaica,Trinidad e Tobago,Fiji'); usa('México', 'Costa Rica,Honduras,El Salvador,Guatemala'); usa('África', 'Nigéria,Camarões,Mali,Burkina Faso,Zâmbia'); usa('Portugal', 'Angola'); usa('Egito', 'Omã,Bahrein,Síria,Kuwait,Líbano'); usa('França', 'Nova Caledônia,Taiti');
// confederações: quem é de onde
const CONF = { CONMEBOL: 'BRA,ARG,URU,COL,ECU,PAR,CHI,PER,BOL,VEN', UEFA: 'CZE,BIH,SUI,SCO,TUR,GER,NED,SWE,BEL,ESP,FRA,NOR,AUT,POR,CRO,ENG,ITA,DEN,POL,SRB,UKR,HUN,GRE,WAL', CAF: 'RSA,MAR,CIV,TUN,EGY,CPV,SEN,ALG,COD,GHA,NGA,CMR,MLI,BFA,ANG,ZAM', AFC: 'KOR,QAT,AUS,JPN,IRN,KSA,IRQ,JOR,UZB,UAE,CHN,OMA,BHR,SYR,KUW,LBN', CONCACAF: 'MEX,CAN,HAI,CUW,USA,PAN,CRC,JAM,HON,SLV,GUA,TRI', OFC: 'NZL,NCL,FIJ,TAH' };
D.CONF = {}; for (const k in CONF) CONF[k].split(',').forEach(s => D.CONF['sel_' + s.toLowerCase()] = k);
D.CONF_NOME = { CONMEBOL: 'América do Sul', UEFA: 'Europa', CAF: 'África', AFC: 'Ásia', CONCACAF: 'América do Norte e Central', OFC: 'Oceania' };
const CASA = 'BRA:Maracanã:78800;ARG:Monumental de Núñez:85000;URU:Centenário:60200;COL:Metropolitano de Barranquilla:46700;ECU:Rodrigo Paz Delgado:41500;PAR:Defensores del Chaco:42300;CHI:Nacional de Santiago:48600;PER:Nacional de Lima:43000;BOL:Hernando Siles:41000;VEN:Monumental de Maturín:51700;ENG:Wembley:90000;FRA:Stade de France:80600;ESP:Santiago Bernabéu:81000;GER:Olímpico de Berlim:74400;ITA:Olímpico de Roma:70600;POR:Estádio da Luz:65000;NED:Johan Cruyff Arena:55800;BEL:Rei Balduíno:50000;CRO:Maksimir:35100;SUI:St. Jakob-Park:38500;SCO:Hampden Park:51800;TUR:Atatürk:74700;SWE:Strawberry Arena:50000;NOR:Ullevaal:28000;AUT:Ernst Happel:50800;CZE:Eden Arena:19300;BIH:Bilino Polje:15600;DEN:Parken:38000;POL:Nacional de Varsóvia:58500;SRB:Rajko Mitić:53000;UKR:Olímpico de Kiev:70000;HUN:Puskás Aréna:67200;GRE:Karaiskakis:32100;WAL:Cardiff City Stadium:33300;MEX:Azteca:83000;USA:MetLife Stadium:82500;CAN:BMO Field:45000;CRC:Nacional de San José:35100;JAM:Independence Park:35000;JPN:Nacional de Tóquio:67700;KOR:Copa do Mundo de Seul:66700;AUS:Stadium Australia:83500;IRN:Azadi:78100;KSA:King Fahd:68700;QAT:Lusail:88900;MAR:Mohammed V:45000;EGY:Internacional do Cairo:75000;SEN:Abdoulaye Wade:50000;ALG:Nelson Mandela:40700;TUN:Radès:60000;CIV:Alassane Ouattara:60000;GHA:Baba Yara:40500;NGA:Godswill Akpabio:30000;CMR:Olembé:60000;RSA:FNB Stadium:94700;COD:Mártires de Kinshasa:80000;CHN:Estádio dos Trabalhadores:68000;NZL:Eden Park:50000';
D.CASA_SELECAO = {}; CASA.split(';').forEach(x => { const [s, n, c] = x.split(':'); D.CASA_SELECAO['sel_' + s.toLowerCase()] = [n, +c]; });
if (typeof module !== 'undefined' && module.exports) module.exports = D.SELECOES_MAIS;
})(typeof window !== 'undefined' ? window : globalThis);
