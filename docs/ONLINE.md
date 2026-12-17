# Modo online do Cúmplices

O modo online é opcional. Com ele:

- **Convites:** quem cria uma partida manda o convite direto para o celular do par.
- **Jogadas:** respostas, tiros e palavras passam sozinhos de um celular para o outro.
- **Distância:** dá para jogar cada um num lugar.

Sem ele, ou sem internet, tudo continua funcionando por voz e códigos.

O app usa o **Firebase Realtime Database** no plano gratuito (Spark), que não cobra nada e não pede cartão. Ele é acessado direto do navegador, sem biblioteca nenhuma.

## 1. Criar o Firebase (uma vez só, uns 5 minutos)

1. Entre em <https://console.firebase.google.com> com uma conta Google e crie um projeto (por exemplo, `cumplices`). O Google Analytics pode ficar desligado.
2. No menu da esquerda, abra **Realtime Database** e clique em **Criar banco de dados**. Escolha um local (qualquer um serve) e o **modo bloqueado**.
3. Abra a aba **Regras**, apague o que estiver lá, cole as regras abaixo e clique em **Publicar**.
4. Na aba **Dados**, copie o endereço que aparece no topo. Ele tem uma destas formas:
   - `https://cumplices-1234-default-rtdb.firebaseio.com`
   - `https://cumplices-1234-default-rtdb.europe-west1.firebasedatabase.app`

```json
{
  "rules": {
    "parear": {
      "$codigo": {
        ".read": true,
        ".write": "$codigo.length === 7"
      }
    },
    "casais": {
      "$casal": {
        ".read": "$casal.length >= 20",
        ".write": "$casal.length >= 20"
      }
    }
  }
}
```

## 2. Colocar o endereço no app

Há dois jeitos:

- **Nos dois celulares:** em Ajustes > Modo online, cole o endereço e toque em **Salvar e testar**.
- **No código:** escreva o endereço em `js/online/config.js` (`FIREBASE_URL`) e publique de novo. Assim, qualquer celular que abrir o app já vem configurado. Mude também a linha `VERSAO` do `sw.js` (qualquer valor novo serve): sem isso, os celulares que já instalaram o app continuam com a versão antiga guardada.

Esta cópia do app já vem com o endereço do Firebase do casal em `js/online/config.js`: nos celulares, basta ir em Ajustes > Modo online e conectar. Quem montar outro Firebase troca o endereço ali ou em Ajustes.

O app precisa estar aberto pelo endereço dele (o link do GitHub Pages ou outra hospedagem). A prévia do claude.ai roda o app dentro de outra página, que bloqueia conexões com outros sites: lá o modo online nunca conecta.

### Se não conectar

| Mensagem | O que fazer |
|---|---|
| A prévia do claude.ai bloqueia conexões… | Abrir o app pelo endereço dele e testar de novo. |
| O servidor recusou | As regras não foram publicadas. Colar as regras acima na aba **Regras** e clicar em **Publicar**. |
| Endereço não encontrado | Copiar de novo o endereço da aba **Dados**. |
| Sem internet neste aparelho | Ligar o Wi-Fi ou os dados móveis. |
| Sem conexão com o servidor | Conferir o endereço e a internet. Bloqueadores de anúncio e redes de empresa às vezes barram o `firebaseio.com`. |

## 3. Conectar os dois celulares (uma vez só)

1. Num celular: Ajustes > Modo online > **Conectar com …** > **Gerar um código**.
2. No outro: Ajustes > Modo online > **Conectar com …** > digitar o código e tocar em **Conectar**. O código também funciona em "Tenho um código", no menu principal.

Pronto: o app mostra "Conectado com …" e a bolinha verde de **Online**.

## Como funciona

| Jogo | Online |
|---|---|
| Quanto Você Me Conhece | Convite. A revelação aparece sozinha quando os dois respondem, e o resultado é calculado com a resposta de verdade. No fim, o placar é trocado sozinho. "Pular" vale para os dois. |
| Arquipélago | Convite. Quem atira só toca na casa, e o celular do outro calcula e devolve a resposta. Radar, farol, recado do espião e cartas também vão sozinhos. A batalha começa quando os dois tocam em **Estou pronto**. |
| Mente Gêmea | Convite. As duas palavras aparecem juntas quando os dois travam, e o app compara sem acento nem maiúscula. "Contar como igual" serve para os quase iguais. |
| Mesma Onda | Convite. O chute de quem adivinha aparece sozinho no celular de quem deu a pista, com os pontos. |
| Duelo de Palavras | Convite. Quem entra esconde a própria palavra e o duelo começa nos dois. Cada um vê as cores das tentativas do outro, sem as letras. Empate em tentativas é decidido pelo tempo. |
| Leilão do Blefe | Convite. O lance do outro só aparece depois que você trava o seu, e o lote se resolve sozinho. |
| Noite de Jogos | Convite. O resultado que um marca aparece no outro celular, e o Vale sai no celular de quem venceu. |
| Caça ao Tesouro | Não precisa: o tesouro vai num código no último papel, que funciona sem internet. |
| Desarme a Bomba | O manual abre sozinho no celular do par. No Modo Caos, as duas séries vão de um celular para o outro. |
| Voo 404 e O Grande Golpe | Continuam por voz, de propósito: conversar faz parte do caso. |

Na hora de criar uma partida, dá para escolher **Por voz** mesmo com o online ligado. Em Ajustes, **Só por voz** desliga o online de vez.

Se a internet cair no meio:

- **Jogadas paradas:** as jogadas ficam guardadas no celular e são enviadas quando a conexão volta.
- **Resposta que não chega:** se o par não responder, aparece a opção de continuar aquela jogada por voz.

## O que fica guardado no Firebase

- **`parear/<código>`:** nome e um identificador aleatório. Fica lá só durante a conexão dos celulares e é apagado logo depois.
- **`casais/<identificador>/convite`:** o último convite (jogo, código da partida e nome de quem chamou).
- **`casais/<identificador>/jogos/<código>/ev`:** as jogadas da partida (índices de respostas, casas, números, lances). O texto das perguntas não vai para o servidor. Quando uma partida nova começa, a anterior é apagada. A Noite de Jogos tem uma vaga própria: só uma noite nova apaga a anterior.

O identificador do casal tem 24 letras aleatórias e só existe nos dois celulares. As regras não deixam ninguém listar o banco: só lê quem sabe o identificador.
