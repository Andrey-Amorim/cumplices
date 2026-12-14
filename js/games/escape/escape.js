import { h } from '../../core/util.js';
import { criarCaso } from './motor.js';
import * as V from './views.js';
import * as G from './golpe-views.js';
import { DADOS as DADOS_VOO } from './voo404.js';
import { DADOS as DADOS_GOLPE } from './golpe.js';

/* ---------- Caso 1: Voo 404 ---------- */
const VOO = criarCaso({
  id: 'voo404', nome: 'Voo 404', tema: 'voo', chave: 'voo404:cumplices', dados: DADOS_VOO,
  voltar: 'Voltar ao Voo 404', somFundo: 'zumbido', noFinal: 'cd3',
  capa: {
    kicker: 'Escape room · 2 celulares · 45 a 60 min · difícil',
    texto: 'Vocês acordam num avião em pleno voo, sem tripulação. Um está na cabine, o outro trancado no porão de carga. O combustível está acabando.'
  },
  papeis: { cabine: 'plane', porao: 'lock' },
  pergunta: 'Onde você acorda? Combinem: cada um escolhe um lugar.',
  comoFunciona: [
    'Um de vocês fica na cabine de comando; o outro, no porão de carga. Cada celular mostra só o que aquela pessoa vê.',
    'Conversem o tempo todo, mas não mostrem a tela um para o outro, a não ser quando o jogo pedir.',
    'Quase toda trava precisa de uma informação que está no celular do outro. Tudo o que vocês encontram fica em Anotações.',
    'As dicas liberam depois de 3 minutos no mesmo enigma: um empurrãozinho, uma dica forte e a resposta. Elas custam estrelas.',
    'Nas contagens regressivas, se o tempo acabar, vocês voltam ao começo daquele trecho. O progresso fica salvo: dá para parar e continuar outro dia.'
  ],
  cenas: {
    escuro: (cn, C, x) => V.escuro(C.cenas[cn.id], x),
    manometros: (cn, C, x) => V.item(C.itens['painel-o2'], x),
    batidas: (cn, C, x) => V.batidas(C.cenas.batidas, x),
    ils: (cn, C, x) => V.ils(C.cenas.ils, x)
  },
  vistas: { valvulas: V.valvulas, fogo: V.painelFogo },
  travas: {
    voo: (tv, api) => V.manche(api.C.cenas.voo, {
      estado: () => (api.estado().voo ||= {}), salvar: api.salvar, par: api.par,
      penal: () => api.penalizar(tv.penal, 'Desvio!'),
      resolver: api.resolver, aoSair: api.aoSair
    })
  },
  kit: {
    intro: 'Opcional: com o kit, o Voo 404 ganha cara de escape room de verdade. O caso funciona inteiro sem ele.',
    passos: [
      'Imprima as 4 folhas em A4, de preferência colorido, sem olhar a prévia: o conteúdo dos envelopes sai de cabeça para baixo de propósito.',
      'Folha 1: recorte os dois discos e prenda os centros com um colchete, percevejo ou alfinete. O disco de dentro precisa girar.',
      'Folhas 2 a 4: dobre a parte de baixo para cima e depois a parte de cima para trás. O nome do envelope fica por fora.',
      'No começo do caso, escolham "Sim, temos os envelopes". O celular avisa a hora de abrir cada um.'
    ],
    pecas: ['Disco decodificador', 'Envelope A', 'Envelope B', 'Envelope C'],
    montar: (c, x, env) => {
      const roda = V.rodaSVG(0, { imprimir: true });
      return [
        h('section', { class: 'kp disco' },
          h('h1', null, 'Voo 404 · Disco decodificador'),
          h('p', null, 'Recorte os dois discos. Fure o centro dos dois e prenda o pequeno sobre o grande, para ele girar.'),
          h('div', { class: 'kp-roda', html: roda.outer }),
          h('div', { class: 'kp-roda menor', html: roda.inner })),
        env('A', 'na cabine', V.item(c.itens.desenho, x)),
        env('B', 'no porão', V.item(c.itens['cartao-auth'], x)),
        env('C', 'na cabine', V.item(c.itens['tabela-pulsos'], x))
      ];
    }
  }
});

/* ---------- Caso 2: O Grande Golpe ---------- */
const GOLPE = criarCaso({
  id: 'golpe', nome: 'O Grande Golpe', tema: 'golpe', chave: 'golpe:cumplices', dados: DADOS_GOLPE,
  voltar: 'Voltar para O Grande Golpe', noFinal: 'cd3', capaClasse: 'voo-capa golpe-capa',
  rotuloAcusado: 'quem vocês apontaram',
  capa: {
    kicker: 'Escape room · 2 celulares · 50 a 70 min · difícil',
    texto: 'Uma festa de gala, um museu particular e uma pedra que só sai do cofre por uma noite. Um de vocês entra disfarçado; o outro comanda tudo de uma van do outro lado da rua.'
  },
  papeis: { dentro: 'user', van: 'eye' },
  pergunta: 'Quem faz o quê? Combinem: cada um escolhe um papel.',
  comoFunciona: [
    'Um de vocês entra no museu com o uniforme do bufê; o outro fica na van, com as câmeras, a planta e o rádio. Cada celular mostra só o que aquela pessoa vê.',
    'Conversem o tempo todo, mas não mostrem a tela um para o outro, a não ser quando o jogo pedir.',
    'Quase toda trava precisa de uma informação que está no celular do outro. Tudo o que vocês encontram fica em Anotações, e nem tudo ajuda.',
    'As dicas liberam depois de 3 minutos no mesmo enigma: um empurrãozinho, uma dica forte e a resposta. Elas custam estrelas.',
    'Nas contagens regressivas, se o tempo acabar, vocês voltam ao ponto de encontro. O progresso fica salvo: dá para parar e continuar outro dia.'
  ],
  cenas: {
    objetos: (cn, C, x) => V.objetos(C.cenas[cn.id], x)
  },
  itens: G.ITENS,
  vistas: { livros: G.livros, disjuntores: G.disjuntores },
  travas: { lasers: G.lasers, disco: G.disco, rota: G.rota },
  kit: {
    intro: 'Opcional: com o kit, o molde vai de verdade por cima do programa da festa, e a planta fica aberta na mesa durante a fuga. O caso funciona inteiro sem ele.',
    passos: [
      'Imprima as 4 folhas em A4, em tamanho real (100%, sem "ajustar à página") e sem olhar a prévia: o conteúdo dos envelopes sai de cabeça para baixo de propósito.',
      'Dobre cada folha em três: a parte de baixo para cima e depois a parte de cima para trás. O nome do envelope fica por fora.',
      'Quando o celular mandar abrir o envelope do molde, recorte os 9 quadradinhos brancos com estilete ou tesoura de ponta.',
      'No começo do caso, escolham "Sim, temos os envelopes". O celular avisa a hora de abrir cada um.'
    ],
    pecas: ['Envelope A', 'Envelope B', 'Envelope C', 'Envelope D'],
    montar: (c, x, env) => [
      env('A', 'lá dentro', G.programaImpresso(c, x)),
      env('B', 'na van', G.moldeImpresso(c)),
      env('C', 'na van', G.plantaImpressa(c, c.itens.planta)),
      env('D', 'na van', G.plantaImpressa(c, c.itens['planta-subsolo']))
    ]
  }
});

export const caso = VOO.caso;
export const vooHome = VOO.home;
export const vooJogo = VOO.jogo;
export const golpeHome = GOLPE.home;
export const golpeJogo = GOLPE.jogo;
export const CASOS = { voo404: VOO, golpe: GOLPE };
