/* TEXTOS DAS RIVALIDADES E DOS ASSUNTOS DO MOMENTO (usados por rivalidade.js). Uma frase por linha; tudo é ficção.
   {t} seu clube · {r} o outro clube · {n} você · {p} o rival (jogador ou técnico) · {x}, {y} números ou nomes do caso. */
(function (raiz) {
'use strict';
const L = s => s.trim().split('\n').map(x => x.trim()).filter(Boolean);
const T = {
// ---------- semana de clássico: o que rola na rede ----------
aquecNos: L(`
Já lavei a camisa da sorte. Mentira, camisa da sorte não se lava.
Semana de {r}. Avisei no trabalho que estou com virose preventiva.
Minha vó perguntou do jogo antes de perguntar de mim. Certa ela.
Se perder pro {r} eu desligo o celular até março.
Quem marcar churrasco no horário do clássico não é família.
Hoje sonhei com 3 a 0. Acordei e fiquei no quarto esperando.
Troquei o toque do celular pelo hino. O chefe torce pro {r}.
Meu cachorro latiu pro vizinho do {r}. Petisco duplo.
{t}, pelo amor: joga como se fosse a última parcela do carro.
Não peço título. Peço domingo.
O grupo da família está em modo só administradores.
Meu cardiologista pediu para eu não ver. Ele torce pro {r}.
Comprei ingresso, vendi o rim. Tenho outro.
Pode faltar luz, pode faltar água, só não pode faltar raça.
Fiz promessa. Se ganhar, subo a ladeira de joelhos. De moto, mas de joelhos.
`),
aquecEles: L(`
{t}? Pensei que tinha virado estacionamento.
Já reservei a mesa pra comemorar. Em cima de vocês, como sempre.
Vou levar travesseiro. Jogo contra o {t} dá um sono.
Passando para lembrar que freguês tem desconto na loja do {r}.
Aluguei um apartamento na cabeça de vocês. Condomínio incluso.
A gente nem chama de clássico. Chama de folga.
Meu sobrinho de 4 anos escalou o {t} e ficou melhor.
Trouxe o lenço, a fralda e o contato do psicólogo para vocês.
Se o {t} ganhar, eu como o boné. É de pão, estou tranquilo.
Vai ser duro. Duro de assistir, tadinhos.
Torcedor do {t} já começou a reclamar do juiz? Faltam dias ainda.
Avisa que o ônibus deles não precisa desligar o motor.
O {t} treinou a semana toda. A coletiva de derrota.
Contra o {t} até o meu time de botão ganha.
`),
aquecImpr: L(`
Semana de {t} x {r}: padaria do centro cria pão de duas cores e apanha dos dois lados.
Delegado, padre e síndica pedem calma. Ninguém ouviu.
Venda de calmante sobe 40% na semana do clássico, diz farmacêutico que também torce.
Escola da cidade proíbe camisa de time e professor é o primeiro a descumprir.
Casal de torcidas rivais dorme em quartos separados até o apito final.
Papagaio que canta o hino do {r} é transferido de bairro por segurança.
Prefeito vai ao clássico de camisa branca e recebe vaia das duas torcidas.
Vidente crava empate e perde metade dos clientes.
Ambulante vende bandeira dos dois lados e se declara “neutro e rico”.
Trânsito, bar e coração: tudo congestionado para {t} x {r}.
`),
// ---------- técnico do outro lado provoca antes ----------
tecProvoca: L(`
Respeito o {t}. Respeito mais ainda a fila do cinema, que anda.
O plano para o {t} coube num guardanapo. E sobrou espaço para o pedido.
Conheço bem o trabalho dele. Por isso dormi tranquilo.
Se eles vierem para jogar bola, vai ser uma novidade boa.
Pedi para os meus não correrem demais. É só o {t}.
Não estudei muito. A gente já sabe onde eles erram: em campo.
Meu auxiliar perguntou se levava o time reserva. Pensei uns segundos.
Eles falam de tradição. Eu falo de tabela.
Clássico é onde menino vira homem e o {t} vira meme.
Vou cumprimentar antes do jogo. Depois ele costuma sair rápido.
A torcida deles canta bonito. Dá até para ouvir a tristeza.
Falta um detalhe para o {t} ganhar da gente: gol.
`),
tecRespeita: L(`
O professor {n} faz um trabalho sério. Vai ser um jogo grande.
Contra o {t} não existe favorito. Existe quem erra menos.
Tenho respeito por ele. Depois do jogo a gente toma um café.
É difícil preparar o time contra o {n}. Ele sempre muda alguma coisa.
Quem gosta de futebol vai gostar deste jogo. Eu já estou gostando.
`),
tecReencontro: L(`
{p} e {n} se reencontram, agora com {p} no {r}. O aperto de mão vai durar meio segundo.
Mudou o clube, não mudou o assunto: {p} volta a cruzar o caminho de {n}, desta vez pelo {r}.
Velhos conhecidos: {p} assume a prancheta do {r} e ainda não apagou {n} da lista.
`),
// ---------- rival pessoal: antes, por jeito dele ----------
provMarrento: L(`
Não preciso de sorte. Preciso que {n} esteja em campo para ver de perto.
Me perguntam de {n}. Eu pergunto: quem?
Melhor da posição? Essa conversa acaba no apito.
Já separei a camisa para dar de presente. Autografada, para ele estudar.
{n} joga bem. Contra os outros.
Comparar comigo é bom para a carreira dele. Dou essa força.
Vou fazer o gol e apontar para a arquibancada. Ele vai saber.
Todo filme precisa de coadjuvante. Bem-vindo, {n}.
`),
provZoeiro: L(`
{n}, traz um lanche, porque você vai ficar parado olhando.
Sonhei que {n} ganhava de mim. Aí caí da cama.
Mandei flores para o {n}. O cartão diz “melhoras”.
Se ele fizer gol eu danço a dança do pinguim. Se eu fizer, ele dança.
Avisem o {n} que a chuteira é no pé. Parece que faltou esse vídeo.
Já criei a figurinha dele chorando. É só esperar o domingo.
{n} é tão rápido que chega antes da bola. E ela nem aparece.
Fiz um bolão: quantas vezes ele vai olhar para o banco pedindo água?
`),
provCerto: L(`
{n} me faz treinar mais. Domingo quero mostrar o resultado.
Admiro o {n}. E quero muito ganhar dele.
A comparação me honra. Que vença quem trabalhar melhor.
Ele está num grande ano. O meu precisa ser maior.
Vou cumprimentar antes e depois. No meio, sinto muito.
A gente se empurra para cima. O futebol agradece.
`),
provCalado: L(`
...
Sem comentários. A tabela fala.
Ele sabe. Eu sei.
Domingo.
Pergunta do {n}? Próxima.
Prefiro jogar.
`),
rivalVenceu: L(`
{p} publicou só uma foto do placar. Três milhões entenderam a indireta.
{p} passou assobiando na zona mista. Reconheceram a música: era o hino do seu time.
“Hoje deu para mim”, disse {p}, com o sorriso de quem ensaiou a frase.
{p} dormiu abraçado com a nota do jogo.
{p} pediu a sua camisa. Disse que era para o pano de chão. Depois disse que era brincadeira.
{p} ganhou a noite e avisou: “Tem mais”.
`),
rivalPerdeu: L(`
{p} saiu sem falar. O fone de ouvido nem estava ligado.
{p} culpou o gramado, a bola, o vento e o fuso horário.
{p} passou por você, parou, pensou e deu dois tapinhas no seu ombro. Doeu mais nele.
“Hoje ele foi melhor”, admitiu {p}. A assessoria pediu para apagar.
{p} trocou a foto do perfil por uma paisagem.
{p} ficou uma hora a mais chutando no gol vazio. O roupeiro já foi dormir.
`),
rivalPassou: L(`
{p} chega a {x} gols e passa você na conta. Ele postou uma seta para cima.
Virou a artilharia: {p} tem {x}, você tem {y}. O programa da tarde não fala de outra coisa.
{p} fez mais um e deixou você para trás: {x} a {y}. Alguém avisa o seu despertador.
`),
vocePassou: L(`
Você chega a {y} gols e deixa {p} para trás ({x}). A torcida já fez a figurinha.
Mudou o líder do duelo: {y} seus, {x} de {p}. Ele curtiu a postagem e descurtiu.
Passou! {y} a {x} contra {p}. O telão do bar repetiu quatro vezes.
`),
rivalDespede: L(`
{p} pendura as chuteiras e deixa um recado: “{n} me obrigou a ser melhor. Ódio e obrigado.”
{p} se aposenta. Na última entrevista falou mais de você do que dos títulos.
Acabou: {p} para de jogar. Guardou a sua camisa na sala, virada para a parede.
`),
// ---------- cobrança da torcida ----------
cobraMal: L(`
São {x} sem ganhar do {r}. Meu filho acha que é regra.
Perde pro {r} de novo e eu devolvo o carnê, a camisa e o amor.
Já são {x} jogos. Tem vinho com menos tempo que essa seca.
Não aguento mais o meu cunhado. Ganhem, é questão de saúde pública.
A gente aceita quase tudo. Freguês do {r}, não.
`),
cobraBem: L(`
Ganhamos os últimos e queremos mais. Torcida não tem fundo.
O {r} chega mordido. Entrem mordendo primeiro.
Está bom, mas pode ficar engraçado. Capricha no placar.
Manda no clássico quem quer. Continuem querendo.
`),
cobraNormal: L(`
Vale três pontos na tabela e uma semana de paz no trabalho.
Pode errar passe. Não pode errar de vontade.
Deixa tudo no campo. O uniforme a gente lava.
Joguem por quem vai ver o jogo de pé, no fundo do bar.
Clássico não se joga, se ganha. Li num muro e concordei.
`),
// ---------- apostas amigáveis: [o que se aposta, se ganhar, se perder] ----------
apostas: L(`
o presidente que perder lava o ônibus do outro|O presidente do {r} lavou o ônibus do {t} de terno. Ficou uma mancha, de propósito.|O presidente do {t} lavou o ônibus do {r}. Aplaudiram quando ele fez as rodas.
o mascote que perder dança no estádio do outro|O mascote do {r} dançou no nosso gramado. Tinha ritmo, para piorar.|O nosso mascote dançou no estádio do {r}. A cabeça caiu no refrão.
quem perder doa mil cestas básicas|O {r} pagou: mil cestas entregues, com um bilhete mal-humorado em cada uma.|O {t} entregou mil cestas. Perdemos o jogo, ganhou o bairro.
o perfil do perdedor usa o escudo do outro por um dia|O perfil do {r} amanheceu com o escudo do {t}. O estagiário deles pediu demissão.|O perfil do {t} passou o dia com o escudo do {r}. Bloqueamos os comentários e os espelhos.
quem perder paga o churrasco das duas diretorias|O {r} pagou o churrasco. Compraram carne de segunda e disseram que era tradição.|O {t} pagou o churrasco. O presidente deles repetiu quatro vezes, sem necessidade.
o técnico que perder dá entrevista com o cachecol do outro|O técnico do {r} falou com o cachecol do {t}. Disse que pinicava.|Você deu entrevista com o cachecol do {r}. Era quentinho, o que deu mais raiva.
quem perder corta a grama do CT do outro|O roupeiro do {r} cortou a nossa grama. Escreveu “sorte” no meio-campo.|O nosso pessoal cortou a grama do {r}. Ficou ótima, infelizmente.
o perdedor canta o hino do vencedor no telão|O {r} cantou o nosso hino no telão. Desafinou no nome do {t}, três vezes.|Cantamos o hino do {r} no telão. Metade do elenco sabia a letra. Investigação aberta.
quem perder pinta o muro da escola do bairro|O {r} pintou o muro da escola. As crianças pediram a cor do {t}.|O {t} pintou o muro da escola. Ficou bonito e um menino corrigiu a nossa placa.
o perdedor serve café na sala de imprensa do outro|O diretor do {r} serviu café para a imprensa. Frio. Combinou com o jogo dele.|O nosso diretor serviu café no {r}. Pediram com açúcar e com humildade.
`),
apostasEu: L(`
quem perder posta uma foto com a camisa do outro|{p} postou a foto com a sua camisa. Legenda: “sem comentários”. Teve 90 mil comentários.|Você postou a foto com a camisa do {p}. Ele imprimiu.
quem perder paga o jantar, e o outro escolhe o lugar|{p} pagou o jantar. Você pediu a sobremesa mais cara e olhou nos olhos dele.|Você pagou o jantar. {p} levou a família. E os vizinhos.
quem perder grava um vídeo elogiando o outro|{p} gravou 40 segundos de elogio com cara de dor de dente.|Você elogiou {p} por 40 segundos. O seu empresário chorou de rir.
quem perder doa chuteiras para uma escolinha|{p} doou 50 pares. As crianças perguntaram por você.|Você doou 50 pares. As crianças pediram o autógrafo do {p}. Faz parte.
quem perder muda o toque do celular para o hino do outro|O celular do {p} tocou o hino do {t} no vestiário. Silêncio histórico.|O seu celular tocou o hino do {r} no meio da preleção. O técnico riu. Por dentro, não.
`),
// ---------- depois do clássico ----------
posGanhou: L(`
A cidade amanheceu com as cores do {t}. O padeiro do {r} abriu às onze.
Clássico é do {t}. Tem gente do {r} dizendo que nem gosta tanto de futebol.
Ganhar do {r} rende: buzinaço, meme e desconto na barbearia.
O {t} venceu e a resenha já tem data para acabar: nunca.
Funcionários que torcem pro {r} descobriram uma gripe forte na segunda-feira.
Três pontos na tabela e um ano de assunto no elevador.
`),
posPerdeu: L(`
O {r} levou o clássico. Hoje é dia de fone de ouvido e boné baixo.
Derrota no clássico: o grupo da família bateu o recorde de figurinhas.
O {t} perdeu e a segunda-feira começou no domingo.
O torcedor do {r} deu bom dia para todo mundo. Todo mundo mesmo.
Dói. E dói mais porque o vizinho aprendeu a tocar corneta.
A torcida do {t} pediu silêncio. O bairro respondeu com buzina.
`),
posEmpatou: L(`
Empate no clássico: os dois lados garantem que mereciam mais.
Ninguém ganhou, ninguém zoou. A cidade está estranhamente educada.
Tudo igual. A discussão do bar vai precisar de prorrogação.
Empate que cada um conta de um jeito. Menos o vendedor de cerveja, que venceu.
`),
memElimina: L(`
{t} elimina o {r} e guarda a foto do vestiário para a eternidade.
O {r} cai diante do {t}. Tem mosaico pronto para os próximos dez anos.
Mata-mata resolvido: passa o {t}, fica o {r}, nasce uma mágoa.
`),
memEliminado: L(`
O {r} tira o {t} do mata-mata. Ninguém vai esquecer, principalmente porque eles não vão deixar.
O {t} cai para o {r}. A palavra “revanche” foi escrita no quadro do vestiário.
Fim da linha contra o {r}. O calendário do próximo ano já tem um jogo circulado.
`),
nasceu: L(`
Já dá para chamar de clássico: {t} x {r} ganhou raiva, história e vendedor de bandeira.
{t} e {r} não se bicam mais. A polícia já mapeou os bares.
Antes era só um jogo. Agora {t} x {r} separa mesa de almoço.
`),
// ---------- arbitragem de vídeo ----------
varContra: L(`
Gol do {t} anulado aos {x}. A linha do vídeo passou pela unha do pé, segundo a cabine.
Lance do {t} cai no vídeo aos {x}. O bar inteiro virou perito em perspectiva.
Aos {x}, a cabine chamou e o {t} perdeu o grito. A imagem que explica é a que ninguém mostra.
O vídeo tirou o lance do {t} aos {x}. Tem engenheiro medindo a tela da TV com régua.
`),
varFavor: L(`
Gol do {r} anulado aos {x}. A torcida deles quer abrir a cabine com chave de fenda.
O vídeo salvou o {t} aos {x}. O {r} já pediu o áudio, a foto e a lista de convidados.
Aos {x}, a tela apagou o gol do {r}. Metade da cidade viu impedimento, a outra viu complô.
`),
penContra: L(`
Pênalti para o {r} aos {x} decide o jogo. O contato foi de amizade, diz a torcida do {t}.
Aos {x}, o juiz apontou a marca contra o {t}. Em câmera lenta até abraço vira falta.
`),
penFavor: L(`
Pênalti para o {t} aos {x} decide. A torcida do {r} viu mergulho, nado e saída da piscina.
Aos {x}, o juiz marcou para o {t}. O {r} pede para rever também o jogo do ano passado.
`),
audioBom: L(`
O áudio saiu: a cabine se confundiu de camisa. A liga pediu desculpas em nota de duas linhas.
Áudio liberado: dá para ouvir “ih”. A federação afastou a equipe por uma rodada.
Saiu o áudio. Discutiram o lance por três minutos e o lanche por dois. A liga admitiu o erro.
`),
audioRuim: L(`
O áudio saiu e a cabine estava certa. Constrangedor, mas educativo.
Áudio liberado: tudo dentro da regra. O assunto morreu mais rápido do que nasceu.
No áudio só se ouve gente fazendo o trabalho direito. Que azar.
`),
// ---------- assuntos do momento ----------
tagClassico: L(`
#SemanaDe{R}
#HojeTem{T}x{R}
#{T}x{R}
#ClássicoNãoSeExplica
#DomingoÉDiaDeMeme
`),
tagVenceu: L(`
#ÉDo{T}
#AlugueiUmTríplex
#{T}MandaAqui
#Freguês{R}
#DormeCom{T}
`),
tagPerdeu: L(`
#Acorda{T}
#VergonhaNoClássico
#Fecha{T}
#LutoNo{T}
`),
tagVar: L(`
#CabineCega
#MostraOÁudio
#LinhaTorta
#VídeoMeAjuda
#UnhaImpedida
`),
tagXgPerdeu: L(`
#MereciaMais
#GolsEsperadosJogosPerdidos
#AEstatísticaChora
`),
tagXgVenceu: L(`
#MeioChanceDoisGols
#GanhouNaMarra
#OComputadorDiscorda
`),
txtXgPerdeu: L(`
O {t} criou para {x} gols, o {r} para {y}. O placar não leu o relatório.
Nos números, {x} a {y} para o {t}. No campo, foi o contrário. O analista está abraçado na planilha.
Gols esperados: {t} {x}, {r} {y}. Esperados, porque não vieram.
`),
txtXgVenceu: L(`
O {t} venceu criando só {x} contra {y}. O computador pediu para rever a conta.
Gols esperados: {r} {y}, {t} {x}. Três pontos inesperados.
Com {x} de gols esperados, o {t} fez o que a planilha não previa.
`),
txtGoleada: L(`
O {r} levou {y} do {x} e pediu a bola de volta para ver se era a mesma.
{x} {y} {r}. O placar eletrônico pediu adicional noturno.
Depois do {y}, a defesa do {r} foi vista procurando emprego de porteiro. Recusaram: deixa passar.
{y}! A torcida do {x} saiu rouca. A do {r} saiu no intervalo.
{x} faz {y} no {r}. O telão ficou sem número.
{y} para o {x} em cima do {r}. O goleiro pediu para sair do grupo.
Goleada do {x}: {y}. A torcida do {r} foi embora e levou a luz.
`),
txtLider: L(`
{x} lidera a artilharia com {y} gols e já tem figurinha própria.
{y} gols de {x}. Zagueiro da liga pede para trocar de turno.
`),
txtTecnico: L(`
{x} fora do {r}. O churrasco de despedida já estava marcado desde março.
O {r} agradeceu a {x} em nota de três linhas. Duas eram do patrocinador.
Acabou para {x} no {r}. O crachá parou de abrir a porta às nove da manhã.
Troca no {r}: sai {x}, entra o discurso de projeto de longo prazo.
{x} caiu no {r}. O perfil de vagas abriu antes da nota oficial.
O {r} demitiu {x}. A mala estava pronta há três rodadas.
`),
txtBoato: L(`
{x} no {r}? Um torcedor jura que viu a mala. Era a dele.
O empresário de {x} disse que não há nada com o {r}. Portanto, há.
{x} seguiu o {r} nas redes, deixou de seguir e seguiu de novo. Mercado agitado.
Falam em {x} no {r}. O roupeiro já perguntou o tamanho da camisa.
{x} no {r}? O avião particular saiu, pousou e era de um dentista.
Dizem que {x} já escolheu a camisa no {r}. A fonte é o primo do motorista.
Viram {x} jantando perto do {r}. Pediu peixe. Analistas estudam o peixe.
{x} curtiu uma foto do {r} às três da manhã. O futebol não dorme.
{x} a caminho do {r}, diz perfil com foto de carro.
`),
memeBom: L(`
O meme pegou. Até o rival compartilhou, com raiva.
Virou figurinha em dez minutos. O estagiário ganhou folga.
Todo mundo riu, inclusive quem não devia.
`),
memeRuim: L(`
Ninguém riu. Uma pessoa explicou a piada, o que piorou.
O meme chegou três dias atrasado e com erro de português.
A piada voltou contra. O print é eterno.
`),
serioBom: L(`
Falou pouco e bem. Virou frase de caderno.
O recado foi elogiado até por quem discorda.
Postura boa. O patrocinador mandou um coração.
`),
// ---------- janela ----------
chapeu: L(`
O {r} atravessou: ligou para {x} quando a gente já escolhia o número da camisa.
Tem chapéu vindo aí: {x} estava apalavrado com o {t} e o {r} ofereceu mais cedo e mais alto.
O {r} soube do nosso interesse em {x} e resolveu ter o mesmo gosto.
`),
chapeuLevou: L(`
{r} dá um chapéu no {t} e anuncia {x} com um vídeo de gente usando chapéu.
{x} é do {r}. A postagem oficial tem um chapéu. Só um chapéu.
O {r} leva {x} no detalhe e a torcida do {t} descobre pela foto do almoço.
`),
chapeuDeu: L(`
O {t} cobre a oferta e tira {x} do {r} aos 45 do segundo tempo da negociação.
{x} é do {t}! O {r} já tinha até gravado o vídeo. Vai ficar para bônus.
Virada no mercado: {x} desce do carro do {r} e assina com o {t}.
`)
};
raiz.WFM = raiz.WFM || {}; raiz.WFM.TextosRivais = T;
if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
