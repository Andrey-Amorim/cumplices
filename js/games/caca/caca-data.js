// Lugares da casa para a Caça ao Tesouro: [id, cômodo, nome, [charadas], dica fácil].
// Os ids ficam fixos: o app guarda a caça pelo id do lugar.
export const COMODOS = ['Cozinha', 'Sala', 'Quarto', 'Banheiro', 'Área de serviço', 'Pela casa'];

export const LUGARES = [
  ['geladeira', 'Cozinha', 'Geladeira', [
    'Por fora sou porta, por dentro sou inverno. Abra e procure entre o que fica fresquinho.',
    'Acendo a luz quando você me abre e apago quando você vai embora.'
  ], 'É o lugar mais gelado da cozinha.'],
  ['microondas', 'Cozinha', 'Micro-ondas', [
    'Eu giro, eu apito e esquento sem fogo. Olhe dentro de mim, mas não me ligue!',
    'Trinta segundos comigo e a comida de ontem volta à vida.'
  ], 'Ele apita quando termina.'],
  ['panelas', 'Cozinha', 'Armário das panelas', [
    'Moramos empilhadas no escuro, esperando a hora de ir para o fogo.',
    'Aqui dentro tem quem ferve, quem frita e quem só faz barulho quando cai.'
  ], 'O armário onde ficam as panelas.'],
  ['cafe', 'Cozinha', 'Perto do café', [
    'Sem mim a manhã não começa. Procure onde eu durmo, em pó ou em cápsula.',
    'Preto, quente e às vezes amargo, mas todo mundo me quer de manhã.'
  ], 'Perto do pó de café ou da cafeteira.'],
  ['fruteira', 'Cozinha', 'Fruteira', [
    'Banana, maçã e laranja moram comigo até alguém sentir fome.',
    'Sou uma tigela cheia de cores que estragam se ninguém lembrar de mim.'
  ], 'Onde ficam as frutas.'],
  ['talheres', 'Cozinha', 'Gaveta dos talheres', [
    'Garfos, facas e colheres dormem aqui, organizados ou não.',
    'Abro com um puxão e respondo com barulho de metal.'
  ], 'A gaveta dos talheres.'],
  ['pia', 'Cozinha', 'Debaixo da pia', [
    'Embaixo de onde a louça é lavada, no escuro, mora o estoque de limpeza.',
    'Tenho canos, detergente de reserva e um cheirinho de limpeza.'
  ], 'O armário debaixo da pia.'],
  ['filtro', 'Cozinha', 'Filtro de água', [
    'Todo copo d\'água desta casa passa por mim antes.',
    'Pingo, pingo, encho o seu copo e mato a sua sede.'
  ], 'Perto do filtro ou da jarra de água.'],
  ['sofa', 'Sala', 'Sofá', [
    'Onde moedas e controles somem para sempre. Cave no fundo, entre o macio.',
    'Sou o lugar favorito para a soneca depois do almoço. Procure entre as minhas almofadas.'
  ], 'Entre as almofadas do sofá.'],
  ['tv', 'Sala', 'Atrás da TV', [
    'Vocês me encaram toda noite, mas ninguém olha para trás de mim.',
    'Tenho uma tela grande e fico falando sozinha até alguém me desligar.'
  ], 'Atrás ou embaixo da TV.'],
  ['controle', 'Sala', 'Controle remoto', [
    'Todo mundo quer me segurar e ninguém sabe onde eu estou.',
    'Tenho botões, pilhas e o poder de mudar de canal.'
  ], 'Perto do controle remoto.'],
  ['livros', 'Sala', 'Estante de livros', [
    'Tenho muitas histórias, mas só abro a boca quando alguém me tira do lugar.',
    'Procure entre páginas que ninguém lê faz tempo.'
  ], 'Na estante, dentro de um livro.'],
  ['planta', 'Sala', 'Vaso de planta', [
    'Eu bebo água, tomo sol e nunca saio do lugar.',
    'Verde por cima e terra por baixo. Procure perto do meu pé.'
  ], 'Perto de uma planta.'],
  ['tapete', 'Sala', 'Debaixo do tapete', [
    'Todo mundo pisa em mim e ninguém pede desculpa. Olhe por baixo.',
    'Debaixo de mim se esconde a poeira que ninguém quer varrer.'
  ], 'Debaixo do tapete.'],
  ['retrato', 'Sala', 'Porta-retratos', [
    'Guardo um momento de vocês que não volta mais. Procure atrás do sorriso.',
    'Sou uma janela para o passado, em pé na estante ou pendurada na parede.'
  ], 'Atrás de um porta-retratos.'],
  ['cortina', 'Sala', 'Cortina', [
    'Abro de manhã para o sol entrar e fecho de noite para ninguém espiar.',
    'Danço sempre que o vento entra pela janela.'
  ], 'Atrás da cortina.'],
  ['travesseiro', 'Quarto', 'Travesseiro', [
    'Escuto os seus sonhos toda noite e nunca conto para ninguém.',
    'Fofinho e encostado na cabeceira, guardo segredos debaixo da fronha.'
  ], 'Debaixo do travesseiro.'],
  ['guardaroupa', 'Quarto', 'Guarda-roupa', [
    'Tenho portas, cabides e todas as roupas que você jura que não tem.',
    'Dentro de mim mora a dúvida de toda manhã: o que vestir hoje?'
  ], 'Dentro do guarda-roupa.'],
  ['meias', 'Quarto', 'Gaveta das meias', [
    'Aqui os pares se separam, e alguns nunca mais se encontram.',
    'Moramos em dupla, mas a máquina de lavar sempre some com uma de nós.'
  ], 'Na gaveta das meias.'],
  ['sapato', 'Quarto', 'Dentro de um sapato', [
    'Tenho língua e não falo, tenho sola e não ando sozinho.',
    'Passo o dia inteiro na rua e volto cansado. Procure dentro de mim.'
  ], 'Dentro de um sapato ou de um tênis.'],
  ['cabeceira', 'Quarto', 'Mesa de cabeceira', [
    'Fico ao lado da cama segurando o celular, o copo d\'água e o despertador.',
    'Sou a última coisa que você toca antes de dormir.'
  ], 'Na mesinha ao lado da cama.'],
  ['cobertor', 'Quarto', 'Cobertor', [
    'Nas noites frias, vocês brigam por mim.',
    'Quentinho e às vezes dobrado, espero a noite para abraçar vocês.'
  ], 'Dentro do cobertor ou do edredom.'],
  ['espelho', 'Banheiro', 'Espelho do banheiro', [
    'Sou o primeiro a te ver de manhã, com cara de sono e tudo.',
    'Mostro tudo ao contrário e nunca minto.'
  ], 'Perto do espelho do banheiro.'],
  ['escova', 'Banheiro', 'Escovas de dente', [
    'Três vezes por dia eu faço espuma na sua boca.',
    'Tenho cerdas e um parceiro inseparável chamado creme dental.'
  ], 'Perto das escovas de dente.'],
  ['toalha', 'Banheiro', 'Toalha', [
    'Quanto mais eu seco, mais molhada eu fico.',
    'Fico pendurada esperando você sair do banho.'
  ], 'Na toalha pendurada.'],
  ['cesto', 'Banheiro', 'Cesto de roupa suja', [
    'Guardo tudo o que vocês já usaram e ninguém quer lavar.',
    'As roupas passam um tempo comigo antes de ir para a máquina.'
  ], 'No cesto de roupa suja.'],
  ['maquina', 'Área de serviço', 'Máquina de lavar', [
    'Eu como roupa suja e devolvo limpa. Procure na minha boca redonda.',
    'Giro, giro, giro e deixo tudo cheiroso.'
  ], 'Dentro da máquina de lavar.'],
  ['prendedores', 'Área de serviço', 'Prendedores do varal', [
    'Seguro as roupas no sol com os meus dentes de plástico.',
    'Fico no varal esperando a roupa secar.'
  ], 'Nos prendedores ou no varal.'],
  ['vassoura', 'Área de serviço', 'Vassoura', [
    'Danço pela casa toda e deixo o chão limpinho.',
    'Tenho um cabo comprido e uma cabeça cheia de cerdas.'
  ], 'Perto da vassoura.'],
  ['capacho', 'Pela casa', 'Tapete da porta', [
    'Todo mundo que chega limpa os pés em mim.',
    'Fico na frente da porta dando boas-vindas sem dizer nada.'
  ], 'Debaixo do tapete da porta.'],
  ['chaves', 'Pela casa', 'Onde ficam as chaves', [
    'Sem nós ninguém entra nem sai. Procure onde a gente fica pendurada.',
    'Tilintamos no bolso e sumimos na hora da pressa.'
  ], 'Onde vocês deixam as chaves.'],
  ['mochila', 'Pela casa', 'Bolsa ou mochila', [
    'Carrego o mundo no ombro e tenho bolsos que ninguém conhece.',
    'Tudo o que você "nunca acha" está dentro de mim.'
  ], 'Dentro de uma bolsa ou mochila.'],
  ['guardachuva', 'Pela casa', 'Guarda-chuva', [
    'Só lembram de mim quando o céu chora.',
    'Abro quando chove e fico esquecido num canto quando faz sol.'
  ], 'Perto do guarda-chuva.'],
  ['carregador', 'Pela casa', 'Carregador do celular', [
    'Quando a bateria pede socorro, é a mim que vocês procuram.',
    'Tenho um rabo comprido e vivo grudado na tomada.'
  ], 'Perto de um carregador de celular.']
];

// Recados que aparecem no último papel, junto com o tesouro.
export const FINAIS = [
  'Você achou! Tudo isso foi só para ver você sorrir.',
  'Parabéns, detetive. O tesouro é seu.',
  'Fim da caça. Agora vem cobrar o seu prêmio.',
  'Você chegou ao fim. Valeu cada pista, né?'
];
