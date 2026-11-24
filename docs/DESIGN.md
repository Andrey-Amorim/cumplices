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
- Primeira versão com 6 módulos (Fios, Símbolos Malucos, Palavras Gêmeas, Senha de 5 Chances, Labirinto às Cegas e Pulso) e o Apagão. Cores Mentirosas e Coração vêm depois.
- 15 níveis: do 1 ao 6, um módulo novo por vez; do 7 ao 12, misturados; do 13 ao 15, Modo Caos (duas bombas ao mesmo tempo).
- Modo Infinito: bombas em sequência, cada vez mais difíceis, até a primeira explosão; o recorde fica salvo. Treino de um minijogo só.
- Erros: cada erro acende uma luz e tira 15 segundos; na terceira luz, explode. Quem segurava paga um castigo. Estrelas de 1 a 3 pelo tempo e pelos erros. Quem segura a bomba troca a cada nível.
- A série da bomba gera a bomba inteira, então os dois celulares têm a mesma bomba sem conexão.

## Escape Room

- Voo 404 primeiro e O Grande Golpe depois. Tom de suspense e ação, sem terror.
- Difícil, para quem já é experiente: enigmas de várias etapas, sem dizer o que serve para quê, com algumas pistas falsas e contagens mais curtas. Dicas em 3 níveis, que liberam depois de 5 minutos no mesmo enigma e custam estrelas. Se a contagem estourar, volta ao começo do trecho.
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

## Outros jogos

- Arquipélago (batalha naval turbinada): mapa 8×8, 3 navios (3, 2 e 2), tesouro, 2 armadilhas e espião; tiro, radar a cada 3 turnos, mover navio e cartas de poder. Espiões na Cidade e Duelo de Castelos são modos futuros.
- Quanto Você Me Conhece 2.0: escala de 0 a 10, ordenar 4 itens, quem é mais provável, cerca de 200 perguntas, temas Sonhos e Futuro e Nossa História, perguntas próprias do casal, apostas e histórico de sintonia.
- Mente Gêmea, Mesma Onda, Duelo de Palavras (5 letras, 6 chances), Leilão do Blefe (100 moedas, 7 lotes, 2 caixas misteriosas) e Caça ao Tesouro em Casa (charadas em folha de caderno).

## Fases

1. Base do app, Desarme a Bomba completo, Mente Gêmea e o Quanto Você Me Conhece atual. **(pronta)**
2. Voo 404. **(esta versão)**
3. Quanto Você Me Conhece 2.0 e Arquipélago.
4. Mesma Onda, Duelo de Palavras, Leilão do Blefe, Caça ao Tesouro e Noite de Jogos.
5. O Grande Golpe e os módulos novos da bomba.
