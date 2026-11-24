// Banco de perguntas do Quanto Você Me Conhece (versão 1, migrada para o Cúmplices)
export const CATS = {
  L: { nome: "Leve", desc: "Gostos e manias do dia a dia" },
  R: { nome: "Romântico", desc: "Sentimentos, planos e carinho" },
  D: { nome: "Divertido", desc: "Loucuras e situações absurdas" },
  P: { nome: "Picante", desc: "Paquera e clima a dois" }
};
export const ORDER = ["L", "R", "D", "P"];
export const Q = {
 "L": [
  {
   "q": "Que comida você escolheria para comer pelo resto da vida?",
   "o": [
    "Pizza",
    "Churrasco",
    "Lasanha",
    "Hambúrguer"
   ],
   "p": "Qual foi a melhor refeição que vocês já dividiram?"
  },
  {
   "q": "Num domingo livre, o que você prefere?",
   "o": [
    "Maratona de filme ou série",
    "Passear na rua",
    "Jogar videogame",
    "Dormir até tarde"
   ],
   "p": "Qual foi o melhor domingo de vocês?"
  },
  {
   "q": "Qual superpoder você escolheria?",
   "o": [
    "Voar",
    "Ficar invisível",
    "Voltar no tempo",
    "Ler mentes"
   ],
   "p": "Qual seria a primeira coisa que fariam com esse poder?"
  },
  {
   "q": "Que viagem você faria amanhã?",
   "o": [
    "Praia",
    "Montanha",
    "Cidade grande no exterior",
    "Sítio sossegado"
   ],
   "p": "Quem escolhe o destino da próxima viagem?"
  },
  {
   "q": "Quando bate o estresse, você costuma…",
   "o": [
    "Ficar quieto",
    "Comer alguma coisa",
    "Reclamar em voz alta",
    "Dormir"
   ],
   "p": "O que o outro pode fazer para ajudar nessas horas?"
  },
  {
   "q": "Em que horário você rende mais?",
   "o": [
    "Manhã cedo",
    "Tarde",
    "Noite",
    "Madrugada"
   ],
   "p": "Dá para combinar um horário só de vocês dois?"
  },
  {
   "q": "Qual sobremesa você nunca recusa?",
   "o": [
    "Sorvete",
    "Pudim",
    "Brigadeiro",
    "Bolo de chocolate"
   ],
   "p": "Quem faz a melhor sobremesa da casa?"
  },
  {
   "q": "Qual som te irrita mais?",
   "o": [
    "Alguém mastigando alto",
    "Arranhar de superfície",
    "Alarme de celular",
    "Buzina"
   ],
   "p": "Que barulho de casa você já aprendeu a ignorar?"
  },
  {
   "q": "Como você escolhe um filme?",
   "o": [
    "Pelo trailer",
    "Pela nota",
    "Pelo gênero",
    "Pela indicação de alguém"
   ],
   "p": "Qual filme vocês poderiam rever mil vezes?"
  },
  {
   "q": "Que bicho você teria de estimação?",
   "o": [
    "Cachorro",
    "Gato",
    "Papagaio",
    "Nenhum, obrigado"
   ],
   "p": "Que nome daria para ele?"
  }
 ],
 "R": [
  {
   "q": "Qual gesto de carinho vale mais para você?",
   "o": [
    "Palavras bonitas",
    "Tempo juntos",
    "Presente surpresa",
    "Abraço e colo"
   ],
   "p": "Qual foi o último gesto que fez diferença no seu dia?"
  },
  {
   "q": "Qual seria o encontro perfeito?",
   "o": [
    "Jantar à luz de velas",
    "Cinema e pipoca",
    "Piquenique na natureza",
    "Noite de jogos em casa"
   ],
   "p": "Quando fazem esse encontro de novo?"
  },
  {
   "q": "Qual lugar você mais quer visitar a dois?",
   "o": [
    "Europa",
    "Praia paradisíaca",
    "Cabana na montanha",
    "Uma cidade que nunca visitamos"
   ],
   "p": "O que não pode faltar nessa viagem?"
  },
  {
   "q": "Depois de uma briga, o que ajuda mais a fazer as pazes?",
   "o": [
    "Pedido de desculpa sincero",
    "Um tempo sozinho antes",
    "Conversar logo",
    "Um abraço sem falar nada"
   ],
   "p": "Qual foi a melhor reconciliação de vocês?"
  },
  {
   "q": "Como você prefere ser acordado?",
   "o": [
    "Com um beijo",
    "Com cafuné",
    "Despertador, sem drama",
    "Com café na cama"
   ],
   "p": "Quem acorda de melhor humor?"
  },
  {
   "q": "Qual destas qualidades você acha que é a sua melhor?",
   "o": [
    "Paciência",
    "Humor",
    "Lealdade",
    "Criatividade"
   ],
   "p": "Qual qualidade do outro você escolheria?"
  },
  {
   "q": "Como você imagina vocês daqui a 10 anos?",
   "o": [
    "Casa própria com quintal",
    "Morando fora do país",
    "Viajando bastante",
    "Do jeitinho de hoje, só mais tranquilos"
   ],
   "p": "Qual é o primeiro passo para chegar lá?"
  },
  {
   "q": "Que tipo de presente mais te conquista?",
   "o": [
    "Algo feito à mão",
    "Uma experiência a dois",
    "Algo que eu disse que queria",
    "Uma carta bonita"
   ],
   "p": "Qual foi o melhor presente que já recebeu?"
  },
  {
   "q": "Qual destas pequenas coisas te derrete?",
   "o": [
    "Mensagem do nada",
    "Mão dada na rua",
    "Elogio inesperado",
    "Ser ouvido com atenção"
   ],
   "p": "Façam isso um pelo outro ainda hoje."
  },
  {
   "q": "Num dia de chuva, o que você quer fazer com o outro?",
   "o": [
    "Dormir juntinhos",
    "Cozinhar algo",
    "Ver uma série",
    "Jogar alguma coisa"
   ],
   "p": "Qual é a série ou o jogo da vez?"
  }
 ],
 "D": [
  {
   "q": "Se ganhasse 1 milhão hoje, a primeira coisa seria…",
   "o": [
    "Quitar dívidas e organizar a vida",
    "Viajar o mundo",
    "Investir tudo",
    "Gastar uma parte numa loucura"
   ],
   "p": "Qual seria a loucura?"
  },
  {
   "q": "Num apocalipse zumbi, você seria…",
   "o": [
    "O líder do grupo",
    "O que se esconde",
    "O que faz piada",
    "O primeiro a ser pego"
   ],
   "p": "E o outro, seria o quê?"
  },
  {
   "q": "Qual é o seu talento inútil?",
   "o": [
    "Imitar vozes",
    "Dormir em qualquer lugar",
    "Achar coisas perdidas",
    "Decorar propaganda e música"
   ],
   "p": "Façam uma demonstração agora."
  },
  {
   "q": "No karaokê, você…",
   "o": [
    "Canta sem vergonha",
    "Só entra no coro",
    "Foge",
    "Escolhe uma música impossível"
   ],
   "p": "Qual música cantariam em dupla?"
  },
  {
   "q": "Num jogo, você é do tipo…",
   "o": [
    "Competitivo demais",
    "Relaxado",
    "Reclama do jogo",
    "Trapaceia de leve"
   ],
   "p": "Quem ganharia numa revanche agora?"
  },
  {
   "q": "Quando está atrasado, você diz…",
   "o": [
    "Já estou saindo (mentira)",
    "Chego em 5 minutos",
    "Aviso a verdade",
    "Chego com um doce de desculpas"
   ],
   "p": "Qual foi o maior atraso da vida de vocês?"
  },
  {
   "q": "Qual animal você seria?",
   "o": [
    "Gato preguiçoso",
    "Cachorro festeiro",
    "Coruja noturna",
    "Leão"
   ],
   "p": "E qual animal o outro seria?"
  },
  {
   "q": "Qual destas manias é mais sua?",
   "o": [
    "Deixar gavetas abertas",
    "Esquecer onde pôs o celular",
    "Rir na hora errada",
    "Falar sozinho"
   ],
   "p": "Qual mania do outro vocês acham fofa?"
  },
  {
   "q": "Qual desafio você toparia?",
   "o": [
    "Comer uma pimenta bem forte",
    "Cantar em público",
    "Dançar num lugar cheio",
    "Ficar 24 horas sem celular"
   ],
   "p": "Que desafio fariam juntos?"
  },
  {
   "q": "Se virasse chef por um dia, você faria…",
   "o": [
    "Uma lasanha caprichada",
    "Algo queimado",
    "Pediria delivery",
    "Uma receita que viu na internet"
   ],
   "p": "Qual prato querem aprender juntos?"
  }
 ],
 "P": [
  {
   "q": "Qual horário é o ideal para um clima a dois?",
   "o": [
    "Manhã",
    "Tarde",
    "Noite",
    "Madrugada"
   ],
   "p": "Quando foi a última vez?"
  },
  {
   "q": "O que mais te atrai em alguém?",
   "o": [
    "O sorriso",
    "O olhar",
    "A voz",
    "O humor"
   ],
   "p": "O que atraiu você no outro no começo?"
  },
  {
   "q": "Qual é o seu beijo ideal?",
   "o": [
    "Lento e demorado",
    "Surpresa no meio do dia",
    "Apaixonado de cinema",
    "Roubado na cozinha"
   ],
   "p": "Que tal um agora, do jeito que o outro gosta?"
  },
  {
   "q": "Qual cenário te deixa no clima?",
   "o": [
    "Luz baixa e música",
    "Banho quente",
    "Viagem romântica",
    "Sofá com filme"
   ],
   "p": "Qual vocês montam esta semana?"
  },
  {
   "q": "Onde você mais gosta de ser tocado?",
   "o": [
    "No cabelo",
    "Nas mãos",
    "Nas costas",
    "No rosto"
   ],
   "p": "Façam um carinho de um minuto, sem pressa."
  },
  {
   "q": "Como você prefere flertar?",
   "o": [
    "Com um elogio",
    "Com mensagem provocante",
    "Só com o olhar",
    "Com brincadeira"
   ],
   "p": "Qual foi a melhor cantada que já ouviu?"
  },
  {
   "q": "Qual surpresa você aceitaria hoje?",
   "o": [
    "Massagem",
    "Jantar caprichado",
    "Bilhete misterioso",
    "Banho de banheira a dois"
   ],
   "p": "Combinem uma surpresa para o fim de semana."
  },
  {
   "q": "Que visual te agrada mais no outro?",
   "o": [
    "Roupa elegante",
    "Roupa casual de casa",
    "Perfume marcante",
    "De pijama, bem à vontade"
   ],
   "p": "Qual roupa do outro é a sua favorita?"
  },
  {
   "q": "Qual seria o encontro dos sonhos?",
   "o": [
    "Hotel só para vocês",
    "Cabana isolada",
    "Estrada sem destino",
    "Casa vazia, sem horário"
   ],
   "p": "Quanto falta para realizar?"
  },
  {
   "q": "Qual frase te derrete?",
   "o": [
    "Senti sua falta",
    "Você está lindo(a)",
    "Vem cá",
    "Um sussurro no ouvido"
   ],
   "p": "Digam essa frase um para o outro."
  }
 ]
};
export const DESAFIOS = [
 "Quem acertou menos faz uma massagem de 5 minutos.",
 "Quem acertou menos escolhe e prepara o próximo lanche.",
 "Quem acertou menos conta uma lembrança de vocês que o outro esqueceu.",
 "Quem acertou menos faz um elogio sincero por 30 segundos.",
 "Quem acertou menos escolhe o filme da noite, sem reclamação.",
 "Quem acertou menos lava a louça de hoje."
];
