import { h } from '../../../core/util.js';
import { GRUPOS } from '../words.js';

export const meta = { name: 'Palavras Gêmeas', rule: () => 'manual-mimica' };

export function gen(R, diff) {
  const g = R.pick(GRUPOS);
  const words = R.sample(g, diff === 1 ? 9 : 12);
  const nt = diff === 1 ? 2 : 3;
  return { words: R.shuffle(words), targets: words.slice(0, nt), bomba: diff === 3 ? words[nt] : null };
}

export function bomb({ params, api }) {
  let found = 0;
  const grid = h('div', { class: 'word-grid' });
  params.words.forEach(w => {
    const b = h('button', { class: 'word' + (w.length >= 9 ? ' long' : '') }, w);
    b.addEventListener('click', () => {
      if (!api.alive() || b.disabled) return;
      b.disabled = true;
      if (params.targets.includes(w)) {
        b.classList.add('ok');
        found++;
        if (found === params.targets.length) api.solve(); else api.tap();
      } else if (w === params.bomba) {
        b.classList.add('boom');
        api.explode(`Você tocou na palavra-bomba: ${w}`);
      } else {
        b.classList.add('bad');
        api.strike('Palavra errada');
      }
    });
    grid.append(b);
  });
  return h('div', null, h('p', { class: 'mod-hint' }, `Seu par vai fazer mímica de ${params.targets.length} palavras. Toque exatamente nelas.`), grid);
}

export function manual({ params }) {
  return h('div', { class: 'man-gem' },
    h('p', null, 'Faça mímica destas palavras. Sem falar, sem soletrar e sem desenhar letras no ar. A bomba mostra várias palavras parecidas.'),
    h('ul', { class: 'targets' }, params.targets.map(t => h('li', null, t))),
    params.bomba && h('p', { class: 'danger' }, `Palavra-bomba: ${params.bomba.toUpperCase()}. Se seu par tocar nela, a bomba explode na hora.`));
}
