# Cúmplices

Jogos para casal, cada um no seu celular. Os celulares não se conectam: o casal conversa, faz mímica e troca códigos curtos. Funciona offline depois da primeira vez que é aberto.

**Link do app:** https://andrey-amorim.github.io/cumplices/

## Jogos desta versão (fase 1)

- **Desarme a Bomba** (cooperativo): um segura a bomba, o outro lê o manual. São 6 minijogos (Fios, Símbolos Malucos, Palavras Gêmeas, Senha de 5 Chances, Labirinto às Cegas e Pulso), mais o Apagão, 15 níveis com Modo Caos nos 3 últimos, Modo Infinito e treino.
- **Mente Gêmea** (cooperativo): os dois tentam pensar na mesma palavra em até 8 tentativas.
- **Quanto Você Me Conhece** (casal): cada um responde sobre si e chuta o que o outro respondeu.

O app também tem placar do casal, Vales (prêmios combinados entre vocês) e Modo Apimentado com consentimento por partida.

## Como instalar no celular

1. Abra o link no Chrome (Android) ou no Safari (iPhone).
2. Android: menu ⋮ → **Instalar app**. iPhone: **Compartilhar** → **Adicionar à Tela de Início**.
3. Cada um configura o próprio nome, o nome do par e a cor.

## Como os celulares "conversam" sem internet

Todo código do app tem 7 caracteres (ex.: `K7Q-4MX2`) e carrega o jogo, o nível e uma semente. Os dois celulares geram exatamente a mesma bomba, as mesmas perguntas ou o mesmo tema a partir do código. O último caractere confere a digitação, então um erro de uma letra é recusado.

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
```

Ao publicar uma versão nova, o `sw.js` precisa mudar (a constante `VERSAO`) para os celulares baixarem a atualização.
