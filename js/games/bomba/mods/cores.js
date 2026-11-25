import { h } from '../../../core/util.js';

// Cores Mentirosas: a tela mostra o nome de uma cor pintado com outra tinta,
// e os botões têm um fundo e uma palavra que quase nunca combinam.
export const CORES = [
  { nome: 'VERMELHO', hex: '#e53935', tinta: '#ff5a52', escuro: false },
  { nome: 'AZUL', hex: '#1f6fe0', tinta: '#4f9bff', escuro: false },
  { nome: 'VERDE', hex: '#24a148', tinta: '#3fd06a', escuro: false },
  { nome: 'AMARELO', hex: '#f6c90e', tinta: '#ffd93b', escuro: true }
];

// O que apertar quando a tela mente, pela TINTA da tela.
// A: escrito com a palavra da tela · B: pintado com a cor da palavra da tela
// C: escrito com a cor da tinta · D: pintado com a cor da tinta
export const TAB_UMA = ['A', 'B', 'C', 'D'];
export const TAB_IMPAR = ['B', 'D', 'A', 'C'];
export const TAB_PAR = ['C', 'A', 'D', 'B'];
const LETRA = {
  A: ['palavra', 'O'], B: ['fundo', 'O'], C: ['palavra', 'T'], D: ['fundo', 'T']
};

export const meta = { name: 'Cores Mentirosas', rule: () => 'fala' };

// A regra de cada etapa, já com a troca da dificuldade 3.
export function alvoDe(et, k, diff, troca) {
  let prop, cor;
  if (et.O === et.T) { prop = 'fundo'; cor = et.O; }
  else {
    const tab = diff === 1 ? TAB_UMA : k % 2 === 0 ? TAB_IMPAR : TAB_PAR;
    const [p, q] = LETRA[tab[et.T]];
    prop = p; cor = q === 'O' ? et.O : et.T;
  }
  if (troca) prop = prop === 'fundo' ? 'palavra' : 'fundo';
  return (prop === 'fundo' ? et.fundos : et.palavras).indexOf(cor);
}

export function gen(R, diff, { serial = '' } = {}) {
  const n = diff === 1 ? 3 : diff === 2 ? 4 : 5;
  const troca = diff === 3 && /[0-9]$/.test(serial);
  const etapas = [];
  for (let k = 0; k < n; k++) {
    const O = R.int(4);
    // a tela fala a verdade mais ou menos 1 vez em 4
    const T = R.chance(0.25) ? O : (O + 1 + R.int(3)) % 4;
    let fundos, palavras;
    do { fundos = R.shuffle([0, 1, 2, 3]); palavras = R.shuffle([0, 1, 2, 3]); }
    while (diff >= 2 && fundos.some((f, i) => f === palavras[i]));
    const et = { O, T, fundos, palavras };
    et.alvo = alvoDe(et, k, diff, troca);
    etapas.push(et);
  }
  return { etapas, troca };
}

export function bomb({ params, api }) {
  let k = 0;
  const dots = h('div', { class: 'dots' });
  const tela = h('div', { class: 'cm-tela', 'aria-live': 'polite' });
  const grade = h('div', { class: 'cm-botoes' });
  const desenhar = () => {
    const et = params.etapas[k];
    dots.replaceChildren(...params.etapas.map((_, i) => h('i', { class: i < k ? 'on' : '' })));
    tela.replaceChildren(h('b', { style: `color:${CORES[et.T].tinta}` }, CORES[et.O].nome));
    tela.setAttribute('aria-label', `A tela mostra a palavra ${CORES[et.O].nome} pintada de ${CORES[et.T].nome.toLowerCase()}`);
    grade.replaceChildren(...et.fundos.map((f, i) => {
      const b = h('button', {
        class: 'cm-btn' + (CORES[f].escuro ? ' claro' : ''), style: `background:${CORES[f].hex}`,
        'aria-label': `Botão ${i + 1}: fundo ${CORES[f].nome.toLowerCase()}, escrito ${CORES[et.palavras[i]].nome}`
      }, CORES[et.palavras[i]].nome);
      b.addEventListener('click', () => {
        if (!api.alive()) return;
        if (i === et.alvo) {
          k++;
          if (k >= params.etapas.length) { dots.replaceChildren(...params.etapas.map(() => h('i', { class: 'on' }))); api.solve(); }
          else { api.tap(); desenhar(); }
        } else {
          api.strike('Cor errada');
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
        }
      });
      return b;
    }));
  };
  desenhar();
  return h('div', { class: 'cm' },
    h('p', { class: 'mod-hint' }, 'Diga o que está escrito na tela e com que tinta. Depois descreva cada botão: a cor do fundo e a palavra.'),
    dots, tela, grade);
}

const FRASE = {
  A: 'o botão ESCRITO com a palavra da tela',
  B: 'o botão PINTADO da cor que a tela escreve',
  C: 'o botão ESCRITO com a cor da tinta',
  D: 'o botão PINTADO da cor da tinta'
};

export function manual({ params, diff }) {
  const linha = (tab) => CORES.map((c, i) => h('tr', null, h('td', null, h('span', { class: 'cm-tinta', style: `background:${c.hex}` }), c.nome.toLowerCase()), h('td', null, FRASE[tab[i]])));
  return h('div', { class: 'man-cm' },
    h('p', null, `A tela da bomba mostra o nome de uma cor pintado com uma tinta. Embaixo há 4 botões: cada um tem uma cor de fundo (PINTADO) e uma palavra (ESCRITO). São ${params.etapas.length} etapas.`),
    h('div', { class: 'rule-block' },
      h('h4', null, '1. A tela fala a verdade?'),
      h('p', null, 'Se a palavra da tela e a tinta forem da mesma cor, aperte o botão PINTADO dessa cor.'),
      h('h4', null, '2. A tela mente'),
      h('p', null, diff === 1 ? 'Olhe a cor da TINTA da tela:' : 'Olhe a cor da TINTA da tela e o número da etapa (as bolinhas acesas mais 1):')),
    diff === 1
      ? h('table', { class: 'cm-tab' }, h('tbody', null, linha(TAB_UMA)))
      : h('div', { class: 'stack' },
        h('b', null, 'Etapas ímpares (1ª, 3ª, 5ª)'), h('table', { class: 'cm-tab' }, h('tbody', null, linha(TAB_IMPAR))),
        h('b', null, 'Etapas pares (2ª, 4ª)'), h('table', { class: 'cm-tab' }, h('tbody', null, linha(TAB_PAR)))),
    diff === 3 && h('p', { class: 'warn' }, 'Se a série desta bomba terminar em número, troque PINTADO por ESCRITO (e ESCRITO por PINTADO) em todas as regras, inclusive na 1.'),
    h('p', { class: 'small' }, 'Errou? A etapa continua a mesma. Confira de novo a tinta: é a cor das letras, não a palavra.'));
}
