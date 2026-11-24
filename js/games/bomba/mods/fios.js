import { h } from '../../../core/util.js';

export const CORES = {
  red: ['vermelho', '#e53935'], blue: ['azul', '#1e88e5'], yellow: ['amarelo', '#fdd835'],
  white: ['branco', '#f2f2f2'], black: ['preto', '#1a1a1a'], green: ['verde', '#43a047']
};
const KEYS = Object.keys(CORES);

export const meta = { name: 'Fios', rule: () => 'fala' };

const lastDigit = s => { const m = s.match(/\d(?=\D*$)/); return m ? +m[0] : 0; };
const hasAE = s => /[AE]/.test(s);

// Regras do manual, na mesma ordem do texto abaixo. Devolve o índice (0 = fio de cima).
export function solveFios(w, serial) {
  const n = w.length;
  const cnt = c => w.filter(x => x === c).length;
  const first = c => w.indexOf(c);
  const last = c => w.lastIndexOf(c);
  const d = lastDigit(serial);
  if (n === 3) {
    if (w[0] === w[2]) return 1;
    if (cnt('green') > 0) return first('green');
    if (d % 2 === 0) return 0;
    return 2;
  }
  if (n === 4) {
    if (cnt('yellow') === 1) { const i = first('yellow'); return i === 3 ? 0 : i + 1; }
    if (cnt('black') === 0 && cnt('white') === 0) return 2;
    if (hasAE(serial) && cnt('blue') > 0) return last('blue');
    return 1;
  }
  if (n === 5) {
    if (w[2] === 'red') return 4;
    if (cnt('black') >= 2) return first('black');
    if (d % 2 === 1 && cnt('white') > 0) return last('white');
    return 3;
  }
  const tri = KEYS.find(c => cnt(c) >= 3);
  if (tri) return last(tri);
  if (w[0] === 'blue' || w[0] === 'green') return 1;
  if (cnt('red') === 0) return 4;
  return 2;
}

export const REGRAS = [
  ['3 fios', [
    'Se o 1º e o 3º fio forem da mesma cor, corte o 2º fio.',
    'Senão, se houver fio verde, corte o primeiro fio verde.',
    'Senão, se o último número da série for par, corte o 1º fio.',
    'Senão, corte o 3º fio.'
  ]],
  ['4 fios', [
    'Se houver exatamente um fio amarelo, corte o fio logo abaixo dele. Se o amarelo for o último, corte o 1º.',
    'Senão, se não houver fio preto nem fio branco, corte o 3º fio.',
    'Senão, se a série tiver a letra A ou E e houver fio azul, corte o último fio azul.',
    'Senão, corte o 2º fio.'
  ]],
  ['5 fios', [
    'Se o 3º fio for vermelho, corte o 5º fio.',
    'Senão, se houver dois ou mais fios pretos, corte o primeiro fio preto.',
    'Senão, se o último número da série for ímpar e houver fio branco, corte o último fio branco.',
    'Senão, corte o 4º fio.'
  ]],
  ['6 fios', [
    'Se houver três ou mais fios da mesma cor, corte o último fio dessa cor.',
    'Senão, se o 1º fio for azul ou verde, corte o 2º fio.',
    'Senão, se não houver fio vermelho, corte o 5º fio.',
    'Senão, corte o 3º fio.'
  ]]
];

export function gen(R, diff, { serial }) {
  const lo = diff === 1 ? 3 : diff === 2 ? 4 : 5;
  const n = lo + R.int(2);
  let w;
  do { w = Array.from({ length: n }, () => R.pick(KEYS)); }
  while (n === 6 && KEYS.filter(c => w.filter(x => x === c).length >= 3).length > 1);
  return { wires: w, answer: solveFios(w, serial) };
}

export function bomb({ params, api }) {
  const box = h('div', { class: 'wires' });
  params.wires.forEach((c, i) => {
    const b = h('button', { class: 'wire', style: `--c:${CORES[c][1]}`, 'aria-label': `Fio ${i + 1}, ${CORES[c][0]}` },
      h('span', { class: 'wn' }, i + 1), h('span', { class: 'wl' }), h('span', { class: 'wc' }, CORES[c][0]));
    b.addEventListener('click', () => {
      if (!api.alive() || b.classList.contains('cut')) return;
      b.classList.add('cut');
      if (i === params.answer) api.solve(); else api.strike('Fio errado');
    });
    box.append(b);
  });
  return h('div', null, h('p', { class: 'mod-hint' }, 'Corte um fio só: o certo. Diga quantos fios, as cores de cima para baixo e o número de série.'), box);
}

export function manual() {
  return h('div', { class: 'man-fios' },
    h('p', null, 'Pergunte quantos fios há, as cores em ordem (de cima para baixo) e o número de série. Use a primeira regra que valer.'),
    h('p', { class: 'small' }, 'Último número da série: o último algarismo que aparece nela. Se não houver nenhum, conte 0. Zero é par.'),
    REGRAS.map(([t, rs]) => h('div', { class: 'rule-block' }, h('h4', null, t), h('ol', null, rs.map(r => h('li', null, r))))));
}
