# Cúmplices

Jogos para casal, cada um no seu celular. Sem internet, o casal conversa, faz mímica e troca códigos curtos. Funciona offline depois da primeira vez que é aberto. Com o modo online, que é opcional, os convites e as jogadas passam sozinhos de um celular para o outro.

**Link do app:** https://andrey-amorim.github.io/cumplices/

## Jogos desta versão (fase 3)

- **Voo 404** (escape room cooperativo, difícil): um caso de 45 a 60 minutos em 4 atos. Cada um começa num lugar diferente do avião e só vê a própria parte, então tudo depende de conversar. Tem contagens regressivas, dicas que custam estrelas, mais de um final e um kit opcional para imprimir (envelopes e disco decodificador).
- **Desarme a Bomba** (cooperativo): um segura a bomba, o outro lê o manual. São 6 minijogos (Fios, Símbolos Malucos, Palavras Gêmeas, Senha de 5 Chances, Labirinto às Cegas e Pulso), mais o Apagão, 15 níveis com Modo Caos nos 3 últimos, Modo Infinito e treino.
- **Arquipélago** (competitivo): batalha naval 8×8 entre ilhas. Cada um esconde 3 navios, um tesouro, 2 armadilhas e um espião. Tem radar, mover navio, cartas de poder e recados de espião. O modo Clássico é só navio e tiro.
- **Mente Gêmea** (cooperativo): os dois tentam pensar na mesma palavra em até 8 tentativas.
- **Quanto Você Me Conhece 2.0** (casal): 200 perguntas em 7 temas e 4 tipos (escolha, nota de 0 a 10, ordenar e "quem é mais provável"). Também tem apostas, histórico de sintonia e perguntas escritas por vocês.

O app também tem placar do casal, Vales (prêmios combinados entre vocês) e Modo Apimentado com consentimento por partida.

Sem spoiler: o texto e as respostas do Voo 404 ficam embaralhados dentro do app (`js/games/escape/voo404.js`). Não dá para ler o caso abrindo o código.

## Modo online (opcional)

Precisa de um Firebase gratuito, criado uma vez só. O passo a passo, as regras do banco e o que fica guardado estão em [docs/ONLINE.md](docs/ONLINE.md). Depois de colar o endereço em Ajustes (ou em `js/online/config.js`), os dois celulares se conectam com um código. Daí em diante:

- **Convites:** o convite de cada partida chega sozinho no celular do par.
- **Quanto Você Me Conhece, Arquipélago e Mente Gêmea:** as jogadas passam sozinhas entre os celulares.
- **Desarme a Bomba:** o manual abre sozinho no celular de quem vai ler.

## Como instalar no celular

1. Abra o link no Chrome (Android) ou no Safari (iPhone).
2. Android: menu ⋮ → **Instalar app**. iPhone: **Compartilhar** → **Adicionar à Tela de Início**.
3. Cada um configura o próprio nome, o nome do par e a cor.

## Como os celulares "conversam" sem internet

Todo código do app tem 7 caracteres (ex.: `K7Q-4MX2`) e carrega o jogo, o nível e uma semente. Os dois celulares geram exatamente a mesma bomba, as mesmas perguntas ou o mesmo tema a partir do código. O último caractere confere a digitação, então um erro de uma letra é recusado.

## Kit para imprimir do Voo 404

No Voo 404, toque em **Kit para imprimir** e imprima as 4 folhas em A4 sem olhar a prévia (o conteúdo dos envelopes sai de cabeça para baixo de propósito). A impressão funciona no app aberto no navegador ou instalado.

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
js/games/escape/                          motor do escape room, cenas interativas e o caso Voo 404 (embaralhado)
js/games/arq/                             Arquipélago (regras sem tela e telas)
js/online/                                modo online: Firebase por REST e EventSource, convites e canal das partidas
```

Ao publicar uma versão nova, o `sw.js` precisa mudar (a constante `VERSAO`) para os celulares baixarem a atualização.
