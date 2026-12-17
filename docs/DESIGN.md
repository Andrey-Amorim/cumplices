# Cúmplices: decisões de design

Decisões combinadas antes de começar. As histórias e as respostas do escape room não aparecem aqui de propósito, para o jogo continuar sem spoiler.

## Base

- App instalável (PWA) no GitHub Pages, em HTML, CSS e JavaScript puro, uma pasta por jogo, offline.
- Sem servidor: o que passa de um celular para o outro vai falado ou por códigos de 7 caracteres. O QR Code fica para uma versão futura.
- Feito como produto: nomes e conteúdo originais e tutorial em cada jogo, para poder publicar para outros casais no futuro.
- Rodagem e o app do RPG continuam separados. O menu tem atalhos para eles em Ajustes.
- Visual: fundo escuro, âmbar para um e turquesa para o outro, e um clima próprio em cada jogo.

## O que todos os jogos têm

- Perfis (nome e cor), níveis que desbloqueiam e jogo avulso a qualquer hora, placar do casal e Vales.
- Modo Apimentado com 3 níveis: Desligado, Picante e Quente. O Quente é sensual e provocante, nunca explícito. Cada um define até onde topa, e o nível da partida só vale se os dois aceitarem. Qualquer carta pode ser pulada. O Escape Room fica fora.
- Noite de Jogos (fase 4) em dois jeitos: Duelo (3 jogos competitivos) e Parceria (3 cooperativos com meta). Cada jogo continua disponível sozinho.

## Desarme a Bomba

- Bomba de módulos. Cada módulo tem uma regra de comunicação: os dois falam, só mímica ou só desenho.
- Primeira versão com 6 módulos (Fios, Símbolos Malucos, Palavras Gêmeas, Senha de 5 Chances, Labirinto às Cegas e Pulso) e o Apagão. Cores Mentirosas e Coração chegaram na fase 5.
- 20 níveis: do 1 ao 6, um módulo novo por vez; do 7 ao 12, misturados; do 13 ao 15, Modo Caos (duas bombas ao mesmo tempo); 16 e 17 apresentam Cores Mentirosas e Coração; 18 e 19 misturam; 20 é Caos com os dois.
- Cores Mentirosas: a tela mostra o nome de uma cor pintado com outra tinta, e 4 botões com fundo e palavra que não combinam. Uma regra para quando a tela fala a verdade e uma tabela pela tinta quando ela mente (no médio e no difícil, uma tabela para etapa ímpar e outra para par; no difícil, a série pode trocar PINTADO por ESCRITO). Os dois falam: o difícil é descrever sem se confundir.
- Coração: quem lê o manual só bate palmas. O ritmo é a sequência de pausas curtas e longas entre as batidas; o andamento não importa (pausa longa = pelo menos 1,6 vez a menor e 180 ms a mais). Batidas a menos ou a mais custam 5 segundos; ritmo errado acende uma luz.
- Os módulos sorteados de um nível não repetem um módulo que o nível já escolheu.
- Modo Infinito: bombas em sequência, cada vez mais difíceis, até a primeira explosão; o recorde fica salvo. Treino de um minijogo só.
- Erros: cada erro acende uma luz e tira 15 segundos; na terceira luz, explode. Quem segurava paga um castigo. Estrelas de 1 a 3 pelo tempo e pelos erros. Quem segura a bomba troca a cada nível.
- A série da bomba gera a bomba inteira, então os dois celulares têm a mesma bomba sem conexão.

## Escape Room

- Voo 404 primeiro e O Grande Golpe depois. Tom de suspense e ação, sem terror.
- Os dois casos rodam no mesmo motor (`motor.js`): cada caso traz os dados embaralhados e só o que é dele (cenas, travas, itens desenhados e kit).
- Difícil, para quem já é experiente: enigmas de várias etapas, sem dizer o que serve para quê, com algumas pistas falsas e contagens mais curtas. Dicas em 3 níveis, que liberam depois de 3 minutos no mesmo enigma e custam estrelas. Se a contagem estourar, volta ao começo do trecho.
- Caso de 45 a 60 minutos, em 3 ou 4 atos, salvando sozinho. Mais de um final.
- Sem spoiler para o criador: conteúdo direto nos arquivos, com as respostas embaralhadas.
- Primeira versão em texto com efeitos sonoros; narração (Voice Studio) depois.
- Kit opcional para imprimir sem ver (envelopes e disco decodificador).
- Pode usar inclinação, vibração e luz, sempre com alternativa por toque.

Como ficou no Voo 404 (mecânica, sem história):

- Cada um escolhe um papel no começo, e cada papel tem a própria trilha de etapas. O que um precisa costuma estar no celular do outro.
- Antes de cada contagem, os dois param num ponto de encontro e tocam COMEÇAR juntos, para os relógios andarem iguais.
- Quando um lado resolve uma etapa em dupla, aparece uma palavra que o outro digita para seguir (palavra de passagem). Se o tempo acabar, o outro lado pode avisar "Não conseguimos" e os dois voltam juntos.
- Tudo o que foi encontrado fica em Anotações. Erros graves em contagem tiram segundos.
- A nota vai de 1 a 5, com meia estrela: dicas custam 0,5, 1 e 2 (somadas) e cada contagem estourada custa 0,5.
- O progresso salva sozinho, inclusive o relógio de uma contagem em andamento.
- Kit: as folhas dos envelopes são dobradas em três com o conteúdo de cabeça para baixo no meio; o app avisa a hora de abrir cada envelope. Quem escolhe jogar com o kit vê um aviso no lugar do item, com a opção de mostrar no celular mesmo assim.

## Arquipélago (como ficou)

- Mapa 8×8 com 3 ilhas (6 casas de terra), iguais nos dois mares porque saem da semente do código.
- Cada um esconde: Galeão (3 casas), Escuna e Saveiro (2 casas), 1 tesouro, 2 armadilhas e 1 espião. Dá para arrumar à mão ou sortear.
- Na vez: tiro, radar 3×3 (de 3 em 3 vezes), mover um navio sem dano 1 casa ou usar uma carta. Acertou navio, atira de novo.
- Quem recebe o tiro toca na casa no próprio celular, que calcula e mostra a frase para falar. Quem atirou marca a resposta. Os dois celulares contam a vez sozinhos pelas respostas.
- Tesouro dá 2 cartas. Armadilha faz perder a próxima vez. Espião capturado conta uma pista (linha ou coluna). O seu espião livre manda um recado de 4 em 4 vezes, sem gastar a vez.
- Cartas: Tiro duplo, Sonar, Escudo, Reparo, Farol e Maré alta. Começa com 1; navio afundado dá 1 de consolo.
- Quem vence ganha um Vale; quem perde paga um castigo no nível escolhido. Desfazer e trocar a vez ficam em Regras e correções.

## Quanto Você Me Conhece 2.0 (como ficou)

- 7 temas: Leve, Romântico, Divertido, Sonhos e Futuro, Nossa História, Picante e Quente (embaralhado no código).
- Acerto vale 2 pontos; na nota e na ordem, chegar perto vale 1. Apostas de 1×, 2× ou 3×: acertar multiplica, errar custa a aposta menos 1.
- "Quem é mais provável": cada um aponta uma pessoa; apontar a mesma vale 1 ponto para cada um.
- No fim, cada um diz os próprios pontos e o app decide quem venceu. A sintonia da partida e o acerto por tema ficam no histórico de cada celular.
- Perguntas de vocês: cada um escreve perguntas sobre si com a resposta certa, lê em voz alta e o outro tenta acertar. Ficam só no celular de quem escreveu.

## Outros jogos

- Arquipélago (batalha naval turbinada): mapa 8×8, 3 navios (3, 2 e 2), tesouro, 2 armadilhas e espião; tiro, radar a cada 3 turnos, mover navio e cartas de poder. Espiões na Cidade e Duelo de Castelos são modos futuros.
- Quanto Você Me Conhece 2.0: escala de 0 a 10, ordenar 4 itens, quem é mais provável, cerca de 200 perguntas, temas Sonhos e Futuro e Nossa História, perguntas próprias do casal, apostas e histórico de sintonia.
- Mente Gêmea, Mesma Onda, Duelo de Palavras (5 letras, 6 chances), Leilão do Blefe (100 moedas, 7 lotes, 2 caixas misteriosas) e Caça ao Tesouro em Casa (charadas em folha de caderno).

## Fase 4 (como ficou)

- **Mesma Onda:** 60 réguas leves, 15 picantes e as quentes embaralhadas. O alvo sai da semente, então os dois celulares têm a mesma régua e o mesmo alvo. Centro vale 4, perto vale 3 ou 2. São 8 rodadas, alternando quem dá a pista. Com 22 pontos de 32, Vale do casal.
- **Duelo de Palavras:** 477 palavras de 5 letras (sem repetição quando se tira o acento). O código guarda a posição da palavra na lista, o nível do Vale e, no último bit da semente, se é online. Por isso a lista só pode crescer no fim e não pode passar de 512. Palavras fora da lista são aceitas como chute depois de um "existe mesmo?". As cores seguem a regra do Wordle para letras repetidas.
- **Leilão do Blefe:** 5 lotes abertos e 2 caixas (valores 0, 3, 6, 10, 15, 20 ou 25) saem da semente. Quem cria sabe o valor da caixa 1, quem entra o da caixa 2. Uma caixa nunca abre o leilão. Empate no lance tira o lote. Pontos = lotes + moedas ÷ 5; empate nos pontos vai para quem guardou mais moedas.
- **Caça ao Tesouro:** 34 lugares da casa em 6 cômodos, cada um com 2 charadas e uma dica fácil. O papel k leva a charada do lugar k e fica escondido no lugar k−1. O código do tesouro é uma família nova de código (a 0) com o nível e a posição do Vale nas listas originais do app, para o outro celular achar o mesmo Vale mesmo que alguém tenha editado as listas.
- **Noite de Jogos:** usa o número de jogo 0 nos códigos (o último livre). Duelo sorteia 3 entre Duelo de Palavras, Leilão, Arquipélago e QVMC; Parceria sorteia 3 entre Bomba, Mente Gêmea, Mesma Onda e QVMC, cada um com uma meta. O resultado é marcado à mão na própria noite, que fica guardada à parte da partida em andamento.
- **Voltar:** quando não há tela anterior (depois de "Menu do jogo"), o Voltar leva ao início.

## O Grande Golpe (como ficou, sem história)

- Papéis: um lá dentro, outro na van. Mesmo esquema do Voo 404: trilhas paralelas, 3 contagens com ponto de encontro, palavras de passagem, Anotações, dicas em 3 níveis, nota com meia estrela e 3 finais (acusação certa ou errada e quantas vezes a última contagem estourou).
- Peças novas do motor: cena de objetos para examinar, câmeras com filtro, planta em dois andares (o segundo só aparece no meio do caso), mapa de sensores, molde de furos que gira e grade que marca e gira, corredor de sensores com lâmpada que troca de cor a cada passo, estante e painel de circuitos (sequências), disco de cofre com sentido de giro e fuga por passagens.
- Kit: 4 envelopes em tamanho real. Duas peças têm escala fixa (casas de 11 mm) para encaixar uma sobre a outra; por isso o kit precisa sair a 100%.
- Teste automático com dois celulares passa pelo caso inteiro e pelos três finais.

## Fase 8 (como ficou)

- **Dupla em Ação:** os três jogos usam o código de sessão da Noite de Jogos (número 0) com os bits 128 e 64 de opções; o tipo vai nos bits 3 a 5, o papel de quem cria no bit 0, o online no bit 256 e a dificuldade no campo de picância. Versões antigas leem esses códigos como um tabuleiro desconhecido e pedem para atualizar. Os dois celulares geram o mesmo conteúdo a partir da semente.
- **Código a Dois:** distribuição do Codenames Duet (9 agentes e 3 armadilhas de cada lado, 15 agentes no total). Quem adivinha toca e confirma; o resultado sai do mapa de quem deu a dica, que o celular conhece pela semente. Sem o online, quem deu a dica marca os próprios agentes achados e os dois tocam em "próxima vez"; com o online, isso vai sozinho.
- **Labirinto Cego:** labirinto perfeito gerado pela semente; chaves nos becos mais longe do caminho principal e armadilhas fora de qualquer caminho necessário. Online, quem guia vê o par no mapa.
- **Cozinha Maluca:** pedidos com horário fixo a partir do Valendo; o celular de quem cozinha confere o prato contra os pedidos abertos e dá uma dica de quantos itens estão diferentes do mais parecido.
- **Verdade ou Desafio:** num celular só; as cartas Quentes estão em `content/quente.js`, embaralhadas, e o nível pede o mesmo consentimento dos outros jogos picantes.

## Fase 7 (como ficou)

- **A Ilha:** as metas ficam em `js/games/ilha/ilha.js` e a história em `ilha-dados.js`, embaralhada como nos escape rooms. Cada jogo usado pela ilha chama `anotarResultado()` (em `js/core/resultado.js`) quando termina; ao voltar para a fase, a ilha confere se o resultado é do jogo certo e mais novo que o toque em "Jogar agora". Se não registrar (por exemplo, quando jogaram só no outro celular), dá para marcar na mão.
- O progresso mora num celular só, o do mapa. Fases cooperativas dão de 1 a 3 estrelas (a média das etapas, nos chefes); duelos dão uma concha a quem vencer, e empate pede outra partida.

## Fase 6 (como ficou)

- **Tabuleiro a Dois:** as regras ficam em `js/games/tab/regras.js`, sem tela (dá para testar no Node). Num celular só, quem começa alterna a cada partida. Online, o código usa o número de jogo 0 (Noite de Jogos) com o bit 128 de opções marcando "tabuleiro" e os bits 1 e 2 dizendo qual (1 Lig 4, 2 Damas, 3 Velha); a semente decide quem começa. Cada lance vai pela rede com o número do lance, e o outro celular só aplica se o lance for válido naquela posição.
- **Damas:** regra brasileira. Captura obrigatória, inclusive para trás; lei da maioria (só valem as sequências que levam mais peças); dama voadora; peças capturadas saem no fim do lance e não podem ser puladas duas vezes; pedra que passa pela última fileira no meio de uma captura não vira dama. Vinte lances seguidos só de damas, sem captura, dão empate.
- **Velha Turbinada:** se todos os quadros se decidirem sem 3 em linha, ganha quem tiver mais quadros.
- **Jogos de Festa:** nenhum usa código. Rabisco às Cegas roda em dois celulares sem sincronizar (cada um toca em Valendo); Duas Verdades e Filme em Emojis usam um celular só. O banco de emojis só cresce no fim da lista, porque a posição marca o que já saiu.

## Fases

1. Base do app, Desarme a Bomba completo, Mente Gêmea e o Quanto Você Me Conhece atual. **(pronta)**
2. Voo 404. **(pronta)**
3. Quanto Você Me Conhece 2.0 e Arquipélago. **(pronta)**
3½. Modo online. **(pronta)**
4. Mesma Onda, Duelo de Palavras, Leilão do Blefe, Caça ao Tesouro e Noite de Jogos. **(pronta)**
5. O Grande Golpe e os módulos novos da bomba. **(pronta)**
6. Tabuleiro a Dois (Lig 4, Damas e Velha Turbinada) e Jogos de Festa (Rabisco às Cegas, Duas Verdades e uma Mentira e Filme em Emojis). **(pronta)**
7. A Ilha, modo aventura com 15 fases que usam os outros jogos. **(pronta)**
8. Dupla em Ação (Código a Dois, Labirinto Cego e Cozinha Maluca) e Verdade ou Desafio. **(esta versão)**

## Modo online (como ficou)

- **Base:** é opcional e usa o Firebase Realtime Database no plano gratuito, por REST e EventSource, sem biblioteca. O passo a passo está em docs/ONLINE.md.
- **Conexão:** os celulares se conectam uma vez com um código de 7 caracteres. Os dois guardam um identificador secreto do casal.
- **Convites:** criar uma partida manda um convite, que aparece como pergunta no outro celular. O código da partida carrega um bit "online", para os dois saberem o modo.
- **Partida:** cada celular manda as próprias jogadas para uma lista de eventos. O outro aplica na ordem do servidor, uma vez só, mesmo depois de reabrir o app. Se a internet cair, as jogadas esperam numa fila.
- **Quanto Você Me Conhece:** a revelação e o resultado saem automáticos, assim como o placar final.
- **Arquipélago:** o celular de quem recebe calcula tiro, radar, farol e recado e devolve. A vez é contada igual nos dois.
- **Mente Gêmea:** as palavras aparecem juntas.
- **Mesma Onda:** o chute aparece sozinho no celular de quem deu a pista.
- **Duelo de Palavras:** quem entra pelo convite manda a própria palavra e o duelo começa nos dois. Cada um vê as cores das tentativas do outro (sem as letras).
- **Leilão do Blefe:** o lance do outro só aparece depois que você trava o seu.
- **Noite de Jogos:** o que um marca aparece no outro. A noite tem uma vaga própria no servidor, então jogar uma partida no meio dela não apaga o placar.
- **Bomba:** o manual abre sozinho, e no Modo Caos as séries vão sozinhas.
- **Escape rooms:** continuam por voz, de propósito.
- **Escolha:** na hora de criar, dá para escolher "Por voz". Em Ajustes, "Só por voz" desliga o online.
- **Plano B:** sempre há um caminho por voz quando uma resposta não chega.
