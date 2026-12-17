# Cúmplices

Jogos para casal, cada um no seu celular. Sem internet, o casal conversa, faz mímica e troca códigos curtos. Funciona offline depois da primeira vez que é aberto. Com o modo online, que é opcional, os convites e as jogadas passam sozinhos de um celular para o outro.

**Link do app:** https://andrey-amorim.github.io/cumplices/

## Jogos desta versão (fase 8)

- **A Ilha** (modo aventura): 15 fases num mapa de uma ilha misteriosa. Cada fase conta um pedaço da história e pede um jogo do app com uma meta; as fases 5, 10 e 15 são chefes, com dois ou três jogos seguidos. As cooperativas dão estrelas à dupla e os duelos dão conchas para quem ganhar. O progresso fica no celular do mapa, e a história vem embaralhada no código, sem spoiler.
- **Voo 404** (escape room cooperativo, difícil): um caso de 45 a 60 minutos em 4 atos. Cada um começa num lugar diferente do avião e só vê a própria parte, então tudo depende de conversar. Tem contagens regressivas, dicas que custam estrelas, mais de um final e um kit opcional para imprimir (envelopes e disco decodificador).
- **O Grande Golpe** (escape room cooperativo, difícil): o segundo caso, de 50 a 70 minutos em 4 atos. Um de vocês entra numa festa de gala com o uniforme do bufê; o outro comanda tudo de uma van, com as câmeras, a planta e o rádio. Tem enigmas que só se resolvem juntando os dois celulares, três contagens regressivas, três finais e um kit opcional com 4 envelopes.
- **Desarme a Bomba** (cooperativo): um segura a bomba, o outro lê o manual. São 8 minijogos (Fios, Símbolos Malucos, Palavras Gêmeas, Senha de 5 Chances, Labirinto às Cegas, Pulso, Cores Mentirosas e Coração), mais o Apagão, 20 níveis com Modo Caos do 13 ao 15 e no 20, Modo Infinito e treino. No Coração, quem lê o manual só pode bater palmas.
- **Arquipélago** (competitivo): batalha naval 8×8 entre ilhas. Cada um esconde 3 navios, um tesouro, 2 armadilhas e um espião. Tem radar, mover navio, cartas de poder e recados de espião. O modo Clássico é só navio e tiro.
- **Mente Gêmea** (cooperativo): os dois tentam pensar na mesma palavra em até 8 tentativas.
- **Quanto Você Me Conhece 2.0** (casal): 200 perguntas em 7 temas e 4 tipos (escolha, nota de 0 a 10, ordenar e "quem é mais provável"). Também tem apostas, histórico de sintonia e perguntas escritas por vocês.
- **Mesma Onda** (cooperativo): uma régua entre duas ideias (ex.: Frio e Quente) e um alvo escondido. Quem dá a pista vê o alvo e fala uma pista; quem chuta arrasta o marcador. São 8 rodadas com troca de papel, e 22 pontos valem um Vale do casal.
- **Duelo de Palavras** (competitivo): cada um esconde uma palavra de 5 letras e adivinha a do outro em até 6 tentativas, com cores no estilo Wordle. Acento não conta. No online, o empate é decidido pelo tempo.
- **Leilão do Blefe** (competitivo): 100 moedas, 7 lotes que são mimos de verdade (ex.: café da manhã na cama) e 2 caixas misteriosas. Os lances são secretos e simultâneos, e cada um sabe o valor de uma caixa só. Quem vence leva o melhor lote como Vale.
- **Caça ao Tesouro em Casa** (pela casa): quem esconde escolhe de 3 a 10 esconderijos, o app escreve as charadas (dá para trocar ou escrever a sua) e mostra onde esconder cada papel. As tiras saem prontas para imprimir em folha pautada. O tesouro pode ser um Vale, que vai como código no último papel, ou algo seu.
- **Tabuleiro a Dois** (competitivo): Lig 4, Damas (regra brasileira: captura obrigatória pela maioria e dama que voa) e Velha Turbinada (9 velhas numa só, em que cada lance escolhe o quadro do outro). Dá para jogar num celular só, passando a vez, ou online, cada um no seu.
- **Dupla em Ação** (cooperativo, cada um no seu celular): **Código a Dois** (estilo Codenames Duet: as mesmas 25 palavras, mas cada celular mostra um mapa diferente de agentes e armadilhas), **Labirinto Cego** (um vê o labirinto, o outro anda sem ver, pela voz) e **Cozinha Maluca** (um vê os pedidos e as receitas, o outro monta os pratos contra o relógio). Um cria a partida e passa o código; no modo online, o convite chega sozinho e os lances passam de um celular para o outro.
- **Jogos de Festa** (rápidos, sem código): **Verdade ou Desafio** (Leve, Picante ou Quente, com as cartas Quentes embaralhadas no código), **Rabisco às Cegas** (um descreve uma figura, o outro desenha sem ver, em 3 dificuldades), **Duas Verdades e uma Mentira** (num celular só, com sugestões de frases) e **Filme em Emojis** (154 desafios de filmes, séries, desenhos e games; quem falar primeiro leva o ponto).
- **Noite de Jogos**: o app sorteia 3 jogos. No Duelo, quem vencer mais rodadas leva um Vale (com desempate no pedra, papel e tesoura). Na Parceria, cada jogo tem uma meta, e bater 2 das 3 vale um Vale do casal.

O app também tem placar do casal, Vales (prêmios combinados entre vocês) e Modo Apimentado com consentimento por partida.

Sem spoiler: o texto e as respostas dos escape rooms ficam embaralhados dentro do app (`js/games/escape/voo404.js` e `js/games/escape/golpe.js`). Não dá para ler os casos abrindo o código.

## Modo online (opcional)

Precisa de um Firebase gratuito, criado uma vez só. O passo a passo, as regras do banco e o que fica guardado estão em [docs/ONLINE.md](docs/ONLINE.md). Depois de colar o endereço em Ajustes (ou em `js/online/config.js`), os dois celulares se conectam com um código. Daí em diante:

- **Convites:** o convite de cada partida chega sozinho no celular do par.
- **Quanto Você Me Conhece, Arquipélago, Mente Gêmea, Mesma Onda, Duelo de Palavras, Leilão do Blefe e Tabuleiro a Dois:** as jogadas passam sozinhas entre os celulares.
- **Noite de Jogos:** o placar da noite fica igual nos dois celulares.
- **Desarme a Bomba:** o manual abre sozinho no celular de quem vai ler.
- **Escape rooms:** continuam por voz, de propósito: conversar faz parte do caso.

## Como instalar no celular

1. Abra o link no Chrome (Android) ou no Safari (iPhone).
2. Android: menu ⋮ → **Instalar app**. iPhone: **Compartilhar** → **Adicionar à Tela de Início**.
3. Cada um configura o próprio nome, o nome do par e a cor.

## Como os celulares "conversam" sem internet

Todo código do app tem 7 caracteres (ex.: `K7Q-4MX2`) e carrega o jogo, o nível e uma semente. Os dois celulares geram exatamente a mesma bomba, as mesmas perguntas ou o mesmo tema a partir do código. O último caractere confere a digitação, então um erro de uma letra é recusado.

## Coisas para imprimir

- **Caça ao Tesouro:** na tela das charadas, toque em **Imprimir as tiras**. Saem até 6 tiras por folha A4, pautadas como folha de caderno, cada uma com o número do papel e onde esconder.

### Kit do Voo 404

No Voo 404, toque em **Kit para imprimir** e imprima as 4 folhas em A4 sem olhar a prévia (o conteúdo dos envelopes sai de cabeça para baixo de propósito). A impressão funciona no app aberto no navegador ou instalado.

### Kit de O Grande Golpe

Em O Grande Golpe, toque em **Kit para imprimir** e imprima as 4 folhas em A4 em **tamanho real (100%)**, também sem olhar a prévia. O tamanho importa: uma das peças precisa encaixar em cima de outra.

## Rodar no computador

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Não há build nem dependências: é HTML, CSS e JavaScript puro (módulos ES).

## Estrutura

```
index.html, manifest.webmanifest, sw.js   app instalável e offline
css/app.css                               visual
js/app.js                                 início e rotas
js/core/                                  códigos, sorteio com semente, navegação, sons, Vales, Modo Apimentado
js/content/                               castigos, temas e Vales (o nível Quente fica embaralhado)
js/screens/                               menu, placar, Vales, ajustes, entrada por código
js/games/bomba/                           Desarme a Bomba (níveis, geração e um arquivo por minijogo)
js/games/mente/                           Mente Gêmea
js/games/qvmc/                            Quanto Você Me Conhece
js/games/escape/                          motor dos escape rooms (motor.js), os dois casos (escape.js), cenas interativas e os dados embaralhados
js/games/arq/                             Arquipélago (regras sem tela e telas)
js/games/onda/                            Mesma Onda
js/games/duelo/                           Duelo de Palavras (a lista de palavras só cresce no fim: o código guarda a posição)
js/games/leilao/                          Leilão do Blefe
js/games/caca/                            Caça ao Tesouro em Casa (lugares, charadas e tiras para imprimir)
js/games/noite/                           Noite de Jogos
js/online/                                modo online: Firebase por REST e EventSource, convites e canal das partidas
```

Ao publicar uma versão nova, o `sw.js` precisa mudar (a constante `VERSAO`) para os celulares baixarem a atualização.
