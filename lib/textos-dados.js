/* BANCO DE TEXTOS: variações das frases do jogo (narração, redes, entrevistas, jornal, conversas), para não repetir sempre as mesmas.
   Escritas para o jogo: nenhuma pessoa, marca ou emissora de verdade. Uma frase por linha; {x} é o marcador que o módulo troca.
   Regras: times e clubes entram SEM artigo (o nome pode ser masculino ou feminino) e, na narração, cada marcador aparece uma vez só.
   Quem usa guarda o texto antigo como reserva: sem este arquivo o jogo continua igual.
   Uso: Textos.lista(chave, reserva)  -> reserva + banco, para o MESMO sorteio que o módulo já fazia (não gasta rng a mais)
        Textos.um(C, chave, reserva, { x: valor }, passo) -> uma frase escolhida pela semente e pela data, sem usar o rng da carreira */
(function (raiz) {
'use strict';
const L = s => s.trim().split('\n').map(x => x.trim()).filter(Boolean);
const B = {
/* ==================== NARRADOR: {a} principal, {b} outro, {T} time, {m} motivo ==================== */
'narrador.GOL': L(`
Gol! {T} faz a festa com {a}!
{a} bateu no cantinho e correu para o abraço!
Bola na rede! {a} deixa a marca dele!
Não teve jeito para o goleiro: gol de {a}!
{T} comemora! {a} apareceu na hora certa!
Lá no fundo do gol! {a} resolveu!
{a} finalizou como manda o figurino. Gol!
Estufou a rede! {a} levanta a torcida!
Quem tem {a} tem gol! {T} balança a rede!
Frieza pura de {a}! Olhou para o goleiro e guardou!
É gol, é grito, é abraço! {a} marca!
{a} estava onde o artilheiro tem que estar!
Entrou! {a} sai comemorando com os braços abertos!
{T} acha o caminho do gol com {a}!
Goleiro para um lado, bola para o outro: {a} marcou!
A torcida nem sentou ainda! Gol de {a}!
{a} pegou bem na bola, e ela morreu na rede!
Que categoria! {a} define e {T} vibra!
Pode anotar na súmula: gol de {a}!
Explode a arquibancada! {a} acaba de marcar!
`),
'narrador.GOL_PEN': L(`
{a} deslocou o goleiro e guardou!
Na marca da cal, {a} não brinca. Gol!
Bola no cantinho! {a} converte o pênalti!
{a} tomou distância, esperou o goleiro cair e fez!
Gol! {T} aproveita o pênalti com {a}!
Pênalti bem batido é assim: {a} manda no canto!
Forte e rasteiro! {a} balança a rede da marca do pênalti!
O goleiro até acertou o canto, mas {a} bateu bem demais!
Sangue frio de {a}! Pênalti convertido!
{a} beijou a bola, ajeitou e mandou para dentro!
`),
'narrador.DIFICIL': L(`
Defesaça de {a}! A bola tinha endereço!
{a} foi buscar no cantinho!
Na ponta dos dedos! {a} manda para longe do gol!
Que reflexo de {a}! Ninguém acreditou!
{T} respira aliviado: {a} salvou!
{a} fechou o ângulo e ganhou o duelo!
O grito de gol ficou preso na garganta! Culpa de {a}!
{a} esticou o braço e operou um milagre!
É goleiro ou é gato? Que salto de {a}!
Defesa de campeonato! {a} está inspirado!
{a} caiu no tempo certo e espalmou!
Com o pé, com a mão, do jeito que deu! {a} evita o gol!
Hoje está difícil passar por {a}!
Era gol feito! Só esqueceram de avisar {a}!
`),
'narrador.SIMPLES': L(`
{a} encaixa sem susto.
Defesa tranquila de {a}.
{a} só esperou a bola chegar.
Veio no meio do gol, e {a} agradece.
Bola dominada por {a}, que já pensa na reposição.
{a} cai na bola e acalma a defesa.
Faltou força no chute. {a} segura.
Nem precisou pular: {a} fica com a bola.
{a} abraça a bola e deixa o tempo passar.
Fácil para {a}, que estava bem colocado.
`),
'narrador.FORA': L(`
{a} chutou, mas a bola subiu demais.
Tiro de meta! {a} errou a mira.
{a} tentou o canto e mandou pela linha de fundo.
Sem perigo: o chute de {a} saiu longe.
{a} abriu demais o pé e perdeu o alvo.
A intenção foi boa, {a}, mas a pontaria não ajudou.
{a} se precipitou e chutou para fora.
O goleiro só acompanhou o chute de {a} com os olhos.
{a} arriscou, e o gandula já foi buscar.
Finalização de {a}, longe do gol.
{a} pegou mal na bola. Tiro de meta.
Chute de {a} por cima do gol.
Bateu na orelha da bola! {a} não gostou nem um pouco.
`),
'narrador.QUASE': L(`
Quase! {a} tirou tinta da trave!
{a} põe as mãos na cabeça! Era a chance do jogo!
A torcida já estava de pé! {a} mandou para fora!
Que chance perdida por {a}!
Faltou um palmo para {a} fazer a festa!
{a} tinha o gol inteiro na frente e errou!
Não entrou por capricho! {a} nem acredita!
Era só empurrar! {a} desperdiça!
O banco inteiro levantou para comemorar, e {a} perdeu!
Essa vai doer no replay, {a}!
Passou lambendo o poste! {a} lamenta!
Cara a cara com o gol, {a} errou o alvo!
`),
'narrador.TRAVE': L(`
Caprichosa! A bola de {a} bate no poste!
Tremeu a trave! {a} por pouco não marca!
O goleiro estava batido, mas a trave salvou! Que chute de {a}!
No pé da trave! {a} fica no quase!
A bola de {a} escolheu o ferro!
Na trave! {a} olha para o céu e não acredita!
Bateu na trave e saiu! {a} merecia sorte melhor!
Faltou um dedinho! {a} acerta o travessão!
O barulho foi seco: a bola de {a} explodiu na trave!
A trave está de mal com {a}!
`),
'narrador.BLOQUEADO': L(`
{a} chuta, e a zaga abafa.
Bateu no zagueiro! {a} fica sem o chute.
A marcação chegou junto e travou {a}.
Bola prensada: {a} não conseguiu finalizar.
{a} demorou um segundo a mais e foi bloqueado.
Tinha uma muralha na frente de {a}.
O zagueiro deu o corpo e parou o chute de {a}.
{a} armou o chute, e o carrinho veio salvador.
Carimbou a defesa! {a} pede desvio.
Muita gente na área: o chute de {a} não passa.
`),
'narrador.PEN_PERDIDO': L(`
Para fora! {a} perde o pênalti!
{a} olha para o gramado: pênalti perdido!
Isolou o pênalti! {a} não acredita!
Pênalti não é gol antes de entrar! {a} errou!
{a} bateu mal e jogou fora a chance!
O goleiro comemora! {a} não fez o pênalti!
Silêncio na torcida: {a} perdeu a cobrança!
`),
'narrador.PEN_NERVO': L(`
A responsabilidade pesou! {a} perde o pênalti!
Dava para ver no rosto de {a}: o nervosismo venceu a cobrança!
{a} correu para a bola sem confiança e errou!
Que pressão! {a} sentiu o momento e desperdiçou o pênalti!
O gol ficou pequeno para {a}! Pênalti perdido!
`),
'narrador.CONFUSAO': L(`
Esquentou! {a} e {b} trocam empurrões e a turma do deixa-disso chega!
{a} foi tirar satisfação com {b}, e virou uma roda no meio do campo!
Ninguém quer conversa! {a} e {b} precisam ser separados!
Climão em campo! {a} encarou {b}, e os bancos se levantaram!
O árbitro apita sem parar! {a} e {b} se desentenderam feio!
Deu empurra-empurra! Tudo começou com {a} e {b}!
Sobrou dedo na cara! {a} e {b} perderam a cabeça!
`),
'narrador.FALTA_PEN': L(`
Pênalti! {a} chegou atrasado e pegou {b}!
{b} caiu na área, e o árbitro não teve dúvida: pênalti de {a}!
Na cal! {a} calçou {b} dentro da área!
Que bobeira de {a}! Derrubou {b} na área, e é pênalti!
{a} foi na perna de {b}! Pênalti marcado!
O apito soou forte! Pênalti de {a} em {b}!
Penalidade máxima! {b} passou, e {a} derrubou!
`),
'narrador.PERIGOSA': L(`
{a} derruba {b}, e a falta é de frente para o gol.
Falta boa para bater! {a} chegou duro em {b}.
{b} ia embora, e {a} parou na falta.
Lugar perigoso: {a} segurou {b} na entrada da área.
Prepara a barreira! Falta de {a} em {b}.
{a} não achou a bola, só achou {b}. Falta.
Cheiro de gol nessa falta! {b} sofreu, {a} reclama.
{b} pediu, o árbitro deu: falta de {a} perto da área.
`),
'narrador.AMARELO': L(`
Amarelo para {a}, que agora precisa de cuidado.
{a} reclama, mas o cartão já saiu do bolso.
Entrada forte de {a}. Cartão amarelo.
O árbitro chama {a} e mostra o amarelo.
{a} vai jogar pendurado daqui para a frente.
Cartão justo: {a} parou a jogada na falta.
{a} levou o amarelo e olhou para o banco.
Mais um para a caderneta do árbitro: {a}.
{a} exagerou na força e foi punido.
`),
'narrador.VERMELHO': L(`
Cartão vermelho! {a} deixa {T} com um a menos!
Rua! {a} está fora do jogo!
Não tem conversa: vermelho para {a}!
{a} perdeu a cabeça e foi expulso!
Expulso! {a} sai de campo sem olhar para trás!
O árbitro não pensou duas vezes: {a} vai embora mais cedo!
Vermelho! {T} vai ter que se virar sem {a}!
Que prejuízo! {a} recebe o vermelho!
`),
'narrador.SUB': L(`
Mudança em {T}: entra {b}, sai {a}.
{a} deixa o campo, e {b} vem para o jogo.
Placa levantada: sai {a}, entra {b}.
{b} já está pronto. Quem sai é {a}.
Mexe o banco: {b} ganha uma chance no lugar de {a}.
{a} cumpriu o papel dele. Agora é com {b}.
Troca feita: {a} por {b}.
{b} entra com fôlego novo, e {a} vai para o banco.
Conversa rápida na beira do campo: {b} entra, {a} sai.
`),
'narrador.LESAO': L(`
{a} põe a mão na coxa e pede atendimento.
{a} não aguenta seguir e deixa o campo.
Notícia ruim: {a} se machucou.
O médico entra correndo para ver {a}.
{a} tentou voltar, mas não deu.
Aplausos para {a}, que sai com dores.
Baixa em {T}: {a} não tem condições de continuar.
{a} sai mancando. Fica a torcida pela recuperação.
`),
'narrador.ESCANTEIO': L(`
Tem escanteio. {a} ajeita a bola na bandeirinha.
{a} levanta o braço e se prepara para o escanteio.
A zaga joga para escanteio. {a} vai bater.
Zagueiros na área! {a} cobra o escanteio.
Bola parada para {T}: escanteio.
Mais um escanteio, e {T} aperta.
Olho na segunda trave! {a} vai levantar.
{a} pede calma e arruma a bola no quarto de círculo.
`),
'narrador.IMPEDIMENTO': L(`
{a} se adiantou, e o assistente marcou.
Não valeu a corrida: {a} estava impedido.
Por um passo! Impedimento de {a}.
A defesa subiu, e {a} ficou na banheira.
{a} reclama, mas estava na frente mesmo.
Apressadinho! {a} partiu antes do passe.
Impedido. {a} volta caminhando.
A linha de defesa pegou {a} no flagra.
`),
'narrador.DRIBLE': L(`
{a} balançou o corpo e foi embora!
Que ginga de {a}!
{a} chamou para dançar e passou!
A torcida faz olé para {a}!
{a} passou por {b} como quem passa por um cone!
{b} foi para um lado, {a} foi para o outro!
Cadê a bola, {b}? Está com {a}!
{a} limpou a marcação com estilo!
Que facilidade de {a} no um contra um!
{a} deixou {b} na saudade!
`),
'narrador.VAR_GOL': L(`
Segura a festa! O gol de {a} passa pelo VAR.
{a} já comemorou, mas o VAR quer olhar de novo.
Dedos cruzados: o gol de {a} está em análise.
Todo mundo olhando para o árbitro: vale ou não vale o gol de {a}?
Tem checagem no gol de {a}. Haja coração!
`),
'narrador.VAR_PENALTI': L(`
Pênalti ou não? O árbitro vai olhar na tela.
O VAR pediu para rever o lance do pênalti.
Atenção: revisão de pênalti, e ninguém respira no estádio.
O árbitro desenha a tela com os dedos. O pênalti está em revisão.
`),
'narrador.VAR_CONFIRMADO': L(`
Confirmado! Agora pode comemorar.
O árbitro aponta: está valendo!
Sem mudança: o VAR concorda com o campo.
A imagem não deixou dúvida. Lance válido!
Checado e aprovado pelo VAR!
`),
'narrador.VAR_ANULADO': L(`
O VAR muda tudo: {m}. Lance anulado!
Pode guardar a comemoração! Motivo da anulação: {m}.
Anulado! O árbitro explica: {m}.
A torcida vaia, mas a decisão está tomada: {m}.
Volta tudo! O VAR viu: {m}.
`),
'narrador.PEN_DEFESA': L(`
{a} voou no canto e pegou o pênalti de {b}!
Defendeu! {b} bateu o pênalti, e {a} foi buscar!
{a} estudou {b} e pegou a cobrança!
Pênalti defendido! {a} leva a melhor sobre {b}!
{b} parou nas mãos de {a}! Que pênalti defendido!
Esperou até o fim! {a} segura a cobrança de {b}!
{a} é o herói! Pegou o pênalti de {b}!
`),
'narrador.CORTE': L(`
{a} chega antes e joga para longe.
Bem na cobertura, {a}.
{a} não quis saber e deu um chutão.
Corte providencial de {a}.
{a} limpa a área.
De cabeça, {a} alivia a defesa.
{a} adivinhou o passe e cortou.
Atento, {a} acaba com a jogada.
{a} põe ordem na defesa.
`),
/* frases próprias de cada narrador */
'narrador.classico.GOL': L(`
Lá vem {a}... bateu... entrou! Gol de {T}!
Que momento, amigo torcedor! {a} marca!
A bola viajou, a rede balançou: é gol de {a}!
Guarde essa imagem: {a} de braços abertos, e a torcida em festa!
Dominou, ajeitou, guardou! {a}!
`),
'narrador.classico.DIFICIL': L(`
Sensacional! {a} põe a mão na bola e muda a história!
Vai no canto, {a}! E foi! Que defesa!
A torcida aplaude de pé: defesa de {a}!
`),
'narrador.classico.TRAVE': L(`
Amigo torcedor, foi por um triz! {a} na trave!
Bateu, subiu, tocou no travessão! Que pena, {a}!
A trave diz que hoje não, {a}!
`),
'narrador.classico.QUASE': L(`
Ela ia entrando, ia entrando... e não entrou! {a}!
Amigo, essa não se perde! {a} lamenta!
Prendeu o ar o estádio inteiro! {a} errou por pouco!
`),
'narrador.classico.FORA': L(`
Lá se vai a bola de {a} pela linha de fundo.
Preparou bem, bateu mal. {a} manda para fora.
`),
'narrador.empolgado.GOL': L(`
Eu avisei! Eu avisei! {a} ia fazer! GOOOL!
Treme tudo! Treme tudo! Gol de {a}!
Vem abaixo, arquibancada! {a} balança a rede!
É agora! É agora! É gol! {a}!
Alô, vizinhança! Acorda que {a} marcou!
`),
'narrador.empolgado.DIFICIL': L(`
Que absurdo! Que absurdo de defesa! {a}!
Tem ímã nessa luva, {a}?
Eu já tinha gritado gol! {a} me calou!
`),
'narrador.empolgado.TRAVE': L(`
Trave! Trave! Trave! {a} quase derruba o gol!
Meu coração não aguenta! {a} no poste!
Ficou balançando até agora! Que chute de {a}!
`),
'narrador.empolgado.QUASE': L(`
Não, não, não! {a}, como é que perde essa?
Eu já estava de pé na cadeira! {a} errou!
Segura o meu microfone! {a} perdeu na frente do gol!
`),
'narrador.empolgado.FORA': L(`
Foi embora! Foi embora! {a} mandou para a rua!
Subiu, subiu e sumiu! {a} errou longe!
`),
'narrador.empolgado.AMARELO': L(`
Olha o cartão! Olha o cartão! É para {a}!
Calma, {a}! Tem jogo ainda!
`),
'narrador.empolgado.DRIBLE': L(`
Passou! Passou! {a} deixou todo mundo tonto!
Chama o detetive! {b} perdeu {a} de vista!
Ai, que maldade! {a} para cima de {b}!
`),
'narrador.poeta.GOL': L(`
O tempo parou para ver {a} marcar.
{a} riscou o ar, e a rede respondeu em aplauso.
Como a onda que encontra a areia, a bola de {a} encontrou o gol.
Uma tarde inteira cabe neste instante: gol de {a}.
{T} canta, e o verso de hoje é de {a}!
`),
'narrador.poeta.DIFICIL': L(`
{a} colheu a bola no ar como quem colhe uma flor.
Entre a bola e a rede havia um muro, e ele se chama {a}.
`),
'narrador.poeta.TRAVE': L(`
Ouviu-se um sino: era a bola de {a} na trave.
O poste guarda segredos. Hoje guardou o gol de {a}.
Tão perto do céu, tão longe da rede: {a} na trave.
`),
'narrador.poeta.QUASE': L(`
O gol abriu a porta, e {a} não entrou.
Há saudade até do que não foi: {a} perdeu a chance.
A rede esperou por {a}, e esperou em vão.
`),
'narrador.poeta.FORA': L(`
A bola de {a} preferiu passear na arquibancada.
O chute de {a} partiu sem dizer para onde ia.
`),
'narrador.poeta.DRIBLE': L(`
{a} escreveu uma curva, e {b} não soube ler.
Feito vento na cortina, {a} passou.
`),
'narrador.poeta.LESAO': L(`
O campo fica mais triste: {a} vai embora mancando.
`),
'narrador.raiz.GOL': L(`
Chegou, chegando! {a} botou para dentro!
Bola na casinha! {a} fez o dele!
Sem firula, sem conversa: gol de {a}!
É disso que o povo gosta! {a} guardou!
{a} deu uma bicuda, e a rede que se vire! Gol!
`),
'narrador.raiz.DIFICIL': L(`
Esse goleiro come feijão! Que defesa de {a}!
Luva grossa e coração grande! {a} pegou!
`),
'narrador.raiz.SIMPLES': L(`
Bola mansinha. {a} pegou com uma mão só.
{a} segurou e ainda deu bronca na zaga.
`),
'narrador.raiz.TRAVE': L(`
Pau! Na trave! Quase que {a} faz a alegria do povo!
Tirou lasca do poste! {a} quase guardou!
`),
'narrador.raiz.QUASE': L(`
Ô, {a}, essa era para empurrar com a barriga!
Rapaz, {a} perdeu um gol que não se perde nem descalço!
`),
'narrador.raiz.FORA': L(`
Essa caiu no quintal da vizinha! Capricha, {a}!
Pegou de canela! {a} mandou lá no estacionamento.
`),
'narrador.raiz.BLOQUEADO': L(`
A zaga botou o corpo! {a} achou foi uma parede.
`),
'narrador.raiz.CONFUSAO': L(`
Segura que o caldo entornou! {a} e {b} estão se estranhando!
`),
'narrador.raiz.AMARELO': L(`
{a} deu aquela chegada de zagueiro de várzea. Amarelo.
O juiz anotou {a} no caderninho.
`),
'narrador.raiz.DRIBLE': L(`
{b} foi comprar pão, e {a} passou!
Quebrou a cintura! {a} deixou {b} torto!
`),
'narrador.tatico.GOL': L(`
{T} encontrou o espaço entre as linhas, e {a} concluiu.
{a} chegou no tempo certo. Gol de quem lê bem o jogo.
A defesa olhou para a bola e esqueceu {a}. Gol!
Decisão rápida, execução limpa: gol de {a}.
{a} escolheu o melhor canto e não deu chance.
`),
'narrador.tatico.DIFICIL': L(`
{a} deu um passo à frente e diminuiu o ângulo. Grande defesa.
O posicionamento de {a} fez a diferença nesse lance.
`),
'narrador.tatico.QUASE': L(`
O movimento de {a} foi perfeito. O chute, não.
{a} tinha tempo para dominar. A pressa atrapalhou.
`),
'narrador.tatico.TRAVE': L(`
Finalização bem escolhida por {a}. Faltou só a sorte.
Por centímetros, {a} não acerta o ângulo.
`),
'narrador.tatico.FORA': L(`
{a} chutou desequilibrado, por isso a bola sobe.
Faltou apoio para {a}, que teve de arriscar.
`),
'narrador.tatico.BLOQUEADO': L(`
O zagueiro esperou a decisão de {a} e bloqueou.
`),
'narrador.tatico.IMPEDIMENTO': L(`
{a} atacou o espaço meio segundo antes. Impedido.
`),
'narrador.tatico.CORTE': L(`
Boa cobertura de {a}, que fecha a linha de passe.
Repare como {a} se posiciona antes do passe.
`),
'narrador.tatico.SUB': L(`
Sai {a}, entra {b}: a ideia é mudar o ritmo.
`),

/* ==================== REDES SOCIAIS: {n} primeiro nome do jogador, {t} time dele, {r} rival ==================== */
'rede.craque': L(`
{n} hoje jogou de terno 🎩
Partidaço de {n}! Paguei o ingresso com gosto
Que atuação! Emoldura esse jogo 🖼️
Se {n} joga assim, ninguém segura
Esse menino é diferente dos outros
Hoje foi aula de futebol 📚⚽
Jogou por ele e por mais três
Põe a braçadeira em {n} logo!
Meu filho já pediu a camisa de {n} 👕
{n}, você me fez sorrir hoje
Não vendam {n} por dinheiro nenhum!
Nota dez, e ainda acho pouco 🔟
Que visão de jogo, que calma, que craque
Eu vi {n} jogar e vou contar para os netos
Atuação de seleção 👀
Jogou tanto que até a minha sogra elogiou 😂
Mais uma noite de gala de {n} ✨
Sai da frente que {n} está voando 🚀
Já pode começar a fazer a estátua 😅
`),
'rede.bom': L(`
Jogou simples e jogou bem
Regular como sempre. É disso que o time precisa
{n} correu o campo todo hoje 🏃
Gostei! Continua nesse ritmo
Discreto, mas importante
Hoje deu gosto de ver a vontade
Boa, {n}! Semana que vem tem mais
Fez a parte dele direitinho ✅
Se todo mundo tivesse essa raça...
Está ganhando confiança, dá para ver
{n} merece ser titular
Não apareceu muito, mas não errou quase nada
Bom jogo! Só falta soltar mais o pé
Atuação segura, sem inventar 👌
Cada vez mais à vontade no time
Suou a camisa, tem o meu respeito
`),
'rede.gol': L(`
Gritei tanto que acordei o prédio 😂
{n} sabe onde fica o gol!
Que frieza na hora de bater 🥶
Guardou! Do jeitinho que eu gosto
Mais um para a conta de {n} 📈
Bola na rede e sorriso no rosto 😁
Eu falei no grupo que {n} ia marcar hoje!
Gol de quem tem estrela ⭐
Já vi o replay umas vinte vezes
Faz mais um que está pouco 😅
Quando a bola chega em {n}, eu já levanto do sofá
Gol bonito até no rádio 📻
Deixou o dele e saiu ovacionado 👏
O goleiro está procurando a bola até agora
Meu ídolo marcou, meu dia está salvo ❤️
`),
'rede.ruim': L(`
Dia para esquecer, {n}
Errou passe demais hoje...
Banco faz bem para refletir, viu?
Jogou de chinelo? 🩴
Você pode muito mais que isso
Sumiu em campo, procurei e não achei 🔎
Acorda, {n}! A temporada já começou
Acontece, mas não pode virar rotina
Faltou vontade, e isso eu não perdoo
Hoje até eu fazia melhor, e olha que eu sou ruim
Muita firula e pouca bola
Cabeça no lugar e bola no pé, {n}
Nem parecia o {n} que a gente conhece
Está devendo futebol faz tempo
Descansa e volta melhor
`),
'rede.derrota': L(`
Hoje eu nem janto 😞
Perder faz parte, mas desse jeito dói
Desliguei a TV antes do fim
Faltou alma, faltou tudo
Na vitória e na derrota, eu estou aqui 💙
Amanhã eu não apareço no trabalho
Que sofrimento é torcer para esse time
Levanta a cabeça que tem jogo já já
O time parou no segundo tempo, impressionante
Volto a falar com vocês na próxima vitória
Alguém tem um remédio para dor de derrota? 💊
Precisa mudar muita coisa aí
Doeu, mas quarta-feira eu estou lá de novo
Não dá para dormir com uma derrota dessas
Ninguém larga {t} por causa de um jogo ruim!
`),
'rede.rival': L(`
Clássico ganho, semana feliz 😁
A cidade tem dono! 👑
Vai ter zoeira no trabalho amanhã até cansar
Alguém viu a torcida de {r}? Sumiu 👀
Hoje eu durmo com a camisa do time
Dever de casa feito: clássico no bolso ✅
Silenciamos o rival 🤫
Pode mandar mensagem para o cunhado que torce para {r} 📱
Clássico não se joga, se ganha!
Que noite! Rouco e feliz
Cadê os valentes da semana passada? 😂
Vitória no clássico vale por duas
Eles falaram a semana toda, a gente respondeu em campo
`),
'rede.rivalPerde': L(`
Tudo, menos perder para {r}
Vou desligar o celular até segunda 📵
Perder clássico tira o sono da gente
Entraram em campo como se fosse um treino
Vocês não sabem o que é ouvir piada a semana toda
Faltou raça, e em clássico isso é tudo
O próximo clássico é obrigação!
Meu vizinho já está buzinando na rua 😤
Queria ver metade da vontade que eu tenho aqui da arquibancada
Clássico perdido não se esquece fácil
`),
'rede.rivalEmpata': L(`
Empate em clássico não alegra ninguém
Dava para ganhar de {r}, faltou coragem
Clássico amarrado, nervoso, do jeito que eu detesto 😅
Pelo menos ninguém vai me zoar amanhã
Queria mais, mas {r} também não levou nada
Saí do clássico sem voz e sem vitória
`),
'rede.zoa': L(`
Já pode devolver o ingresso 😂
Muito nome para pouca bola
Joga muito... no videogame 🎮
Um jogo bom por ano, né? 🙄
Esse é o craque de vocês? Que fase
Nem suou a camisa, já pode reaproveitar
Meu avô marca {n} de bengala 😂
Só aparece em foto
Hoje teve sorte, na próxima a gente conversa
Vocês comemoram cada coisa...
Craque de segunda a sexta. No jogo, some
`),
'rede.imprensa': L(`
{n} mostrou por que é peça importante no time.
Análise: {n} venceu quase todos os duelos que disputou.
{n} cresce no momento certo da temporada.
Rodada de destaque para {n}, um dos melhores em campo.
A regularidade de {n} já chama a atenção da crítica.
{n} dá mais uma resposta em campo e ganha moral.
O time joga melhor quando a bola passa por {n}.
{n} está na nossa seleção da rodada.
Os números não mentem: boa fase de {n}.
Treinadores rivais já montam marcação especial para {n}.
`),
'rede.imprensaRuim': L(`
{n} tem atuação apagada e sai de campo cabisbaixo.
Análise: {n} participou pouco do jogo.
{n} ainda procura o melhor futebol nesta temporada.
Fase difícil: {n} volta a render abaixo do esperado.
{n} errou decisões simples e foi cobrado pela torcida.
O que acontece com {n}? O debate está aberto.
{n} precisa reagir para não perder espaço.
`),
'rede.vermelho': L(`
Que irresponsabilidade! Jogamos com um a menos por sua causa
Precisava daquela entrada, {n}? 🟥
Respira fundo antes de chegar no carrinho
Prejudicou todo mundo hoje...
Raça é uma coisa, isso é outra
Vai assistir ao próximo jogo do sofá 📺
O juiz só fez o trabalho dele
Craque também precisa ter cabeça
`),
'rede.fofocaBoa': L(`
Craque dentro e fora de campo 👏
Que atitude bonita
Isso não sai no placar, mas vale muito
Virei mais fã ainda
Gente boa demais 🥹
Meus filhos precisam ver isso
Notícia boa para começar o dia ☀️
Assim que se representa a camisa
Humildade é tudo
Mais disso no futebol, por favor
Merece todo o sucesso 🙏
Chorei aqui, confesso
`),
'rede.fofocaNeutra': L(`
Virou assunto no grupo da família
Já quero saber o próximo capítulo 🍿
A internet não perde tempo 😂
Só quero saber se vai ter gol no próximo jogo
Tudo o que ele faz vira notícia
Passei só para ler os comentários 👀
Preparei até a pipoca
Que semana movimentada, hein?
`),
'rede.fofocaRuim': L(`
Cada dia uma novela nova 📺
Não acredito até ver prova
Deixem o rapaz jogar bola
Isso aí não ganha jogo...
Tem fumaça, tem fogo 🔥
Menos festa e mais treino
Decepcionado, esperava mais
Quem nunca errou que atire a primeira pedra
Essa imprensa adora uma confusão
A torcida só quer saber de gol
Alguém tira o celular dele 😂
Vou esperar a versão dele
`),
'rede.respostaBoa': L(`
Falou bonito 👏👏
Maturidade de capitão
Por isso que a gente gosta de você
Resposta de quem sabe o tamanho da camisa
Tem o meu apoio sempre!
Calou a boca de muita gente com educação
Aí sim! 💪
Humilde e craque
Agora é mostrar em campo
Gostei da sinceridade
`),
'rede.respostaRuim': L(`
Perdeu a chance de ficar quieto 🤐
Alguém avisa a assessoria dele 😬
Vai dar o que falar amanhã
Não precisava disso...
Menos rede social e mais treino
Já estou vendo a manchete
Apaga que ainda dá tempo 😅
Falou besteira, hein?
Que climão 😶
A torcida não esquece, viu?
`),
/* o post automático do jogador depois do jogo ({g} = gols dele) */
'rede.post.foraVenceu': L(`
De fora, mas gritando cada lance. Parabéns, rapaziada! 👏
Que orgulho desse grupo! Vitória de todos nós.
Hoje a minha função foi torcer, e deu certo! 💪
`),
'rede.post.foraPerdeu': L(`
Ruim ver de fora e não poder ajudar. A gente vai reagir.
Cabeça erguida, grupo. Amanhã tem treino.
Dói para quem joga e para quem fica de fora. Seguimos.
`),
'rede.post.foraEmpatou': L(`
Empate suado. O grupo lutou até o fim.
Um ponto na conta. Vamos buscar mais no próximo!
Não deu para vencer, mas ninguém deixou de correr.
`),
'rede.post.variosGolsVenceu': L(`
Que noite! {g} gols e três motivos para sorrir: família, torcida e vitória. 🔥
{g} gols e a vitória na mala. Obrigado por cantarem até o fim! ❤️
Dia de guardar para sempre: {g} gols e vitória! ⚽
Sonhei com um dia assim. {g} gols! Ninguém me acorda 😂
`),
'rede.post.variosGols': L(`
{g} gols hoje, mas o que eu queria mesmo era a vitória. Seguimos.
Feliz pelos {g} gols, triste pelo resultado. Vamos corrigir.
Marcar {g} gols e não vencer deixa um gosto estranho. A próxima é nossa.
`),
'rede.post.golVenceu': L(`
Bola na rede e vitória! Dá para pedir mais? ⚽
Deixei o meu e o grupo fez o resto. Que vitória!
Esse gol é de quem acorda cedo para treinar comigo. Vitória nossa! 💪
Dormir hoje vai ser difícil. Gol e vitória! 😁
`),
'rede.post.gol': L(`
Teve gol, faltou a vitória. Vamos atrás dela.
O gol ajuda, mas eu trocava pela vitória. Cabeça no próximo.
Marquei, mas o trabalho não terminou. Obrigado pelo apoio!
`),
'rede.post.assistencia': L(`
Dar o passe e ver o amigo correr para o abraço: não tem preço. 🤝
Hoje eu servi. Amanhã eu cobro o gol de volta 😂
Futebol é coletivo. Feliz por ajudar com o passe! 👟
Assistência na conta e sorriso no rosto.
`),
'rede.post.destaqueVenceu': L(`
Um dos meus melhores jogos. Obrigado, torcida! ⭐
Quando todo mundo corre junto, fica mais fácil. Que vitória!
Trabalho da semana apareceu em campo. Vamos por mais!
`),
'rede.post.destaque': L(`
Deixei tudo em campo. O resultado a gente busca no próximo.
Saio de cabeça erguida pelo que a gente correu hoje.
Fiz o que podia. Agora é descansar e voltar mais forte.
`),
'rede.post.perdeuClassico': L(`
Clássico perdido dói em dobro. Desculpa, torcida.
Sei o quanto esse jogo vale para vocês. Vamos dar a resposta.
Hoje a noite é longa. No próximo clássico a história vai ser outra.
`),
'rede.post.perdeu': L(`
Não foi o nosso dia. Amanhã cedo já tem trabalho.
Derrota ensina, mas a gente não quer aprender desse jeito. Vamos reagir!
Triste pelo resultado, grato pelo apoio. Seguimos juntos.
Sem desculpa. É treinar mais e responder em campo.
`),
'rede.post.venceu': L(`
Três letras: V de vitória, G de grupo e T de torcida! 💪
Vitória daquelas que unem o time. Obrigado pelo apoio!
Missão cumprida hoje. Já pensando na próxima!
Que bom sair de campo com a vitória. Valeu, torcida!
`),
'rede.post.empatou': L(`
Empate. Podia ser melhor, podia ser pior. Bora trabalhar!
Lutamos até o último minuto. Na próxima vem a vitória.
Somamos um. Agora é corrigir e seguir.
`),

/* ==================== ENTREVISTAS DO JOGADOR (só a pergunta; as respostas e os efeitos são os do jogo) ==================== */
'entrevista.jogador.fora.0': L(`
Você nem entrou em campo hoje. Ficou bravo com o técnico?
O técnico deixou você de fora. Como recebeu a decisão?
Mais um jogo sem você em campo. Como está a cabeça?
Todo mundo perguntou por você hoje. Dá para entender a escolha do técnico?
Ver o jogo de fora incomoda?
`),
'entrevista.jogador.fora.1': L(`
Com tão poucas chances, você pensa em sair do clube?
Corre o boato de que você quer mudar de ares. Confirma?
Sem jogar, o seu futuro é aqui mesmo?
Tem gente dizendo que você já arrumou as malas. É isso?
O que há de verdade na conversa sobre a sua saída?
`),
'entrevista.jogador.show.0': L(`
Que atuação, com mais de um gol! A seleção está perto?
Você deixou a sua marca mais de uma vez hoje. Já sonha com a seleção?
Com gols assim, o técnico da seleção deve estar de olho. O que você acha?
Noite de artilheiro! O país já pede você na seleção?
Depois de um jogo desses, dá para pensar em convocação?
`),
'entrevista.jogador.show.1': L(`
E a bola do jogo, vai para onde?
Depois de tantos gols, a bola é sua. O que vai fazer com ela?
Já escolheu o destino da bola desta partida?
Vi você com a bola debaixo do braço. Ela já tem dono?
`),
'entrevista.jogador.gol.0': L(`
Conta para a gente: o que você sentiu quando a bola entrou?
Teve gol seu hoje! Em quem ou em que você pensou?
Bola na rede! O que veio à cabeça naquele segundo?
Descreve o gol para quem não viu. O que você pensou ali?
O estádio gritou o seu nome no gol. O que passou pela cabeça?
`),
'entrevista.jogador.gol.1': L(`
E essa comemoração, de onde saiu?
Todo mundo está falando da sua comemoração. Explica para a gente?
O gol a gente viu. E a comemoração, qual é a história dela?
Você já tinha planejado a comemoração?
`),
'entrevista.jogador.craque.0': L(`
Você sobrou em campo. Hoje é o principal nome do time?
Que jogo você fez! Dá para dizer que foi o melhor em campo?
A torcida aplaudiu você de pé. Você se vê como o craque do time?
Uma atuação dessas é de quem manda no time. Concorda?
Todos os elogios de hoje vão para você. São merecidos?
`),
'entrevista.jogador.derrota.0': L(`
O que deu errado hoje?
Resultado amargo. Onde o time falhou?
Derrota que ninguém esperava. Como explicar?
O que dizer ao torcedor depois de uma derrota dessas?
O time saiu de campo de cabeça baixa. O que aconteceu?
`),
'entrevista.jogador.derrota.1': L(`
Teve vaia no apito final. Machuca ouvir isso?
A arquibancada perdeu a paciência hoje. O que você sente?
O time saiu vaiado. O que você diz para a torcida?
Como é ouvir vaia da própria torcida?
`),
'entrevista.jogador.ruim.0': L(`
Hoje a bola não ajudou. Você se cobra muito?
Você ficou abaixo do que sabe. As críticas pesam?
Foi um dia difícil para você. Como lida com as cobranças?
Os comentaristas pegaram no seu pé. Isso mexe com você?
A sua atuação está sendo criticada. O que você responde?
`),
'entrevista.jogador.vitoria.0': L(`
Como está o vestiário depois de um resultado desses?
Dá para ouvir a música daqui! Como está a festa lá dentro?
Vitória na conta. O que o grupo falou no vestiário?
O que essa vitória muda no ambiente do time?
Todo mundo saiu sorrindo. Como está o astral do grupo?
`),
'entrevista.jogador.vitoria.1': L(`
O que fez a diferença hoje?
Onde o jogo foi ganho?
Qual foi a receita dessa vitória?
O que decidiu a partida a favor de vocês?
Se tivesse que escolher um motivo para a vitória, qual seria?
`),
'entrevista.jogador.empate.0': L(`
O empate ficou de bom tamanho?
Você sai de campo satisfeito com o empate?
Dá para comemorar esse ponto?
O empate é para lamentar ou para valorizar?
`),
'entrevista.jogador.selecao.0': L(`
O que significa jogar pela seleção?
Como foi ouvir o hino em campo?
Defender o seu país é tudo o que você imaginava?
Qual é a sensação de vestir a camisa da seleção?
Você em campo pela seleção: o que passa pela cabeça?
`),
'coletiva.normal': L(`
Próximo adversário: {r}. Como vai ser esse jogo?
O jogo contra {r} preocupa?
Como o time se preparou para enfrentar {r}?
O que a torcida pode esperar de vocês diante de {r}?
Você estudou o jogo de {r}. Que partida você imagina?
Tem jogo contra {r} chegando. Qual é o espírito do time?
`),
'coletiva.classico': L(`
Semana de clássico contra {r}. O que dizer ao torcedor?
O torcedor não dorme direito em semana de clássico contra {r}. E você?
Clássico contra {r} é jogo diferente? Fale com a torcida.
A cidade só fala do clássico contra {r}. Qual é a sua mensagem?
Do outro lado vai estar {r}, o maior rival. O que você promete?
`),
'coletiva.decisao': L(`
Quem perder está fora. Como está a cabeça para enfrentar {r}?
Mata-mata contra {r}: dá frio na barriga?
Vale vaga contra {r}. Você sente a pressão?
Jogo decisivo contra {r}. Dormiu bem?
Não tem amanhã contra {r}. Está preparado?
`),
'coletiva.banco': L(`
Contra {r}, você deve começar entre os reservas. Tudo bem com isso?
O técnico indicou você no banco contra {r}. Como recebeu a notícia?
Você não treinou entre os titulares para o jogo contra {r}. Ficou chateado?
Banco contra {r}: você concorda com a escolha?
`),
'coletiva.selecao': L(`
A seleção tem jogo marcado e o adversário é {r}. Como está o coração?
Seleção em campo, e do outro lado está {r}. Pronto para o jogo?
O país vai parar para ver a seleção contra {r}. Como você se sente?
Mais um jogo pela seleção, agora contra {r}. A emoção é a mesma?
`),

/* ==================== ENTREVISTAS DO TÉCNICO (só a pergunta) ==================== */
'entrevista.tecnico.vitoria.0': L(`
Vitória importante! De quem é o mérito?
O que explica a vitória de hoje?
Professor, qual foi o caminho para vencer?
O time saiu aplaudido. O que mais agradou você?
Três perguntas em uma: como, onde e por que o time venceu?
A vitória veio. Foi do jeito que você planejou?
`),
'entrevista.tecnico.vitoria.1': L(`
O torcedor já faz contas. Pode se empolgar?
Depois de mais uma vitória, até onde este time vai?
A arquibancada cantou o jogo inteiro. Dá para prometer algo grande?
Já ouvi torcedor falando em taça. Ele está exagerando?
Este time pode dar uma alegria grande ao torcedor?
`),
'entrevista.tecnico.vitoria.2': L(`
Se tivesse que escolher um nome hoje, quem seria?
Quem foi o melhor em campo, na sua opinião?
Alguém merece um elogio especial depois desse jogo?
Para quem vai o prêmio de melhor da partida?
Teve gente que cresceu hoje. Quem chamou a sua atenção?
`),
'entrevista.tecnico.derrota.0': L(`
Professor, onde o jogo foi perdido?
O time não rendeu. De quem é a responsabilidade?
Qual é a sua explicação para a derrota?
O torcedor quer saber: o que aconteceu com o time hoje?
Dá para apontar o motivo desta derrota?
`),
'entrevista.tecnico.derrota.1': L(`
O seu cargo está em risco?
Depois desta derrota, você se sente seguro no clube?
Já se fala em troca de técnico. Isso chega até você?
Você acha que continua no comando na próxima rodada?
Como trabalhar com tanta pressão?
`),
'entrevista.tecnico.derrota.2': L(`
A torcida gritou pela sua demissão. Você pensa em sair?
Dá para continuar depois do que se ouviu na arquibancada?
Passou pela sua cabeça pedir demissão?
Parte da torcida já não quer você aqui. O que vai fazer?
`),
'entrevista.tecnico.empate.0': L(`
O empate foi bom ou ruim para vocês?
Você sai daqui contente com o empate?
Como você avalia esse empate?
Ficou gosto de vitória ou de derrota?
`),
'entrevista.tecnico.empate.1': L(`
O time caiu de rendimento depois do intervalo. Foi cansaço?
Faltou perna no fim do jogo?
O segundo tempo foi bem abaixo do primeiro. O que houve?
O time pareceu sem gás na reta final. Concorda?
`),
'entrevista.tecnico.classico.0': L(`
Semana de clássico! Qual é o recado para a torcida?
Vem aí o jogo que a cidade espera. Como o time chega?
Clássico é um campeonato à parte. O que você promete?
O torcedor quer ganhar do rival a qualquer custo. O que ele vai ver em campo?
Como se prepara um time para o clássico?
`),
'entrevista.tecnico.classico.1': L(`
Do lado do rival, chamaram vocês de fregueses. O que acha?
O rival andou provocando. Vai ter troco?
Tem gente do outro lado dizendo que já ganhou. O que você responde?
Você viu a provocação do rival? Mexeu com o grupo?
`),
'entrevista.tecnico.decisao.0': L(`
Jogo eliminatório pela frente. O elenco está pronto?
Quem perder vai para casa. Como está o grupo?
É tudo ou nada nesta fase. Vocês são favoritos?
Como está o ambiente antes do mata-mata?
Vale vaga. O time sente o peso do jogo?
`),
'entrevista.tecnico.decisao.1': L(`
E se a vaga for para os pênaltis?
A decisão pode ir para os pênaltis. O time está preparado?
Teve treino de pênalti nesta semana?
Já escolheu os cobradores, caso vá para os pênaltis?
`),
'entrevista.tecnico.mercado.0': L(`
O torcedor quer reforço. Vai chegar alguém?
Com o mercado aberto, o que falta neste elenco?
Você já entregou a lista de reforços para a diretoria?
Tem negociação em andamento?
Dá para esperar novidade antes de a janela fechar?
`),
'entrevista.tecnico.mercado.1': L(`
Há clubes de olho nos seus titulares. Alguém vai embora?
Se chegar uma proposta por um titular, o que acontece?
Você garante que o time não perde ninguém nesta janela?
O torcedor tem medo de perder os melhores. Ele pode dormir tranquilo?
`),
'entrevista.tecnico.crise.0': L(`
Teve protesto na porta do centro de treinamento. O que você diz ao torcedor?
A paciência da torcida acabou. Como responder?
A torcida estendeu faixas contra o time. Você viu?
A arquibancada está em pé de guerra com o time. Qual é a mensagem?
`),
'entrevista.tecnico.crise.1': L(`
Você perdeu o vestiário?
Dizem que o grupo já não corre por você. É verdade?
Com tantas derrotas, o elenco ainda acredita no seu trabalho?
Como está a sua relação com os jogadores neste momento?
`),
'entrevista.tecnico.invicto.0': L(`
Ninguém consegue parar vocês. Qual é a explicação?
A boa fase continua. O que está por trás dela?
Vitória atrás de vitória. O que mudou no time?
Qual é a receita para manter essa sequência?
`),
'entrevista.tecnico.invicto.1': L(`
Com essa sequência, já dá para falar em título?
Vocês entraram de vez na briga pela taça?
O torcedor já separou o lugar do troféu. Pode?
Este time tem cara de campeão?
`),

/* ==================== FOFOCAS: {n} nome do jogador ==================== */
'manchete.0': L(`
Câmeras flagraram {n} saindo de uma festa quando o sol já nascia.
Testemunhas dizem que {n} foi o último a deixar a pista de dança.
A noite foi longa para {n}, visto em uma casa noturna depois das três.
{n} trocou o descanso pela balada, e as fotos já rodam por aí.
`),
'manchete.1': L(`
{n} foi visto de mãos dadas no cinema. Quem será?
Jantar à luz de velas: {n} não estava só, e a internet quer nomes.
{n} sorriu, desconversou e não negou o romance.
Uma foto de {n} em boa companhia agitou os fãs nesta semana.
`),
'manchete.2': L(`
O treino acabou, mas {n} ficou mais uma hora batendo falta.
As luzes do campo só se apagam depois que {n} vai embora.
O roupeiro entregou: {n} chega antes de todos e sai por último.
Enquanto os outros descansam, {n} repete finalizações no campo vazio.
`),
'manchete.3': L(`
{n} desceu do ônibus para abraçar um menino que esperava desde cedo.
Um fã ganhou a chuteira de {n} e não segurou as lágrimas.
{n} atendeu um por um os torcedores que esperavam na chuva.
A foto de {n} com uma torcedora de oitenta anos encantou as redes.
`),
'manchete.4': L(`
{n} escreveu, se arrependeu e apagou. Mas a internet não perdoa.
Uma frase de {n} nas redes pegou mal, e a assessoria correu para explicar.
Seguidores cobram explicações de {n} por uma postagem infeliz.
A publicação de {n} ficou poucos minutos no ar e rendeu o dia inteiro.
`),
'manchete.5': L(`
Terno, óculos escuros e muito estilo: {n} roubou a cena na chegada.
O visual de {n} dividiu opiniões e bateu recorde de comentários.
{n} chegou para o jogo como quem chega para um desfile.
Tem torcedor procurando a roupa de {n} para comprar igual.
`),
'manchete.6': L(`
Bolo, música e elenco reunido: {n} comemorou mais um ano de vida.
{n} soprou as velinhas ao lado da família e dos amigos do time.
O aniversário de {n} teve churrasco e cantoria até tarde, sem exageros.
`),
'manchete.7': L(`
O carro esportivo de {n} chamou a atenção, e a velocidade também.
Moradores reclamam: {n} passou voando baixo pela avenida.
Vídeo mostra {n} acelerando demais na volta do treino.
`),
'manchete.8': L(`
A festa na mansão de {n} foi até de manhã, e a vizinhança não dormiu.
Som alto e muita gente: a festa de {n} virou assunto no bairro.
Vizinhos bateram na porta de {n} para pedir silêncio.
`),
'manchete.9': L(`
Sem câmeras nem alarde, {n} passou a tarde com crianças internadas.
Quem contou foi uma enfermeira: {n} levou presentes ao hospital.
{n} apareceu de surpresa em um hospital e arrancou muitos sorrisos.
`),
'manchete.10': L(`
{n} foi visto saindo da lanchonete com um saco bem suspeito.
Nutricionista, não leia: {n} se rendeu a uma pizza inteira.
O cardápio de {n} na folga teve batata frita e sorvete.
`),
'manchete.11': L(`
{n} se matriculou em um curso e já tem lição de casa.
Entre um treino e outro, {n} abre os livros.
{n} levou o caderno para a concentração e virou exemplo no elenco.
`),
'manchete.12': L(`
{n} levou para casa um vira-lata que vivia perto do estádio.
O novo morador da casa de {n} tem quatro patas e muita energia.
{n} apresentou o cachorro adotado, e a torcida já quer escolher o nome.
`),

/* ==================== JORNAL: mercado e rodada. {j} jogador, {t} time atual, {b} novo clube, {v} valor, {p} posição, {i} idade ==================== */
'boato': L(`
{b} sonda a situação de {j}, hoje em {t}.
Mercado agitado: {b} quer tirar {j} de {t}.
{j}, de {t}, está na lista de reforços. Interessado: {b}.
Olheiros a serviço de {b} foram ver {j} em ação por {t}.
Rumor da vez: {j} trocaria {t} por {b}.
{b} pergunta o preço de {j}. Em {t}, ninguém comenta.
Fontes garantem: {b} já fez contato com o estafe de {j}, de {t}.
{j} estaria balançado com o interesse. {t} e {b} negam conversas.
Pode esquentar: {b} estuda uma proposta por {j}, destaque de {t}.
{t} tenta segurar {j}, mas {b} promete insistir.
Nome de {j} ganha força nos bastidores. {b} quer, {t} resiste.
Conversa de corredor: {j} já teria dito sim a {b}. Falta convencer {t}.
{b} busca um nome de peso, e {j}, de {t}, agrada.
Reunião marcada? {b} e {t} podem se falar sobre {j} nesta semana.
Torcida de {t} em alerta: {b} está de olho em {j}.
Um café, dois dirigentes e um assunto: {j}, de {t}, na mira. O interessado é {b}.
`),
'compra.valor': L(`
Negócio fechado: {j} sai de {t} para {b} por {v}.
{b} paga {v} e leva {j}, que estava em {t}.
{j} é de {b}! {t} recebe {v} pela venda.
Fim da novela: {j} deixa {t} e assina com {b}. Valor: {v}.
Reforço de {i} anos: {b} tira {j} de {t} por {v}.
{t} aceita {v}, e {j} arruma as malas. Destino: {b}.
{b} anuncia {j} ({p}), ex-{t}, por {v}.
Contrato assinado: {j} troca {t} por {b}. A conta: {v}.
`),
'compra.clube': L(`
{j} deixa {t} e acerta com {b}.
{b} anuncia {j} ({p}), que estava em {t}.
Malas prontas: {j} troca {t} por {b}.
{j}, de {i} anos, sai de {t} sem custo para {b}.
{t} se despede de {j}, novo reforço de {b}.
`),
'compra.livre': L(`
Sem clube até ontem, {j} assina com {b}.
{b} aproveita a chance e fecha com {j} ({p}), que estava livre.
{j}, de {i} anos, volta a ter time: {b}.
Oportunidade de mercado: {b} traz {j} sem pagar nada a outro clube.
O telefone tocou, e {j} disse sim a {b}.
`),
'jornal.fica': L(`
Fim da novela: {t} não negocia, e {j} segue no elenco. {b} busca outro nome.
{t} bate o pé, e {j} fica. {b} volta de mãos vazias.
{j} continua em {t}. A proposta de {b} foi recusada.
Não foi desta vez: {b} tentou, mas {t} segurou {j}.
`),
'jornal.calado': L(`
{h}, técnico de {t}, passou direto pelos microfones.
Sem entrevista hoje: {h}, de {t}, preferiu o silêncio.
{h} acenou para os repórteres e seguiu para o vestiário de {t}.
`),
'jornal.caladoSempre': L(`
Outra vez sem entrevista: o silêncio de {h} já incomoda a torcida de {t}.
{h} foge dos microfones de novo, e o torcedor de {t} quer respostas.
O que {h} está escondendo? A torcida de {t} cobra uma palavra.
`),
'jornal.protesto': L(`
Faixas e vaias: a torcida de {t} pede mudanças e cobra {h}.
Clima pesado em {t}: torcedores protestam contra {h}.
“Queremos raça!” Torcida de {t} cobra {h} na porta do estádio.
Torcedores de {t} viram de costas para o campo em protesto contra {h}.
`),
'jornal.zebra': L(`
{c}: ninguém esperava, mas {g} elimina {q}. Placar: {x} x {y}.
Surpresa ({c})! {g} passa por {q} no {x} x {y}.
{q} cai diante de {g} e dá adeus. É zebra! ({c}, {x} x {y})
Quem diria? {g} tira {q} do caminho: {x} x {y}. ({c})
Tem zebra solta! {g} despacha {q}, {x} x {y}. ({c})
`),
'jornal.ponta': L(`
{l}: {t} chega a {n} pontos e é o novo líder.
Tem líder novo! {t}, com {n} pontos, olha todo mundo de cima ({l}).
{t} toma a liderança com {n} pontos. Campeonato: {l}.
Mudança no topo ({l}): {t} soma {n} pontos e assume o primeiro lugar.
{t} dorme na liderança: {n} pontos ({l}).
`),
/* fim da linha do placar: "Liga: Casa 4 x 0 Fora" + isto + "." */
'jornal.goleada': L(`
, com direito a olé da torcida
, um passeio em campo
, sem dó do adversário
, na maior goleada do dia
, e ficou barato
, placar para emoldurar
, com show de bola
`),
'jornal.classico': L(`
, em clássico de tirar o fôlego
, no jogo que parou a cidade
, em clássico quente do começo ao fim
, no duelo dos rivais
, com arquibancada cheia no clássico
`),
'jornal.embala': L(`
Ninguém segura {t}: já são cinco vitórias seguidas.
Cinco jogos, cinco vitórias: {t} vive grande fase.
{t} chega à quinta vitória em sequência e assusta os rivais.
A fase é ótima: {t} não sabe o que é tropeçar há cinco jogos.
`),
'jornal.crise': L(`
{t} perde a quinta seguida, e a torcida perde a paciência.
Sinal vermelho em {t}: cinco derrotas em cinco jogos.
Nada dá certo para {t}, que chega à quinta derrota consecutiva.
Cinco derrotas em fila: {t} entra em crise e faz reunião de emergência.
`),
'jornal.artilheiro': L(`
{l}: ninguém marcou mais que {j}, de {t}. São {g} gols.
Faro de gol: {j} ({t}) chega a {g} e lidera a artilharia ({l}).
Artilheiro isolado? {j}, de {t}, tem {g} gols e está na frente ({l}).
{j} não para: {g} gols por {t} e o topo da artilharia ({l}).
`),

/* ==================== VESTIÁRIO E CONVERSAS ==================== */
'vestiario.queixa': L(`
Trabalho o mês inteiro e não consigo ver um jogo!
Com esse preço, vou ouvir no rádio mesmo.
Estádio é lugar de torcedor, não só de quem tem dinheiro!
Eu, minha esposa e as crianças: a conta não fecha!
Venho aqui desde menino. Agora não posso mais?
Ingresso caro, lanche caro, e o time que se vire sem a gente?
Querem estádio cheio? Então olhem para o nosso bolso!
Meu pai me trouxe a vida toda. Eu queria trazer o meu filho.
Cadê o setor popular? A festa sempre foi nossa!
Paguei o ingresso e voltei para casa a pé.
Parcelei o ingresso! Onde já se viu isso?
Torcedor não é cliente, é parte do time!
Com esse valor eu compro a camisa. Ou o ingresso, ou a camisa!
Tem lugar vazio e gente do lado de fora. Está errado!
`),
'vestiario.rival': L(`
{j} troca {t} pelo rival {b}{v}. Na cidade não se fala em outra coisa!
Traição? {j} deixa {t} e veste a camisa do maior rival, {b}{v}.
Bomba no mercado: {j} atravessa a rua e assina com o rival {b}{v}. Torcedores de {t} estão furiosos!
Do amor à vaia: {j} sai de {t} para o rival {b}{v}.
Camisas de {j} já viraram pano de chão em {t}: o destino dele é o rival, {b}{v}.
`),
'vestiario.rivalQuer': L(`
{b}, o maior rival, põe {v} na mesa por {j}. Torcida de {t} em pânico!
Provocação ou negócio? O rival {b} oferece {v} por {j}, de {t}.
O telefone tocou em {t}: era o rival {b}, com {v} por {j}.
{j} no rival? {b} oferece {v}, e a torcida de {t} promete protesto.
`),
'vestiario.renova': L(`
{j} fica! Contrato novo com {t} até {a}.
Caneta na mão e sorriso no rosto: {j} assina com {t} até {a}.
{t} garante {j} até {a}.
Boa notícia para a torcida de {t}: {j} renovou até {a}.
{j} escolheu ficar em {t}. O novo contrato vai até {a}.
`),
'vestiario.deGraca': L(`
Sem acordo, {j} se despede de {t} e está livre no mercado.
{j} limpa o armário: acabou o contrato com {t}.
Fim de ciclo: {j} deixa {t} sem custo.
`),
'vestiario.deGracaPara': L(`
Sem acordo com {t}, {j} assina de graça com {b}.
{b} leva {j} sem pagar nada: o contrato com {t} acabou.
Fim de ciclo em {t}: {j} sai livre e já acertou com {b}.
`),
'conversa.sair.banco': L(`
Professor, estou cansado de ver jogo do banco. Quero ir para onde eu possa jogar.
Já são muitas partidas de fora. Acho melhor procurar outro caminho.
Respeito a sua escolha, mas preciso jogar. O senhor me libera para negociar?
Minha carreira é curta, professor. No banco eu não fico. Pode me pôr à venda?
Todo domingo eu troco de roupa à toa. Quero uma chance em outro clube.
`),
'conversa.sair.infeliz': L(`
Perdi a alegria de vir treinar. Acho que chegou a hora de sair.
Professor, vou ser sincero: não me sinto bem neste clube. Quero ir embora.
A minha cabeça não está mais aqui. É melhor para todo mundo eu sair.
Tentei me adaptar, mas não deu. Posso conversar com outros clubes?
Minha família percebeu que eu não estou feliz. Quero mudar de ares.
`),
'conversa.sair.sonho': L(`
Sou grato ao clube, mas quero um desafio maior. O senhor me libera?
Desde menino eu sonho em jogar em uma liga grande. Acho que chegou a hora.
Dei tudo por esta camisa. Agora quero ver até onde eu posso chegar.
Professor, meu ciclo aqui está completo. Queria ouvir outras propostas.
Tem uma porta se abrindo lá fora. Queria a sua ajuda para passar por ela.
`),
'conversa.jogar': L(`
Professor, o que falta para eu ter uma chance?
Estou voando nos treinos. Me dá uma oportunidade?
Prometo que o senhor não vai se arrepender. Me põe para jogar!
Não quero criar problema, só quero jogar mais.
Entro nos últimos minutos ou nem entro. Preciso de sequência.
Me dá um jogo inteiro. Se eu for mal, volto para o banco sem reclamar.
`),
'conversa.lado': L(`
Professor, eu me sinto muito melhor jogando de {l}. Dá para mudar?
Posso ajudar mais se eu jogar de {l}.
Minha melhor fase foi jogando de {l}. O senhor me põe lá?
Onde estou jogando eu fico perdido. Meu lugar é de {l}.
`),
'conversa.posicao': L(`
Professor, já pensou em me testar como {p}?
Fiz uns treinos como {p} e gostei. Posso tentar para valer?
Tenho jeito para jogar como {p}. Queria aprender a função.
E se eu virasse {p}? Acho que o time ganharia com isso.
`),
'conversa.base.pronto': L(`
Professor, já passei por todas as categorias. Me deixa subir!
Estou pronto. Só preciso que alguém acredite em mim.
Cheguei aqui menino e já sou homem feito. Quero jogar no time principal!
Meus amigos da base já subiram. Quando chega a minha vez?
`),
'conversa.base.cedo': L(`
Tenho {i} anos, mas não tenho medo de cara feia. Quando eu subo?
Professor, com {i} anos dá para sonhar com o time principal?
Sei que {i} anos é pouco, mas estou pronto para treinar com os grandes.
Só tenho {i} anos, mas já jogo contra gente mais velha. Me dá uma chance?
`),
'conversa.renovar': L(`
Professor, quero continuar. O meu pedido: {a} de contrato e {s} por temporada.
Meu contrato está no fim, e eu gosto daqui. Fechamos {a}, com {s} por temporada?
Minha família já se sente em casa. Peço {a} e {s} por temporada para ficar.
Tem clube me ligando, mas a preferência é daqui: {a} e {s} por temporada.
`),
'conversa.briga': L(`
Professor, não dá mais para treinar com {x}. Hoje a gente quase saiu no braço.
{x} me provocou o treino inteiro, e eu perdi a cabeça. O senhor precisa resolver isso.
Tive uma discussão feia com {x} no vestiário. De que lado o senhor está?
O senhor soube da confusão com {x}? Quero contar a minha versão.
`),
'aval.sim': L(`
Pode subir. Geral {g} já dá para o time principal.
Está liberado: com geral {g}, ele ajuda desde já.
Aprovado! Geral {g}, e com vontade de sobra.
`),
'aval.futuro': L(`
Está verde, mas aprende rápido. Pode subir.
Eu apostaria nele: o teto é alto.
Vai errar no começo, mas o futuro é dele. Libero.
`),
'dica.vel': L(`
Voa pelo lado do campo: não aceite correr atrás dele.
Tem o arranque como ponto forte. Marque de longe e nunca adiantado.
Se receber em velocidade, já era. Corte o passe antes.
`),
'dica.dri': L(`
Adora o um contra um: não deixe a marcação sozinha.
Parte para cima de qualquer um. Feche o lado bom e chame a cobertura.
Quem dá o bote cedo fica para trás. Paciência na marcação.
`),
'dica.cab': L(`
Pelo alto ele ganha quase todas: não deixe a bola chegar na área.
Escanteio contra é meio gol. Marque ele de perto, corpo a corpo.
Feche os lados do campo: ele vive de cruzamento.
`),
'dica.vis': L(`
Tudo passa pelos pés dele. Ponha alguém na cola o jogo todo.
Enxerga passe que ninguém vê. Não dê tempo para ele pensar.
Tire a bola dele, e o time deles para.
`),
'dica.fin': L(`
Meia chance já basta para ele. Atenção total dentro da área.
Não deixe ele ajeitar o corpo: chuta muito bem.
Trave o chute antes de tudo. Ele decide em um toque.
`),
'dica.des': L(`
Rouba bola o jogo todo. Troque passes rápidos perto dele.
Não entre na dividida: ele quase sempre leva a melhor.
Leve o jogo para longe dele e canse a perna do homem.
`),
'dica.tresZagueiros': L(`
São três zagueiros por dentro: ataque pelos lados do campo.
A zaga deles é cheia no meio e vazia nas pontas. Use os lados.
`),
'dica.tresAtacantes': L(`
Com três na frente, eles deixam buraco atrás. Roube a bola e saia rápido.
Muita gente no ataque, pouca na volta. O contra-ataque é o caminho.
`),
'dica.equilibrado': L(`
Time bem arrumado. Paciência com a bola até o erro deles.
Não vão dar espaço de graça. Rode a bola e ataque na hora certa.
Eles se defendem bem em bloco. Mude o lado do jogo com frequência.
`),
'dica.bravo': L(`
Tem pavio curto. Jogue em cima dele e o cartão vem.
Chega sempre atrasado. Drible perto dele e cave a falta.
Não sabe jogar provocado. Faça ele correr atrás da bola.
`),
'dica.nervos': L(`
Jogo assim pesa nas pernas. Uma boa conversa antes ajuda.
O grupo está ansioso. Vale acalmar todo mundo no vestiário.
Tem jogador que nem dormiu. Fale com eles antes de entrar em campo.
`),

/* ==================== COMISSÃO TÉCNICA ==================== */
'equipe.fis': L(`
O time morre no segundo tempo. Falta preparo físico.
Tem jogador com a língua de fora. Precisamos cuidar do físico.
As pernas estão pesadas. Um bom preparador resolveria.
`),
'equipe.med': L(`
O departamento médico está cheio. Precisamos de reforço lá.
Tem mais gente na maca do que no campo. Falta um bom médico.
Cada lesão demora demais para sarar.
`),
'equipe.des': L(`
Temos garotos bons, mas falta alguém para lapidar.
Os jovens têm talento e precisam de atenção especial.
A garotada pode render muito com o treinador certo.
`),
'equipe.psi': L(`
O vestiário anda calado. Alguém precisa cuidar da cabeça deles.
O grupo está para baixo. Um psicólogo ajudaria.
Falta alegria no treino, e isso aparece no jogo.
`),
'equipe.aux': L(`
Preciso de ajuda no treino: o time ainda não joga de olhos fechados.
Com um bom auxiliar, as jogadas saem mais redondas.
Falta conversa entre os setores. Um auxiliar melhor acerta isso.
`),
'equipe.gol': L(`
Nossos goleiros treinam quase sozinhos. Isso não pode.
Goleiro bom também se faz no treino. Falta um especialista.
`),
'equipe.ana': L(`
A gente estuda pouco os adversários. Um analista mudaria isso.
Em decisão, a perna treme. Informação dá segurança.
`),
'equipe.olh': L(`
Contratamos quase no escuro. Falta um olheiro de confiança.
Tem muito talento escondido por aí, e ninguém nosso procurando.
`),
'conselho.moral': L(`
Moral {m}. Chame para um papo antes que a situação piore.
Moral {m}. Anda de cabeça baixa no treino e precisa ouvir uma palavra sua.
Moral {m}. Cinco minutos de conversa podem recuperar o jogador.
Moral {m}. Jogador triste rende pouco. Vale a atenção.
`),
'conselho.amarelo': L(`
Está a um amarelo da suspensão. Vale guardar para o jogo seguinte?
Mais um cartão e ele vira desfalque. Pense em deixar no banco.
Cuidado com o próximo cartão: ele pode ficar fora na outra rodada.
`),
'intervalo.perdendo': L(`
O placar está contra nós por {d}. É hora de arriscar: adiante o time e aperte a marcação.
Precisamos tirar {d} de diferença. Vamos sufocar a saída deles e atacar com mais gente.
Desvantagem de {d}. Não adianta esperar: pressão alta e time na frente.
`),
'intervalo.umGol': L(`
Vantagem mínima. Recue um pouco, feche os espaços e jogue com o relógio.
Um gol de frente. Calma com a bola e atenção redobrada atrás.
O resultado é nosso. Diminua o ritmo e proteja a área.
`),
'intervalo.folga': L(`
Boa vantagem! Agora é rodar a bola e não dar brecha.
O jogo está na mão. Economize as pernas e evite erro bobo.
Placar confortável. Sem pressa e sem se expor.
`),
'intervalo.semBola': L(`
Estamos correndo atrás da bola: eles têm {p}% de posse. Suba a marcação.
A bola é deles ({p}%). Vamos incomodar já na saída de jogo.
Com {p}% de posse, eles estão à vontade. Encurte os espaços.
`),
'intervalo.pressao': L(`
Eles finalizaram {x} vezes, e nós, {y}. Junte as linhas perto da área.
São {x} chutes deles contra {y} nossos. Precisamos nos proteger melhor.
Estão chutando à vontade: {x} a {y}. Recue a linha e feche o meio.
`),
'intervalo.semChegar': L(`
A posse é nossa, mas falta agressividade. Toque mais rápido e entre na área.
Muito passe de lado e pouco chute. Vamos acelerar.
Dominamos, mas não assustamos. Mais velocidade na frente.
`),
'intervalo.empate': L(`
Jogo igual. Um pouco mais de velocidade pode decidir.
Está tudo aberto. Acelere sem perder a organização.
Empate, por enquanto. Vamos subir o ritmo e buscar a vitória.
`),

/* ==================== EMPRESÁRIO ==================== */
'empresario.escandalo': L(`
foi visto trocando gritos com um dirigente no meio do restaurante
mandou para o grupo errado uma mensagem criticando o técnico
prometeu uma contratação ao vivo e foi desmentido cinco minutos depois
esqueceu documentos importantes na mesa de um café
foi barrado na porta do vestiário e fez um escândalo no corredor
anunciou uma proposta que nunca existiu
publicou por engano a conversa de uma negociação secreta
bateu boca com torcedores na porta do estádio
apareceu na foto oficial de outro clube no dia do clássico
cobrou de um clube por uma reunião que não aconteceu
foi processado por um antigo cliente por contas mal explicadas
deu uma entrevista polêmica e colocou a culpa no tradutor
`),
'empresario.proposta': L(`
Pode sorrir: {b} mandou proposta. Dê uma olhada!
Trabalhei nisso a semana toda. {b} quer você!
Chegou! Proposta de {b} na mesa. Vamos conversar?
Falei que ia conseguir: {b} fez uma oferta.
`),
'empresario.publicidade': L(`
Uma hora de gravação e {v} na conta. Gostou?
Consegui um comercial rápido para você. Entraram {v}.
A marca adorou o seu jeito. Fechei por {v}.
Foto feita, contrato pago: {v} para você.
`),
'empresario.contratado': L(`
Você fez a escolha certa. O contrato vai até o fim de {a}.
Vamos trabalhar! Estou com você até o fim de {a}.
Já comecei a fazer ligações. Nosso contrato vai até o fim de {a}.
`),
'empresario.noticia': L(`
{b} oficializa interesse e envia proposta por {j}.
Proposta na mesa: {b} quer contar com {j}.
{j} recebe oferta. O clube interessado é {b}.
{b} abre o cofre e tenta contratar {j}.
`),
'empresario.nega': L(`
Conversei com {b}, mas hoje a resposta foi não.
{b} gostou da conversa, mas está atrás de outro perfil agora.
Não deu com {b}. A gente tenta de novo mais para a frente.
Bati na porta de {b}, mas ninguém abriu. Paciência.
`),
'empresario.escolha': L(`
Se fosse comigo, seria “{o}”.
Meu conselho: “{o}”.
Pensando na sua carreira, fico com “{o}”.
Vai por mim: “{o}”.
Entre as opções, a melhor é “{o}”.
`),
'empresario.banco': L(`
Banco não valoriza ninguém. Vamos achar um lugar para você jogar.
Você precisa de minutos em campo. Posso procurar outro clube.
Jogador parado some do mapa. Quer que eu sonde o mercado?
`),
'empresario.pontos': L(`
Tem {p} pontos de evolução parados. Use antes do próximo jogo.
Não deixe {p} pontos de evolução na gaveta. Vá evoluir!
São {p} pontos de evolução esperando por você.
`),
'empresario.patro': L(`
Uma marca quer o seu rosto na campanha. Vamos ver?
Chegou proposta de patrocínio. Vale a pena olhar.
Tem patrocinador esperando a sua resposta.
`),
'empresario.cansado': L(`
Seu corpo está pedindo folga. Descanse hoje.
Sem fôlego não tem futebol. Tire o dia para recuperar.
Você está no limite. Treino forte agora é pedir lesão.
`),
'empresario.tudoBem': L(`
Boa fase em {t}. Não mude nada.
Nenhum problema por aqui. Foque no próximo jogo por {t}.
Seu nome está em alta. Continue firme em {t}.
Hoje eu só liguei para dar os parabéns. Siga assim em {t}!
`),

/* ==================== DIRETORIA ==================== */
'presidente.titulo': L(`
Segundo lugar aqui é derrota. Conto com você para ser campeão.
A sala de troféus tem um espaço vazio. Você sabe o que fazer.
Investimos pesado, e a cobrança vem junto. Queremos a taça.
Este clube nasceu para ganhar. Não aceito menos que isso.
Vou ser direto: o objetivo é o título.
O torcedor já escolheu a rua da festa. Não decepcione.
Você tem o melhor elenco que eu pude montar. Agora é com você.
`),
'presidente.alto': L(`
Quero ver o time entre os primeiros. Ambição não é pecado.
Estamos perto dos grandes. Falta um passo, e quero dar esse passo com você.
Uma vaga lá em cima muda o nosso ano. Vamos atrás dela.
Trabalho sério, contas em dia e time brigando no alto. É o que eu peço.
Surpreenda os favoritos. Este elenco tem condições.
Já fomos coadjuvantes por tempo demais.
`),
'presidente.meio': L(`
Não peço milagre. Peço regularidade.
Quero dormir tranquilo no fim do ano. Sem susto, combinado?
Vamos crescer com calma. O meio da tabela é um bom começo.
Aproveite para dar espaço aos garotos e manter o time seguro.
Um passo de cada vez. Primeiro a casa em ordem, depois os sonhos.
Se der para sonhar no segundo turno, sonhamos. Antes, os pontos.
`),
'presidente.baixo': L(`
Vai ser um ano de luta. Preciso de um time que não desista.
Ficar nesta divisão é o nosso título.
O dinheiro é pouco, mas a vontade é grande. Conto com você.
Cada jogo é uma final para nós. Nunca se esqueça disso.
Já nos deram como rebaixados. Vamos estragar a festa deles.
A cidade inteira depende deste clube. Segure a gente aqui em cima.
`),
'diretoria.liberou': L(`
Pedido aceito: {v} no caixa. O presidente quer ver isso virar vitória.
O presidente assinou o cheque de {v}. A confiança tem preço: resultado.
São {v} a mais para trabalhar. “Gaste bem”, avisou o presidente.
`),
'diretoria.negouRuim': L(`
O presidente nem abriu a planilha: “Ganhe alguns jogos e volte aqui.”
Pedido negado. “Com essa campanha, não há o que conversar”, disse o presidente.
O presidente cruzou os braços: “Dinheiro eu dou para quem entrega resultado.”
`),
'diretoria.negou': L(`
O presidente ouviu, fez as contas e pediu paciência. Hoje não dá.
Pedido negado, sem mágoa: o clube prefere guardar dinheiro agora.
O presidente gosta do seu trabalho, mas o cofre fica fechado por enquanto.
`),
'diretoria.aporte': L(`
{t} recebe {v} da diretoria. Motivo: {m}.
Dinheiro novo em {t}: a diretoria libera {v}. Motivo: {m}.
A diretoria abre o cofre: {v} para o futebol de {t}. Motivo: {m}.
`),
'diretoria.corte': L(`
Campanha ruim pesa no bolso: a diretoria de {t} tira {v} do futebol.
Tesoura em {t}: com resultados abaixo da meta, a verba cai {v}.
A diretoria de {t} perde a paciência e corta {v} do orçamento.
`),
'diretoria.balanco': L(`
Fim de ano em {t}: a diretoria marcou {n} de {x} metas como cumpridas.
Prestação de contas em {t}: metas cumpridas, {n} de {x}.
A diretoria de {t} fez as contas: {n} de {x} metas alcançadas.
`),

/* ==================== LIGAÇÕES: {n} quem atende, {b} clube que liga ==================== */
'ligacao.alo': L(`
Boa tarde, {n}! Falo em nome de {b}: sou o presidente. Pode conversar agora?
{n}? Que bom que atendeu! Sou o presidente do clube. Já ouviu falar de {b}, certo?
Alô! É {n} quem fala? Aqui é da presidência de {b}. É coisa rápida.
Oi, {n}! Desculpe ligar sem avisar. Presidente de {b} falando.
{n}, aqui quem fala é o presidente. O clube é {b}. Tenho um convite.
`),
'ligacao.mais': L(`
Tem mais: você ajuda a escolher os reforços. Quem você traria?
O projeto gira em torno de você. Se quiser gente de confiança ao lado, é só falar.
Não quero só você: quero um time que combine com você. Tem algum nome em mente?
E eu faço questão de ouvir a sua opinião sobre os reforços. Quem você indica?
`),
'ligacao.indique': L(`
Pode falar: até 3 nomes. Vou ver o que o caixa permite.
Estou com a caneta na mão. Diga até 3 nomes.
Quem você quer ao seu lado? Aceito até 3 pedidos.
`),
'ligacao.recusa': L(`
Eu entendo. Se mudar de ideia, tem o meu número.
Respeito a sua decisão. Boa sorte na temporada!
Que pena! Quem sabe em outra oportunidade.
Tudo bem. Não custava tentar. Um abraço!
Fico triste, mas entendo. A gente ainda vai se cruzar.
`),
'ligacao.bemvindo': L(`
A casa é sua!
Que alegria! A torcida vai fazer festa.
Ótima escolha. Mal posso esperar para apresentar você!
Vou avisar todo mundo agora mesmo!
Vamos fazer história juntos!
`),
'ligacao.janela': L(`
Os seus nomes já estão na minha lista para a janela.
E vou cumprir a minha parte: vamos buscar quem você pediu.
Assim que a janela permitir, vamos atrás dos seus pedidos.
`),
'ligacao.recusou': L(`
Conversa encerrada: você disse não ao convite de {b}.
{b} ligou, mas ouviu um “não, obrigado” de você.
Você agradeceu a ligação e recusou a oferta de {b}.
`)
};
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h >>> 0; };
const Textos = {
  B, hash,
  lista(k, reserva) { const v = B[k]; return v ? (reserva || []).concat(v) : reserva || []; },
  troca: (s, m) => m ? s.replace(/\{(\w+)\}/g, (x, k) => m[k] === undefined || m[k] === null ? x : String(m[k])) : s,
  dia: C => (C.temporada || 0) * 47 + (C.data || 0), // anda de um em um a cada data: a frase de hoje nunca é a de ontem
  alt(k, reserva, m, n) { const v = B[k]; if (!v) return reserva; const i = (hash(k) + Math.abs(Math.round(n || 0))) % (v.length + 1); return i ? this.troca(v[i - 1], m) : reserva; }, // a reserva (já pronta) também entra na roda
  um(C, k, reserva, m, n) { return this.alt(k, reserva, m, hash(String(C.seed)) + (n === undefined ? this.dia(C) : n)); }
};
raiz.WFM = raiz.WFM || {}; raiz.WFM.Textos = Textos;
if (typeof module !== 'undefined' && module.exports) module.exports = Textos;
})(typeof window !== 'undefined' ? window : globalThis);
