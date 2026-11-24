import { h } from '../../../core/util.js';
import { glyph, COLS } from '../glyphs.js';

export const meta = { name: 'Símbolos Malucos', rule: () => 'bomba-mimica' };
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export function gen(R, diff) {
  const k = diff === 1 ? 3 : 4;
  for (let t = 0; t < 500; t++) {
    const c = R.int(COLS.length);
    const pick = R.sample(COLS[c], k);
    if (COLS.some((col, j) => j !== c && pick.every(s => col.includes(s)))) continue;
    const order = COLS[c].filter(s => pick.includes(s));
    const layout = R.shuffle(pick);
    const rot = layout.map(() => (diff === 3 ? R.pick([90, 180, 270]) : 0));
    return { col: c, order, layout, rot };
  }
  throw new Error('Não deu para gerar os símbolos');
}

export function bomb({ params, api }) {
  let step = 0;
  const grid = h('div', { class: 'glyph-grid k' + params.layout.length });
  params.layout.forEach((s, i) => {
    const b = h('button', { class: 'glyph-btn', 'aria-label': 'Símbolo ' + (i + 1), html: glyph(s, params.rot[i]) });
    b.addEventListener('click', () => {
      if (!api.alive() || b.classList.contains('ok')) return;
      if (s === params.order[step]) {
        step++;
        b.classList.add('ok');
        b.dataset.n = step;
        if (step === params.order.length) api.solve(); else api.tap();
      } else {
        api.strike('Ordem errada');
        b.classList.add('bad');
        setTimeout(() => b.classList.remove('bad'), 500);
      }
    });
    grid.append(b);
  });
  return h('div', null, h('p', { class: 'mod-hint' }, 'Sem falar: desenhe cada símbolo no ar com o dedo. Seu par diz a ordem para apertar.'), grid);
}

export function manual({ params, diff }) {
  const k = params.order.length;
  return h('div', { class: 'man-simb' },
    h('p', null, `A bomba mostra ${k} símbolos e seu par vai desenhá-los no ar, sem falar. Só um grupo abaixo tem os ${k}. Diga a ordem para apertar: a mesma em que aparecem no grupo, de cima para baixo.`),
    diff === 3 && h('p', { class: 'warn' }, 'Atenção: nesta bomba os símbolos podem estar girados.'),
    h('div', { class: 'cols' }, COLS.map((col, ci) => h('div', { class: 'col' },
      h('b', null, ROMANOS[ci]),
      col.map(s => h('span', { class: 'g', html: glyph(s) }))))));
}
