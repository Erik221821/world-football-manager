# Créditos e licenças

## Texturas (lib/texturas-dados.js)

Todas são de domínio público (licença **CC0 1.0**): podem ser usadas, alteradas e publicadas sem pedir permissão e sem dar crédito.
Mesmo assim, ficam aqui as fontes, por gratidão e para quem quiser as originais em alta resolução.

As imagens foram reduzidas (céu 2048x512, só a metade de cima do panorama; grama 512x512) e embutidas
no arquivo `lib/texturas-dados.js` como dataURL, para o jogo funcionar também abrindo o `index.html` direto do computador.

| Uso no jogo | Arquivo original | Autor / site | Licença |
|---|---|---|---|
| Céu de dia | Kloofendal 48d Partly Cloudy (Pure Sky) — https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | Greg Zaal e Jarod Guest / Poly Haven | CC0 |
| Céu da tarde | Qwantani Late Afternoon (Pure Sky) — https://polyhaven.com/a/qwantani_late_afternoon_puresky | Greg Zaal e Jarod Guest / Poly Haven | CC0 |
| Céu do fim de tarde | Qwantani Sunset (Pure Sky) — https://polyhaven.com/a/qwantani_sunset_puresky | Greg Zaal e Jarod Guest / Poly Haven | CC0 |
| Céu nublado e de chuva | Kloofendal Overcast (Pure Sky) — https://polyhaven.com/a/kloofendal_overcast_puresky | Greg Zaal / Poly Haven | CC0 |
| Céu com neblina | Kloofendal Misty Morning (Pure Sky) — https://polyhaven.com/a/kloofendal_misty_morning_puresky | Greg Zaal / Poly Haven | CC0 |
| Céu da noite | Qwantani Night (Pure Sky) — https://polyhaven.com/a/qwantani_night_puresky | Greg Zaal e Jarod Guest / Poly Haven | CC0 |
| Grama do gramado | Grass 004 — https://ambientcg.com/view?id=Grass004 | Lennart Demes / ambientCG | CC0 |

Licença CC0 da Poly Haven: https://polyhaven.com/license — licença CC0 do ambientCG: https://docs.ambientcg.com/license/

## Animações dos jogadores (lib/animacoes-dados.js)

Movimentos (corrida, trote, caminhada, dança, carrinho, queda, ajoelhar, agachar, reclamar, braços cruzados etc.)
tirados de dois pacotes da **Quaternius**, licença **CC0 1.0**:

| Pacote | Página | Licença |
|---|---|---|
| Universal Animation Library (Standard) | https://opengameart.org/content/universal-animation-library | CC0 |
| Universal Animation Library 2 (Standard) | https://opengameart.org/content/universal-animation-library-2 | CC0 |

Os clipes foram convertidos para o esqueleto do boneco (`lib/boneco-dados.js`) e compactados pelo
`lib/conv-animacoes.js` (só os 23 ossos usados, 30 quadros por segundo).

## Jogadores "Realistas" (lib/atletas-dados.js)

Corpos, rostos, olhos, sobrancelhas, cabelos e textura de pele do **MakeHuman**, montados no Blender 5.3 com a
extensão **MPFB 2.0.18** (MakeHuman Plugin For Blender, baixada de https://extensions.blender.org/add-ons/mpfb/).

| O quê | De onde | Licença |
|---|---|---|
| Malha base, alvos de forma (músculo, peso, ombros etc.), esqueleto "game_engine" e pesos | dados do MPFB / MakeHuman | **CC0 1.0** (escrito no cabeçalho de cada arquivo: "explicitly released as CC0 in september 2020"; os pesos trazem `"license": "CC0"`) |
| Malha leve `male1591`, olhos `low-poly`, sobrancelha `eyebrow006`, cabelos `short02`, `short03`, `short04`, `afro01`, pele `young_caucasian_male` | pacote `makehuman_system_assets_cc0.zip` — https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/ | **CC0 1.0** (conferido no `makehuman_system_assets.json` do pacote e no cabeçalho dos arquivos, 23/12/2026) |
| Programa MPFB | https://github.com/makehumancommunity/mpfb2 | GPL 3.0 — só foi usado para gerar os modelos; o código não vai junto com o jogo |

Copyright dos assets na época da liberação: Data Collection AB, Joel Palmius e Jonas Hauquier (makehumancommunity.org).
Por serem CC0, podem ser usados num jogo público e gratuito sem pedir permissão.

Como refazer (ferramentas fora do jogo, em `C:\ferramentas`): instalar a extensão MPFB no Blender, copiar o pacote de
assets para a pasta de dados dela e rodar
`node lib/conv-atletas.js direcoes <direcoes.json>`, depois
`blender -b --python lib/atletas-blender.py -- <direcoes.json> <pasta>` (três biótipos: atleta, magro e forte; braços e
pernas na mesma pose em T do personagem clássico; texturas reduzidas) e por fim
`node lib/conv-atletas.js <pasta> lib/atletas-dados.js`. O conversor põe os corpos no mesmo esqueleto do personagem
clássico (`lib/boneco-dados.js`, "Universal Base Characters" da Quaternius, CC0), então as animações de
`lib/animacoes-dados.js` e todas as poses do jogo servem para os dois sem mudar nada.
O uniforme continua sendo pintado pelo próprio jogo (cores trocáveis), assim como a barba e o número.
O gltfpack (meshoptimizer, MIT, https://github.com/zeux/meshoptimizer) foi baixado para comprimir os modelos, mas não
foi preciso: o formato embutido do jogo (posições em 32 bits, normais em 8, UV em 16, base64) já fica pequeno e não
exige decodificador extra no celular.

## Sons (lib/sons-dados.js)

Todos são **CC0 / domínio público** (licença conferida na página de cada som em 22/12/2026). Foram cortados,
passados para mono, normalizados e convertidos para mp3 (22 kHz, 48 kbps) com o FFmpeg, e embutidos como dataURL.
Se o arquivo não carregar, o jogo volta aos sons sintetizados de antes.

| Arquivo | Som original — autor | Página | Licença |
|---|---|---|---|
| torcida | "Milan Derby (Milan vs Inter) at San Siro Stadium" — neilraouf | https://freesound.org/people/neilraouf/sounds/424354/ | CC0 |
| gol | "19 Football Crowd - Reaction To Goal" — D.jones | https://freesound.org/people/D.jones/sounds/528799/ | CC0 |
| uuh | "crowd oh - disappointed" — mrrap4food | https://freesound.org/people/mrrap4food/sounds/619007/ | CC0 |
| vaia | "AF Crowd Boo Hiss LOOP" — mglennsound | https://freesound.org/people/mglennsound/sounds/678538/ | CC0 |
| canto | "Football Fans Chanting in Brighton" — Urkki69 | https://freesound.org/people/Urkki69/sounds/588617/ | CC0 |
| chute1 | "Soccer Ball Kick" — bittermelonheart | https://freesound.org/people/bittermelonheart/sounds/555042/ | CC0 |
| chute2 | "Ball Kick" — Nicolas4677 | https://freesound.org/people/Nicolas4677/sounds/446639/ | CC0 |
| chute3 | "Soccer ball kick" — Luisa_Sanchez | https://freesound.org/people/Luisa_Sanchez/sounds/813402/ | CC0 |
| apito_curto | "Referee whistle sound" — Rosa-Orenes256 | https://freesound.org/people/Rosa-Orenes256/sounds/538422/ | CC0 |
| apito_longo | "Coach whistle" — Chaos-Kid | https://freesound.org/people/Chaos-Kid/sounds/817398/ | CC0 |
| rede | "Soccer net" — Luisa_Sanchez | https://freesound.org/people/Luisa_Sanchez/sounds/813410/ | CC0 |
| trave | "Impact Sounds" (impactMetal_heavy_000) — Kenney, misturado com o chute1 | https://kenney.nl/assets/impact-sounds | CC0 |

## Modelos 3D feitos no Blender (lib/modelos-dados.js)

O avião da "Bem-te-vi Linhas Aéreas", as torres de refletores treliçadas dos estádios menores e os bancos de reservas
com concha de acrílico foram **modelados para este jogo** no Blender 5.3 (software livre, licença GPL — a licença do
programa não se aplica ao que é feito com ele), por script: `lib/modelos-blender.py`. Não usam nenhum arquivo de terceiros.
Podem ser usados livremente (**CC0 1.0**).

Para refazer: `blender -b --factory-startup --python lib/modelos-blender.py -- <pasta>` gera os `.glb`, e
`node lib/conv-modelos.js <pasta> lib/modelos-dados.js` converte para o formato embutido (posições em 16 bits,
normais em 8 bits, base64), para o jogo funcionar também abrindo o `index.html` direto do computador.

A cobertura com treliças, os camarotes, a faixa de refletores, os fachos de luz e o reflexo na grama molhada
(`js/estadio3d.js`) são desenhados pelo próprio jogo, sem arquivos externos.

## Voz do narrador (lib/vozes-narrador.js e lib/vozes-nomes.js)

As falas faladas da partida ("É gol!", "Que defesa!", "Cartão amarelo para", o placar, os nomes dos jogadores
palavra por palavra e o "Gol do <time>") foram **geradas offline pelo próprio desenvolvedor** com o
[Piper](https://github.com/OHF-Voice/piper1-gpl) (programa livre de texto para fala; o programa não vai junto com o
jogo, só o áudio gerado) e a voz **pt_BR "jeff" (medium)** do repositório
[rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/jeff/medium).

| Voz | Dados de treino | Modelo base | Licença |
|---|---|---|---|
| pt_BR-jeff-medium | OHF-Voice/voice-datasets — **CC0** | "rdh" (nl_BE, um locutor) — **CC0** | CC0 (domínio público), conferida no MODEL_CARD em 23/12/2026 |

Por ser CC0 de ponta a ponta, o áudio pode ser usado e distribuído livremente num jogo público e gratuito.
A voz é sintética e genérica: não imita nenhum narrador real, e os textos e bordões foram escritos para o jogo.
O som foi cortado, ajustado de tom e velocidade (estilo narrador empolgado) e comprimido em Ogg/Opus mono com o FFmpeg.
Nomes que não têm gravação são lidos pela voz do próprio aparelho (quando houver voz em português).

## Emissoras de TV

Todas as emissoras das partidas (Resenha Play, Arena Esportes, TV Grande Área, Prisma+, Pitch One, Turbo Sports,
Bola na Rede e Rádio Arquibancada TV) foram **inventadas para o jogo**: nomes, logotipos (desenhados em SVG no
`js/transmissao.js`), cores, vinhetas e bordões. Nenhuma é real nem tem ligação com emissora de verdade.

## Bibliotecas

- three.js 0.158 — licença MIT (ver `lib/three.LICENSE.txt`).

## Músicas do jogo (lib/musicas-dados.js)

"Noite de Jogo", "Mão na Taça", "Onze Passos", "Batuque da Geral" e a vinheta de emissora são composições originais
feitas para o World Football Manager. Foram renderizadas no LMMS 1.2.2 (programa GPL-2.0; a licença do programa não se
aplica às músicas) só com instrumentos sintetizados (TripleOscillator e Kicker), sem samples nem melodias de terceiros.
Mixagem em Python/numpy e compressão em Opus pelo FFmpeg.

## Placas de publicidade do estádio (js/placas3d.js)

Café da Várzea, Chuteiras Raio, Banco Escanteio, Tabelinha Telecom, Sucos Bicuda, Pneus Trivela e Seguros Muralha são
marcas inventadas para o jogo, desenhadas em canvas pelo próprio código.
