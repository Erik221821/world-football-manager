/* SEGUNDAS DIVISÕES DE OUTROS PAÍSES (uso pessoal). Base: temporada 2025/26, com 20 clubes por liga no máximo.
   Só nomes, cores e força aproximada. Apagando este arquivo (e a linha dele no index.html) essas ligas somem e o resto continua funcionando.
   Mesma linha de mundo.js: nome|sigla|cor|cor 2|estádio|lugares|força|rival|elenco. */
(function (raiz) {
'use strict';
// [id, nome, país, nível, liga de cima, quantos sobem e caem]
const LIGAS = [['CHP', 'Championship', 'Inglaterra', 72, 'ING', 3], ['SEG', 'LaLiga 2', 'Espanha', 70, 'ESP', 3], ['SBI', 'Serie B (Itália)', 'Itália', 70, 'ITA', 3], ['ZWE', '2. Bundesliga', 'Alemanha', 70, 'ALE', 2],
  ['LDX', 'Ligue 2', 'França', 68, 'FRA', 2], ['PSE', 'Liga Portugal 2', 'Portugal', 63, 'POR', 2], ['PNA', 'Primera Nacional', 'Argentina', 63, 'ARG', 2], ['EER', 'Eerste Divisie', 'Holanda', 62, 'HOL', 2], ['BIR', 'TFF 1. Lig', 'Turquia', 64, 'TUR', 3]];
const TXT = {
CHP: `Leicester City|LEI|#003090|#fdbe11|King Power Stadium|32259|74|COV|L:Ricardo Pereira 74/32;M:Harry Winks 74/30;A:Jordan Ayew 73/34,Patson Daka 73/27,Abdul Fatawu 75/22
Southampton|SOU|#d71920|#ffffff|St Mary's Stadium|32384|74|POR|Z:Jack Stephens 72/32,Taylor Harwood-Bellis 74/24;M:Flynn Downes 73/27,Leo Scienza 74/27;A:Adam Armstrong 74/29,Ross Stewart 72/29
Ipswich Town|IPS|#0044a9|#ffffff|Portman Road|30056|75|NOR|Z:Dara O'Shea 74/27;L:Leif Davis 74/26;M:Azor Matusiwa 73/28;A:Jaden Philogene 74/24,George Hirst 72/27,Jack Clarke 74/25
Coventry City|COV|#59cbe8|#111111|Coventry Building Society Arena|32609|75|LEI|G:Carl Rushworth 73/24;M:Matt Grimes 74/30,Jack Rudoni 73/25;A:Haji Wright 75/28,Ellis Simms 73/25,Brandon Thomas-Asante 73/27
Middlesbrough|MID|#d71920|#ffffff|Riverside Stadium|34742|74|HUL|Z:Dael Fry 72/28;M:Hayden Hackney 75/24,Aidan Morris 73/24;A:Tommy Conway 73/23,Morgan Whittaker 73/25
Sheffield United|SHU|#ee2737|#111111|Bramall Lane|32050|74|HUL|G:Michael Cooper 73/26;Z:Japhet Tanganga 72/27;M:Gustavo Hamer 76/28,Callum O'Hare 73/28;A:Tyrese Campbell 72/26
Norwich City|NOR|#fff200|#00a650|Carrow Road|27359|72|IPS|M:Kenny McLean 72/34;A:Josh Sargent 74/26,Ante Crnac 71/22
West Bromwich Albion|WBA|#122f67|#ffffff|The Hawthorns|26850|72|BIR|M:Alex Mowatt 72/31;A:Jed Wallace 70/32,Mikey Johnston 72/27
Millwall|MIL|#001d5e|#ffffff|The Den|20146|73|QPR|Z:Jake Cooper 73/31;A:Femi Azeez 73/24,Mihailo Ivanović 72/21
Hull City|HUL|#f18a01|#111111|MKM Stadium|25586|73|SHU|L:Lewie Coyle 71/30;A:Oli McBurnie 74/30,Joe Gelhardt 72/24
Wrexham|WRE|#c8102e|#ffffff|Racecourse Ground|10669|72|SWA|Z:Dominic Hyam 71/30,Conor Coady 72/33;M:Lewis O'Brien 73/27;A:Kieffer Moore 73/33,Nathan Broadhead 73/28
Birmingham City|BIR|#0000ff|#ffffff|St Andrew's|29409|72|WBA|Z:Christoph Klarer 72/26;M:Tomoki Iwata 72/29,Paik Seung-ho 72/29;A:Jay Stansfield 73/23,Kyogo Furuhashi 73/31
Derby County|DER|#ffffff|#111111|Pride Park|32926|71|STK|M:Lewis Travis 71/28;A:Carlton Morris 72/30,Patrick Agyemang 71/25
Bristol City|BRI|#e21c38|#ffffff|Ashton Gate|26462|71|SWA|M:Jason Knight 72/25;A:Anis Mehmeti 73/25
Stoke City|STK|#e03a3e|#ffffff|bet365 Stadium|30089|71|DER|G:Viktor Johansson 72/27;Z:Ben Gibson 70/33;A:Sorba Thomas 73/27
Watford|WAT|#fbee23|#ed2127|Vicarage Road|22200|71|QPR|M:Imrân Louza 73/27;A:Luca Kjerrumgaard 71/23
Queens Park Rangers|QPR|#1d5ba4|#ffffff|Loftus Road|18439|70|WAT|Z:Jimmy Dunne 71/28;M:Ilias Chair 73/28;A:Rumarn Burrell 71/25
Swansea City|SWA|#ffffff|#111111|Swansea.com Stadium|21088|71|WRE|Z:Ben Cabango 71/25;A:Žan Vipotnik 73/24
Portsmouth|POR|#001489|#ffffff|Fratton Park|20867|69|SOU|M:Marlon Pack 68/35;A:Adrian Segečić 71/21
Blackburn Rovers|BLA|#009ee0|#ffffff|Ewood Park|31367|69|HUL|M:Todd Cantwell 72/28;A:Andri Guðjohnsen 70/24`,
SEG: `Deportivo La Coruña|DEP|#1a5dab|#ffffff|Estadio Riazor|32490|73|SPG|M:Diego Villares 72/29;A:Yeremay Hernández 76/23,David Mella 74/20,Zakaria Eddahchouri 72/25
Racing Santander|RAC|#00733e|#ffffff|El Sardinero|22222|73|DEP|M:Íñigo Sainz-Maza 71/27;A:Andrés Martín 74/26,Iñigo Vicente 74/28,Asier Villalibre 72/28
Almería|ALM|#ee1119|#ffffff|UD Almería Stadium|15000|73|MAL|G:Fernando Martínez 71/35;M:Sergio Arribas 75/24;A:Léo Baptistão 72/33
Las Palmas|LPA|#ffe400|#1b5faa|Estadio Gran Canaria|32400|73|CAD|M:Kirian Rodríguez 74/30,Jonathan Viera 72/36;A:Jesé 71/33,Ale García 71/22
Castellón|CAS|#111111|#ffffff|Castàlia|15500|72|ZAR|L:Salva Ruiz 69/30;A:Ousmane Camara 72/24
Málaga|MAL|#5ba4d9|#ffffff|La Rosaleda|30044|71|ALM|M:Ramón Enríquez 70/24;A:Chupe 71/21,David Larrubia 72/23
Burgos|BUR|#ffffff|#111111|El Plantío|12194|70|MIR|M:Miguel Atienza 69/26;A:Fer Niño 70/25
Eibar|EIB|#a50044|#004d98|Ipurua|8164|70|BUR|Z:Anaitz Arbilla 69/38;A:Jon Bautista 72/30
Sporting Gijón|SPG|#e2001a|#ffffff|El Molinón|29371|70|DEP|G:Rubén Yáñez 70/32;A:Juan Otero 71/30,Dubasin 71/25
Córdoba|COR|#007a33|#ffffff|Nuevo Arcángel|20989|69|GRA|G:Carlos Marín 69/28;A:Antonio Casas 69/25
Cádiz|CAD|#ffe500|#0045a7|Nuevo Mirandilla|20724|69|LPA|M:Álex Fernández 70/33;A:Roger Martí 68/35
Granada|GRA|#c8102e|#ffffff|Los Cármenes|19336|70|COR|M:Sergio Ruiz 70/31;A:José Arnaiz 70/31
Albacete|ALB|#ffffff|#c8102e|Carlos Belmonte|17524|69|CAS|A:Higinio Marín 69/32
Ceuta|CEU|#ffffff|#111111|Alfonso Murube|6500|68|CAD|L:Albert Caparrós 67/27
Leganés|LEG|#1c5eac|#ffffff|Butarque|12450|70|VLD|Z:Jorge Sáenz 70/29;A:Juan Cruz 71/25
Valladolid|VLD|#921b88|#ffffff|José Zorrilla|27618|70|LEG|M:Stanko Jurić 70/29;A:Juanmi Latasa 70/24
Andorra|AND|#1d3e8a|#fcd116|Nou Estadi Encamp|5500|68|HUE|G:Nico Ratti 68/32
Huesca|HUE|#00205b|#c8102e|El Alcoraz|9100|67|ZAR|Z:Jorge Pulido 68/34
Zaragoza|ZAR|#ffffff|#1b4ca1|Ibercaja Estadio|20000|68|HUE|M:Francho Serrano 71/24;A:Dani Gómez 68/27
Mirandés|MIR|#c8102e|#111111|Anduva|5759|67|BUR|Z:Sergio Postigo 67/37`,
SBI: `Venezia|VEN|#f58220|#00573f|Pier Luigi Penzo|11150|74|PAD|Z:Michael Svoboda 73/27;M:Gianluca Busio 74/23;A:Andrea Adorante 74/26,John Yeboah 73/25
Monza|MON|#e2001a|#ffffff|U-Power Stadium|15039|73|MOD|Z:Armando Izzo 72/34;M:Matteo Pessina 74/29;A:Andrea Petagna 71/30,Dany Mota 73/28
Palermo|PAL|#f5a7c1|#111111|Renzo Barbera|36365|74|BAR|Z:Mattia Bani 73/32;M:Filippo Ranocchia 73/25;A:Joel Pohjanpalo 75/31,Matteo Brunori 73/31
Frosinone|FRO|#ffe000|#0055a4|Benito Stirpe|16227|73|AVE|L:Riccardo Marchizza 71/28;A:Farès Ghedjemis 74/23,Antonio Raimondo 71/22
Catanzaro|CTZ|#ffd500|#c8102e|Nicola Ceravolo|14650|71|JUS|A:Pietro Iemmello 73/34
Modena|MOD|#ffe000|#0055a4|Alberto Braglia|21151|71|REG|M:Fabio Gerli 71/29;A:Ettore Gliozzi 70/30
Juve Stabia|JUS|#ffe600|#003a70|Romeo Menti|7642|70|AVE|A:Leonardo Candellone 71/28
Cesena|CES|#ffffff|#111111|Orogel Stadium|23860|70|REG|L:Andrea Ciofi 69/26;A:Cristian Shpendi 72/23
Südtirol|SUD|#ffffff|#c8102e|Stadio Druso|5539|69|PAD|M:Fabian Tait 69/33
Carrarese|CAR|#75b2dd|#ffffff|Stadio dei Marmi|5500|68|SPE|Z:Marco Imperiale 67/26
Avellino|AVE|#007a3d|#ffffff|Partenio-Lombardi|26000|68|JUS|M:Dimitrios Sounas 68/31;A:Cosimo Patierno 68/34
Empoli|EMP|#00579c|#ffffff|Carlo Castellani|16800|69|SPE|Z:Matteo Lovato 70/26;A:Stiven Shpendi 71/22
Padova|PAD|#ffffff|#c8102e|Stadio Euganeo|18060|67|VEN|M:Papu Gómez 70/38
Mantova|MAN|#ffffff|#c8102e|Danilo Martelli|14884|67|PAD|G:Marco Festa 66/33
Sampdoria|SAM|#005baa|#ffffff|Luigi Ferraris|33205|69|SPE|Z:Alex Ferrari 68/31;A:Massimo Coda 70/37,Estanis Pedrola 70/22
Virtus Entella|ENT|#7ab6e8|#ffffff|Enrico Sannazzari|5587|66|SAM|L:Luca Parodi 66/31
Bari|BAR|#ffffff|#c8102e|San Nicola|58270|68|PES|L:Raffaele Pucino 68/35;A:Christian Gytkjær 69/36
Pescara|PES|#4fa8de|#ffffff|Adriatico|20476|66|BAR|Z:Filippo Pellacani 66/27;A:Antonio Di Nardo 67/27
Reggiana|REG|#7a1f2b|#ffffff|Città del Tricolore|21525|66|MOD|Z:Paolo Rozzio 66/33
Spezia|SPE|#ffffff|#111111|Alberto Picco|11968|68|SAM|Z:Petko Hristov 69/27;A:Gianluca Lapadula 70/36`,
ZWE: `Schalke 04|SCH|#004d9d|#ffffff|Veltins-Arena|62271|74|BOC|G:Loris Karius 73/33;Z:Nikola Katić 73/29;M:Ron Schallenberg 73/27;A:Kenan Karaman 74/32,Edin Džeko 74/40
Hannover 96|HAN|#179d33|#111111|Heinz von Heiden Arena|49000|73|BRA|M:Enzo Leopold 73/25;A:Benjamin Källman 72/28
SC Paderborn|PAD|#005ca9|#111111|Home Deluxe Arena|15000|72|BIE|Z:Felix Götze 71/28;A:Filip Bilbija 73/26
SV Elversberg|ELV|#111111|#ffffff|Waldstadion an der Kaiserlinde|10000|72|KAI|Z:Lukas Pinckert 71/26;A:Younes Ebnoutalib 72/22
Hertha BSC|HER|#005ca9|#ffffff|Olympiastadion|74649|73|MAG|G:Tjark Ernst 73/23;M:Kennet Eichhorn 73/16;A:Fabian Reese 75/28
Darmstadt 98|DAR|#004e9f|#ffffff|Merck-Stadion|17650|72|KAI|G:Marcel Schuhen 72/33;A:Isac Lidberg 73/27
1. FC Kaiserslautern|KAI|#e3001b|#ffffff|Fritz-Walter-Stadion|49327|71|KSC|M:Marlon Ritter 71/31;A:Ivan Prtajin 71/30
Karlsruher SC|KSC|#0065b3|#ffffff|BBBank Wildpark|34302|69|KAI|M:Marvin Wanitzek 71/33;A:Fabian Schleusener 69/34
1. FC Nürnberg|NUR|#ad1732|#ffffff|Max-Morlock-Stadion|49923|70|GRF|Z:Robin Knoche 70/34;A:Mohamed Ali Zoma 71/22
VfL Bochum|BOC|#005ca9|#ffffff|Vonovia Ruhrstadion|26000|71|SCH|G:Timo Horn 70/33;M:Matúš Bero 71/30;A:Philipp Hofmann 71/33
Fortuna Düsseldorf|DUS|#da251d|#ffffff|Merkur Spiel-Arena|54600|69|BOC|G:Florian Kastenmeier 71/29;A:Cedric Itten 70/29
Holstein Kiel|KIE|#004b8d|#ffffff|Holstein-Stadion|15034|70|HAN|M:Steven Skrzybski 70/33;A:Phil Harres 70/24
Arminia Bielefeld|BIE|#004e95|#ffffff|Schüco-Arena|27332|69|MUN|M:Mael Corboz 69/31;A:Joel Grodowski 69/28
1. FC Magdeburg|MAG|#005ca9|#ffffff|Avnet Arena|30098|69|DRE|G:Dominik Reimann 70/29;A:Mateusz Żukowski 70/24
Dynamo Dresden|DRE|#fdc800|#111111|Rudolf-Harbig-Stadion|32249|69|MAG|A:Christoph Daferner 69/28,Stefan Kutschke 67/37
Eintracht Braunschweig|BRA|#ffe500|#00529f|Eintracht-Stadion|23325|68|HAN|M:Sven Köhler 68/29
Greuther Fürth|GRF|#009932|#ffffff|Sportpark Ronhof|16626|67|NUR|A:Branimir Hrgota 70/33,Noel Futkeu 70/23
Preußen Münster|MUN|#111111|#009a44|Preußenstadion|14300|67|BIE|M:Jorrit Hendrix 67/31`,
LDX: `Saint-Étienne|STE|#009639|#ffffff|Geoffroy-Guichard|41965|73|REI|G:Gautier Larsonneur 73/29;A:Lucas Stassin 75/21,Zuriko Davitashvili 75/25
Troyes|TRO|#0055a4|#ffffff|Stade de l'Aube|21684|70|REI|Z:Adrien Monfray 70/35;A:Tawfik Bentayeb 71/24
Le Mans|LEM|#c8102e|#ffd200|Marie-Marvingt|25000|69|LAV|Z:Edwin Quarshie 68/27
Reims|REI|#e2001a|#ffffff|Auguste-Delaune|21029|72|TRO|M:Teddy Teuma 73/32;A:Keito Nakamura 75/25
Red Star|RDS|#006a4d|#ffffff|Stade Bauer|10000|69|AMI|L:Ryad Hachem 68/27;A:Kemo Cissé 69/25
Montpellier|MPL|#12284c|#f26522|La Mosson|32900|70|STE|Z:Becir Omeragic 71/23;M:Téji Savanier 73/34
Rodez|ROD|#c8102e|#f2b705|Paul-Lignon|5955|67|MPL|L:Raphaël Lipinski 66/25;A:Tairyk Arconte 68/22
Annecy|ANN|#c8102e|#ffffff|Parc des Sports|15660|67|GRN|M:Ahmed Kashi 68/37
Pau|PAU|#ffd200|#0055a4|Nouste Camp|4031|66|ROD|Z:Jean Ruiz 66/27
Guingamp|GUI|#c8102e|#111111|Roudourou|18378|68|LAV|M:Dylan Louiserre 68/31
Dunkerque|DUN|#0067b1|#ffffff|Marcel-Tribut|4933|67|BOU|Z:Opa Sanganté 67/34
Grenoble|GRN|#0055a4|#ffffff|Stade des Alpes|20068|66|ANN|L:Gaëtan Paquiez 66/32
Clermont|CLE|#a6192e|#003da5|Gabriel-Montpied|11980|66|STE|Z:Yoann Salmier 67/33;A:Habib Keïta 67/24
Nancy|NAN|#c8102e|#ffffff|Marcel-Picot|20087|65|REI|Z:Nicolas Saint-Ruf 65/33
Boulogne|BOU|#c8102e|#111111|La Libération|9534|64|DUN|Z:Nathan Zohoré 64/25
Laval|LAV|#f58220|#111111|Francis-Le Basser|18607|65|LEM|M:Sam Sanna 66/27
Amiens|AMI|#ffffff|#111111|La Licorne|12097|65|RDS|M:Victor Lobry 66/30
Bastia|BAS|#0055a4|#ffffff|Armand-Cesari|16078|65|MPL|M:Christophe Vincent 65/33`,
PSE: `Marítimo|MAR|#007a3d|#c8102e|Estádio do Marítimo|10600|67|POR|Z:Romain Correia 66/26
Académico de Viseu|ACV|#111111|#ffffff|Estádio do Fontelo|6912|65|VIZ|L:Luís Silva 64/26
Torreense|TOR|#7a1f2b|#0055a4|Manuel Marques|2431|65|LEI|Z:Stopira 63/38
Vizela|VIZ|#0055a4|#ffffff|Estádio do Vizela|6000|65|FEL|M:Jota Gonçalves 64/25
União de Leiria|LEI|#ffffff|#c8102e|Magalhães Pessoa|23888|65|TOR|M:Diogo Amado 63/36
Porto B|PTB|#00428c|#ffffff|Estádio Luís Filipe Menezes|3800|64|BFB|G:João Costa 63/29
Benfica B|BFB|#e2001a|#ffffff|Benfica Campus|2644|64|PTB|M:Diogo Prioste 66/21
Sporting B|SPB|#008057|#ffffff|Estádio Aurélio Pereira|1180|64|BFB|M:Manuel Mendonça 64/20
Chaves|CHA|#0055a4|#c8102e|Manuel Branco Teixeira|8400|64|PEN|M:Carraça 63/33
Feirense|FEI|#0055a4|#ffffff|Marcolino Castro|5401|63|LOU|L:Tiago Ribeiro 62/32
Leixões|LEX|#e2001a|#ffffff|Estádio do Mar|6000|62|PTB|G:Igor Stefanovic 62/38
Lusitânia Lourosa|LOU|#ffd200|#111111|Estádio do Lusitânia|4900|62|FEI|M:Silvério 61/30
Penafiel|PEN|#c8102e|#111111|25 de Abril|5230|62|PAC|L:João Miguel 61/30
Felgueiras|FEL|#0055a4|#c8102e|Machado de Matos|7540|62|VIZ|M:Landinho 62/33
Portimonense|POR|#111111|#ffffff|Municipal de Portimão|5050|62|FAR|
Farense|FAR|#111111|#ffffff|São Luís|7000|63|POR|A:Marco Matias 62/36
Paços de Ferreira|PAC|#ffd200|#007a3d|Capital do Móvel|9076|62|PEN|
Oliveirense|OLI|#c8102e|#111111|Carlos Osório|1750|60|FEI|Z:Filipe Alves 60/33`,
PNA: `Colón|COL|#c8102e|#111111|Brigadier López|40000|66|RAF|A:Alan Bonansea 66/29
San Martín de Tucumán|SMT|#c8102e|#ffffff|La Ciudadela|30250|65|SMJ|
San Martín de San Juan|SMJ|#007a3d|#111111|Hilario Sánchez|26500|65|SMT|
Quilmes|QUI|#ffffff|#0b2a5b|Centenario|35200|65|TEM|
Ferro Carril Oeste|FER|#007a3d|#ffffff|Ricardo Etcheverri|24442|64|ALL|
Chacarita Juniors|CHJ|#c8102e|#111111|Estadio Chacarita|19000|64|ATL|
Nueva Chicago|NCH|#007a3d|#111111|Nueva Chicago|28500|64|ALL|
All Boys|ALL|#ffffff|#111111|Islas Malvinas|12199|63|NCH|
Atlanta|ATL|#0055a4|#ffd200|León Kolbowski|14000|64|CHJ|
Deportivo Morón|MOR|#c8102e|#ffffff|Nuevo Francisco Urbano|32000|64|ABR|
Almirante Brown|ABR|#ffd200|#111111|Fragata Sarmiento|25000|63|MOR|
Deportivo Madryn|DMA|#ffd200|#111111|Abel Sastre|8000|65|MAI|
Deportivo Maipú|MAI|#c8102e|#ffffff|Omar Sperdutti|8000|63|DMA|
Atlético de Rafaela|RAF|#8fc7ee|#ffffff|Nuevo Monumental|16000|63|COL|
Temperley|TEM|#5fb5e5|#ffffff|Alfredo Beranger|13000|63|AND|
Los Andes|AND|#c8102e|#ffffff|Eduardo Gallardón|38000|63|TEM|
Gimnasia de Jujuy|GJU|#8fc7ee|#ffffff|23 de Agosto|23200|64|GYT|
Gimnasia y Tiro|GYT|#8fc7ee|#ffffff|Gigante del Norte|24300|63|GJU|
Patronato|PAT|#c8102e|#111111|Bartolomé Grella|22000|63|COL|
Tristán Suárez|TSU|#0055a4|#ffffff|20 de Octubre|15000|62|AND|`,
EER: `ADO Den Haag|ADO|#007a3d|#ffd200|WerkTalent Stadion|15000|66|WII|M:Jari Vlak 66/27
Cambuur|CAM|#ffd200|#0055a4|Kooi Stadion|15000|65|GRA|
Willem II|WII|#c8102e|#0b2a5b|Koning Willem II Stadion|14700|65|RKC|
Vitesse|VIT|#ffd200|#111111|GelreDome|21248|63|GRA|
De Graafschap|GRA|#0055a4|#ffffff|De Vijverberg|12600|64|VIT|
Roda JC|ROD|#ffd200|#111111|Parkstad Limburg Stadion|19979|64|MVV|
Almere City|ALC|#c8102e|#111111|Yanmar Stadion|4501|64|JAJ|
RKC Waalwijk|RKC|#ffd200|#0055a4|Mandemakers Stadion|7508|63|WII|
FC Den Bosch|DBO|#0055a4|#ffffff|De Vliert|8713|62|OSS|
FC Emmen|EMM|#c8102e|#ffffff|De Oude Meerdijk|8600|62|CAM|
FC Dordrecht|DOR|#007a3d|#ffffff|M-Scores Stadion|4235|62|DBO|
VVV-Venlo|VVV|#ffd200|#111111|De Koel|8000|61|MVV|
FC Eindhoven|EIN|#0055a4|#ffffff|Jan Louwers Stadion|4600|61|JPS|
Jong PSV|JPS|#e2001a|#ffffff|De Herdgang|2500|62|JAJ|
Jong Ajax|JAJ|#ffffff|#d2122e|De Toekomst|2250|62|JPS|
Jong AZ|JAZ|#c8102e|#ffffff|AFAS Trainingscomplex|1000|62|JUT|
Jong Utrecht|JUT|#ffffff|#c8102e|Zoudenbalch|1000|59|JAZ|
Helmond Sport|HEL|#111111|#c8102e|GS Staalwerken|3600|60|EIN|
MVV Maastricht|MVV|#c8102e|#ffffff|De Geusselt|9500|60|ROD|
TOP Oss|OSS|#c8102e|#ffffff|Frans Heesenstadion|4560|59|DBO|`,
BIR: `Erzurumspor|ERZ|#0055a4|#ffffff|Kazım Karabekir|21374|67|SIV|A:Eren Tozlu 67/35
Amedspor|AME|#007a3d|#c8102e|Diyarbakır Stadium|33000|68|VAN|A:Mbaye Diagne 70/34
Esenler Erokspor|ERO|#007a3d|#ffd200|Esenler Stadium|5296|67|IST|
Bodrum FK|BOD|#007a3d|#ffffff|Bodrum District Stadium|3925|67|MAN|
Pendikspor|PEN|#c8102e|#ffffff|Pendik Stadium|2500|66|UMR|
Çorum FK|COR|#c8102e|#111111|Çorum City Stadium|15000|66|BOL|
Sivasspor|SIV|#e2001a|#ffffff|4 Eylül|27734|66|ERZ|A:Rey Manaj 69/29
Iğdır FK|IGD|#007a3d|#ffffff|Iğdır City Stadium|2700|66|VAN|
Bandırmaspor|BAN|#7a1f2b|#ffffff|17 Eylül|12725|65|MAN|
Keçiörengücü|KEC|#7a2c91|#ffffff|Aktepe Stadium|4883|65|BOL|
Boluspor|BOL|#c8102e|#ffffff|Bolu Atatürk|8456|64|SAK|
Vanspor|VAN|#c8102e|#111111|Van Atatürk|5885|63|AME|
Ümraniyespor|UMR|#c8102e|#ffffff|Ümraniye Stadium|3513|63|PEN|
İstanbulspor|IST|#ffd200|#111111|Necmi Kadıoğlu|7500|63|ERO|
Manisa FK|MAN|#111111|#ffffff|19 Mayıs|16066|63|BAN|
Sarıyer|SAR|#0b2a5b|#ffffff|Yusuf Ziya Öniş|4100|63|IST|
Serikspor|SER|#c8102e|#ffffff|İsmail Oğan|2250|62|BOD|
Sakaryaspor|SAK|#007a3d|#111111|New Sakarya Stadium|28154|62|BOL|
Hatayspor|HAT|#7a1f2b|#ffffff|Fuat Tosyalı|9800|57|ADA|
Adana Demirspor|ADA|#0055a4|#5fb5e5|New Adana Stadium|33543|54|HAT|`
};
raiz.WFM.MUNDO_EXTRA = { LIGAS, TXT, ECONOMIA: { // na ordem de LIGAS, em milhares de reais
  caixaInicial: [45000, 22000, 20000, 25000, 14000, 5000, 4000, 5000, 8000], tv: [90000, 42000, 38000, 45000, 24000, 8000, 7000, 9000, 14000], patrocinio: [25000, 11000, 10000, 14000, 6500, 2400, 2000, 2800, 4200], ingresso: [.110, .075, .070, .080, .055, .035, .022, .045, .035], torcida: [24000, 13000, 11000, 24000, 9500, 3200, 9500, 4800, 6500], premioTitulo: [40000, 20000, 18000, 20000, 11000, 4000, 3500, 4000, 6000], premioAcesso: [60000, 35000, 30000, 30000, 20000, 8000, 6000, 8000, 12000] } };
})(typeof window !== 'undefined' ? window : globalThis);
